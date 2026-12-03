import * as XLSX from 'xlsx';
import type { ClassificationResult, ModelId } from '../nlp/classifier';
import {
  analyzeDatasetRows,
  detectColumns,
  type ColumnDetectionResult,
  type DatasetAnalysisSummary,
} from '../nlp/datasetAnalytics';

export interface ImageOcrResponse {
  filename: string;
  fileSizeBytes: number;
  mimeType: string;
  extractedText: string;
  ocrConfidence: number;
  result: ClassificationResult;
}

export interface DatasetPreviewResponse {
  datasetId: string;
  filename: string;
  fileSizeBytes: number;
  totalRows: number;
  headers: string[];
  previewRows: Array<Record<string, unknown>>;
  detected: ColumnDetectionResult;
  localRows?: Array<Record<string, unknown>>;
}

export interface ModelInfoResponse {
  metadata: Record<string, string | number>;
  engine: {
    corpusLoaded: boolean;
    trainingDocs: number;
    vocabSize: number;
  };
  artifactInstructions: {
    notebookPath: string;
    preprocessedCorpusPath: string;
    note: string;
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const text = await response.text();
    if (text) {
      try {
        const data = JSON.parse(text) as { error?: string };
        if (data?.error) return data.error;
      } catch {
        // Non-JSON response (e.g., proxy 413/502 HTML page)
        if (response.status === 413) {
          return 'Uploaded file exceeds server request size limit.';
        }
        return `${fallback} (HTTP ${response.status})`;
      }
    }
  } catch {
    // ignore read failure
  }
  return `${fallback} (HTTP ${response.status})`;
}

async function parseSpreadsheetLocally(file: File): Promise<DatasetPreviewResponse> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let workbook: XLSX.WorkBook;

  if (ext === 'csv' || ext === 'tsv') {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    workbook = XLSX.read(text, { type: 'string', cellDates: true });
  } else {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  }

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    const headerIdx = matrix.findIndex(
      (r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim().length > 0),
    );
    if (headerIdx === -1 || headerIdx >= matrix.length - 1) continue;

    const rawHeaders = matrix[headerIdx] ?? [];
    const seen = new Map<string, number>();
    const headers = rawHeaders.map((c, idx) => {
      const base = String(c ?? '').trim() || `column_${idx + 1}`;
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      return count === 0 ? base : `${base} (${count + 1})`;
    });

    const rows: Array<Record<string, unknown>> = [];
    for (let r = headerIdx + 1; r < matrix.length; r++) {
      const rawRow = matrix[r];
      if (!Array.isArray(rawRow)) continue;
      const obj: Record<string, unknown> = {};
      let hasVal = false;
      for (let c = 0; c < headers.length; c++) {
        const val = rawRow[c] ?? '';
        if (val !== null && val !== undefined && String(val).trim().length > 0) hasVal = true;
        obj[headers[c]] = val;
      }
      if (hasVal) rows.push(obj);
    }

    if (rows.length > 0) {
      const previewRows = rows.slice(0, 8);
      return {
        datasetId: `local-${Date.now()}`,
        filename: file.name,
        fileSizeBytes: file.size,
        totalRows: rows.length,
        headers,
        previewRows,
        detected: detectColumns(headers, previewRows),
        localRows: rows,
      };
    }
  }

  throw new Error('The uploaded dataset is empty or contains no readable data rows.');
}

export async function analyzeImageViaApi(
  file: File,
  modelId: ModelId,
): Promise<ImageOcrResponse> {
  const form = new FormData();
  form.append('image', file);
  form.append('modelId', modelId);

  const res = await fetch('/api/analyze-image', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to extract text and analyze image.'));
  }
  return (await res.json()) as ImageOcrResponse;
}

export async function previewDatasetViaApi(file: File): Promise<DatasetPreviewResponse> {
  try {
    const form = new FormData();
    form.append('file', file);

    const res = await fetch('/api/preview-dataset', {
      method: 'POST',
      body: form,
    });
    if (res.ok) {
      return (await res.json()) as DatasetPreviewResponse;
    }

    // If the file format/content itself is rejected with a clear 4xx (except 413/404), surface server error unless local fallback can inspect
    if (res.status !== 413 && res.status !== 404 && res.status < 500) {
      const msg = await parseErrorMessage(res, 'Failed to preview uploaded dataset.');
      throw new Error(msg);
    }
  } catch (err) {
    // Only rethrow explicit 4xx validation messages like empty/unsupported format
    if (
      err instanceof Error &&
      (err.message.includes('Unsupported dataset') || err.message.includes('empty'))
    ) {
      throw err;
    }
  }

  // Fallback: parse CSV/XLSX/XLS via SheetJS if network/proxy blocked large multipart upload
  return parseSpreadsheetLocally(file);
}

export async function analyzeDatasetViaApi(params: {
  datasetId: string;
  file?: File | null;
  localRows?: Array<Record<string, unknown>>;
  headers?: string[];
  filename?: string;
  fileSizeBytes?: number;
  textColumn: string;
  labelColumn: string | null;
  dateColumn: string | null;
  modelId: ModelId;
}): Promise<DatasetAnalysisSummary> {
  // 1. If we already parsed locally (fallback mode), try server JSON route first or local engine
  if (params.localRows && params.localRows.length > 0) {
    try {
      const res = await fetch('/api/analyze-dataset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: params.filename,
          fileSizeBytes: params.fileSizeBytes,
          headers: params.headers,
          rows: params.localRows,
          textColumn: params.textColumn,
          labelColumn: params.labelColumn,
          dateColumn: params.dateColumn,
          modelId: params.modelId,
        }),
      });
      if (res.ok) {
        return (await res.json()) as DatasetAnalysisSummary;
      }
    } catch {
      // Fall back to client-side identical NLP engine if request exceeds proxy payload limit
    }
    return analyzeDatasetRows(params.localRows, {
      filename: params.filename ?? 'uploaded_dataset.csv',
      fileSizeBytes: params.fileSizeBytes ?? 0,
      textColumn: params.textColumn,
      labelColumn: params.labelColumn,
      dateColumn: params.dateColumn,
      modelId: params.modelId,
    });
  }

  // 2. Try lightweight cached datasetId request first (avoids re-uploading multi-MB file)
  if (params.datasetId && !params.datasetId.startsWith('local-')) {
    const cachedRes = await fetch('/api/analyze-dataset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        datasetId: params.datasetId,
        textColumn: params.textColumn,
        labelColumn: params.labelColumn,
        dateColumn: params.dateColumn,
        modelId: params.modelId,
      }),
    });
    if (cachedRes.ok) {
      return (await cachedRes.json()) as DatasetAnalysisSummary;
    }
    if (cachedRes.status === 422) {
      throw new Error(await parseErrorMessage(cachedRes, 'No valid text records found.'));
    }
  }

  // 3. Fallback: re-send file via FormData (e.g., if server cache rotated)
  if (params.file) {
    const form = new FormData();
    form.append('file', params.file);
    form.append('datasetId', params.datasetId);
    form.append('textColumn', params.textColumn);
    if (params.labelColumn) form.append('labelColumn', params.labelColumn);
    if (params.dateColumn) form.append('dateColumn', params.dateColumn);
    form.append('modelId', params.modelId);

    const res = await fetch('/api/analyze-dataset', {
      method: 'POST',
      body: form,
    });
    if (res.ok) {
      return (await res.json()) as DatasetAnalysisSummary;
    }
    if (res.status === 422 || res.status === 400) {
      throw new Error(await parseErrorMessage(res, 'Failed to analyze dataset.'));
    }

    // Final resilience fallback for proxy payload limits
    const parsed = await parseSpreadsheetLocally(params.file);
    return analyzeDatasetRows(parsed.localRows ?? [], {
      filename: params.file.name,
      fileSizeBytes: params.file.size,
      textColumn: params.textColumn,
      labelColumn: params.labelColumn,
      dateColumn: params.dateColumn,
      modelId: params.modelId,
    });
  }

  throw new Error('Failed to analyze dataset.');
}

export async function fetchLatestAnalysisSummary(): Promise<DatasetAnalysisSummary | null> {
  try {
    const res = await fetch('/api/analysis-summary');
    if (!res.ok) return null;
    const data = (await res.json()) as { summary?: DatasetAnalysisSummary | null };
    return data?.summary ?? null;
  } catch {
    return null;
  }
}

export async function fetchModelInfo(): Promise<ModelInfoResponse | null> {
  try {
    const res = await fetch('/api/model-info');
    if (!res.ok) return null;
    return (await res.json()) as ModelInfoResponse;
  } catch {
    return null;
  }
}

export async function downloadResultsFile(
  format: 'csv' | 'xlsx',
  summary: DatasetAnalysisSummary,
): Promise<void> {
  const res = await fetch(`/api/download-results?format=${format}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format, summary }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, `Failed to export ${format.toUpperCase()} file.`));
  }

  const blob = await res.blob();
  const baseName = summary.filename.replace(/\.[^.]+$/, '') || 'sentiment_results';
  const ext = format === 'xlsx' ? 'xlsx' : 'csv';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseName}_analyzed.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

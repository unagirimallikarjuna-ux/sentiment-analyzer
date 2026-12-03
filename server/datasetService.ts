import path from 'node:path';
import * as XLSX from 'xlsx';
import type { DatasetAnalysisSummary } from '../src/nlp/datasetAnalytics.ts';

const ALLOWED_EXTENSIONS = new Set(['.csv', '.xlsx', '.xls', '.tsv', '.xlsm', '.ods']);

export interface ParsedSpreadsheet {
  headers: string[];
  rows: Array<Record<string, unknown>>;
}

export function validateDatasetExtension(originalname: string): string | null {
  const ext = path.extname(originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return 'Unsupported dataset format. Please upload a .csv, .xlsx, .xls, or .tsv file.';
  }
  return null;
}

function deduplicateHeaders(rawCells: unknown[]): string[] {
  const seen = new Map<string, number>();
  return rawCells.map((cell, idx) => {
    const base = String(cell ?? '').trim() || `column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

function parseWorksheet(sheet: XLSX.WorkSheet): ParsedSpreadsheet | null {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (!matrix || matrix.length === 0) return null;

  // Skip leading completely blank rows before the header row
  let headerIdx = -1;
  for (let i = 0; i < matrix.length; i++) {
    const row = matrix[i];
    if (Array.isArray(row) && row.some((cell) => String(cell ?? '').trim().length > 0)) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1 || headerIdx >= matrix.length - 1) {
    return null;
  }

  const rawHeaderRow = matrix[headerIdx] ?? [];
  // Trim trailing completely empty columns if any
  let lastNonEmptyCol = rawHeaderRow.length - 1;
  while (lastNonEmptyCol >= 0 && String(rawHeaderRow[lastNonEmptyCol] ?? '').trim() === '') {
    lastNonEmptyCol--;
  }
  if (lastNonEmptyCol < 0) return null;

  const headerRow = deduplicateHeaders(rawHeaderRow.slice(0, lastNonEmptyCol + 1));

  const rows: Array<Record<string, unknown>> = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const rawRow = matrix[r];
    if (!Array.isArray(rawRow)) continue;
    const obj: Record<string, unknown> = {};
    let hasValue = false;
    for (let c = 0; c < headerRow.length; c++) {
      const val = rawRow[c] ?? '';
      if (val !== null && val !== undefined && String(val).trim().length > 0) {
        hasValue = true;
      }
      obj[headerRow[c]] = val;
    }
    if (hasValue) {
      rows.push(obj);
    }
  }

  if (rows.length === 0) return null;
  return { headers: headerRow, rows };
}

export function parseSpreadsheetBuffer(buffer: Buffer, originalname: string): ParsedSpreadsheet {
  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded dataset file is empty.');
  }

  const ext = path.extname(originalname || '').toLowerCase();
  let workbook: XLSX.WorkBook;

  if (ext === '.csv' || ext === '.tsv') {
    const utf8Text = buffer.toString('utf8').replace(/^\uFEFF/, '');
    workbook = XLSX.read(utf8Text, {
      type: 'string',
      cellDates: true,
    });
  } else {
    workbook = XLSX.read(buffer, {
      type: 'buffer',
      cellDates: true,
      raw: true,
    });
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('The uploaded file contains no readable worksheets.');
  }

  // Pick the first worksheet that contains headers + at least 1 data row
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const parsed = parseWorksheet(sheet);
    if (parsed && parsed.rows.length > 0) {
      return parsed;
    }
  }

  return { headers: [], rows: [] };
}

function toExportRows(summary: DatasetAnalysisSummary): Array<Record<string, string | number>> {
  const includeActual = Boolean(summary.labelColumn);
  const includeDate = Boolean(summary.dateColumn);

  return summary.records.map((rec) => {
    const base: Record<string, string | number> = {
      record_id: rec.recordId,
      original_text: rec.originalText,
      preprocessed_text: rec.cleanText,
      predicted_sentiment: rec.predictedLabel,
      confidence_score: Number(rec.confidence.toFixed(4)),
      negative_score: Number(rec.scores.negative.toFixed(4)),
      neutral_score: Number(rec.scores.neutral.toFixed(4)),
      positive_score: Number(rec.scores.positive.toFixed(4)),
    };
    if (includeActual) {
      base.actual_sentiment = rec.actualLabel ?? '';
    }
    if (includeDate) {
      base.date = rec.dateValue ?? '';
    }
    return base;
  });
}

export function exportSummaryToCsv(summary: DatasetAnalysisSummary): string {
  const rows = toExportRows(summary);
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const lines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h] ?? '')).join(',')),
  ];
  return lines.join('\n');
}

export function exportSummaryToXlsxBuffer(summary: DatasetAnalysisSummary): Buffer {
  const rows = toExportRows(summary);
  const workbook = XLSX.utils.book_new();
  const resultsSheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, resultsSheet, 'Sentiment Predictions');

  const kpiRows = [
    { metric: 'Dataset Filename', value: summary.filename },
    { metric: 'Model Used', value: summary.modelName },
    { metric: 'Total Records Analyzed', value: summary.kpis.totalRecordsAnalyzed },
    { metric: 'Positive Count', value: summary.kpis.positiveCount },
    { metric: 'Negative Count', value: summary.kpis.negativeCount },
    { metric: 'Neutral Count', value: summary.kpis.neutralCount },
    { metric: 'Positive Percentage (%)', value: summary.kpis.positivePct },
    { metric: 'Negative Percentage (%)', value: summary.kpis.negativePct },
    { metric: 'Neutral Percentage (%)', value: summary.kpis.neutralPct },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(kpiRows);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary KPIs');

  const out = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return out;
}

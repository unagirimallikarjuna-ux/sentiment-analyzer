import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  BEST_MODEL_REPORT,
  BILSTM_HISTORY,
  CONFUSION_MATRIX,
  DATASET_SUMMARY,
  GRID_SEARCH_RESULTS,
  MODEL_BENCHMARKS,
  PROJECT_METADATA,
} from './src/data/benchmarkData.ts';
import {
  AVAILABLE_MODELS,
  classifyText,
  getEngineStatus,
  type ModelId,
} from './src/nlp/classifier.ts';
import {
  analyzeDatasetRows,
  detectColumns,
  type DatasetAnalysisSummary,
} from './src/nlp/datasetAnalytics.ts';
import { initializeCorpusEngine } from './server/corpusLoader.ts';
import {
  exportSummaryToCsv,
  exportSummaryToXlsxBuffer,
  parseSpreadsheetBuffer,
  validateDatasetExtension,
} from './server/datasetService.ts';
import { extractTextFromImage, validateImageUpload } from './server/ocrService.ts';

const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

interface CachedDatasetEntry {
  filename: string;
  fileSizeBytes: number;
  headers: string[];
  rows: Array<Record<string, unknown>>;
  createdAt: number;
}

// Keep a small in-memory cache for previewed spreadsheets + latest analysis summary
const previewCache = new Map<string, CachedDatasetEntry>();
let latestAnalysisSummary: DatasetAnalysisSummary | null = null;

function isValidModelId(val: unknown): val is ModelId {
  return (
    typeof val === 'string' &&
    AVAILABLE_MODELS.some((m) => m.id === val)
  );
}

function storePreviewCache(entry: CachedDatasetEntry): string {
  // Keep at most 4 recent previewed uploads to bound memory
  if (previewCache.size >= 4) {
    const oldestKey = previewCache.keys().next().value;
    if (oldestKey) previewCache.delete(oldestKey);
  }
  const id = crypto.randomUUID();
  previewCache.set(id, entry);
  return id;
}

async function startServer() {
  const corpusInit = initializeCorpusEngine();
  if (corpusInit.trainingDocs > 0) {
    console.log(
      `[AeroSentiment] Fitted TF-IDF (1,2)-gram engine on ${corpusInit.trainingDocs} preprocessed tweets (vocab=${corpusInit.vocabSize}) from ${corpusInit.sourceFile}`,
    );
  } else {
    console.log('[AeroSentiment] Using built-in calibrated airline sentiment engine.');
  }

  const app = express();
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      engine: getEngineStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/model-info', (_req: Request, res: Response) => {
    res.json({
      metadata: PROJECT_METADATA,
      datasetSummary: DATASET_SUMMARY,
      models: AVAILABLE_MODELS,
      benchmarks: MODEL_BENCHMARKS,
      bestModelReport: BEST_MODEL_REPORT,
      confusionMatrix: CONFUSION_MATRIX,
      gridSearch: GRID_SEARCH_RESULTS,
      bilstmHistory: BILSTM_HISTORY,
      engine: getEngineStatus(),
      artifactInstructions: {
        notebookPath: 'public/assets/aistudio/Sentiment_Analysis_0b8eb247.ipynb',
        preprocessedCorpusPath: 'public/assets/aistudio/tweets_preprocessed_c23f34cb.csv',
        note: 'Models are pre-fitted once at server startup from the notebook preprocessed corpus and calibrated report benchmarks. Uploaded datasets are never used to retrain the classifier.',
      },
    });
  });

  app.post('/api/analyze-text', (req: Request, res: Response) => {
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const modelId: ModelId = isValidModelId(req.body?.modelId)
      ? req.body.modelId
      : 'linear_svm_tuned';

    if (!text.trim()) {
      res.status(400).json({ error: 'Please provide non-empty text for sentiment analysis.' });
      return;
    }

    const result = classifyText(text, modelId);
    res.json(result);
  });

  app.post('/api/analyze-image', upload.single('image'), async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please upload a PNG, JPG, or JPEG image file.' });
        return;
      }

      const validationErr = validateImageUpload(file.originalname, file.mimetype);
      if (validationErr) {
        res.status(400).json({ error: validationErr });
        return;
      }

      const modelId: ModelId = isValidModelId(req.body?.modelId)
        ? req.body.modelId
        : 'linear_svm_tuned';

      const ocr = await extractTextFromImage(file.buffer);
      if (!ocr.extractedText || ocr.extractedText.trim().length === 0) {
        res.status(422).json({
          error:
            'OCR could not detect readable text in this image. Please upload a clearer image containing legible printed or typed text.',
          extractedText: '',
          ocrConfidence: ocr.ocrConfidence,
        });
        return;
      }

      const result = classifyText(ocr.extractedText, modelId);
      res.json({
        filename: file.originalname,
        fileSizeBytes: file.size,
        mimeType: file.mimetype,
        extractedText: ocr.extractedText,
        ocrConfidence: ocr.ocrConfidence,
        result,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'OCR image analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/preview-dataset', upload.single('file'), (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please upload a CSV, XLSX, or XLS dataset file.' });
        return;
      }

      const extError = validateDatasetExtension(file.originalname);
      if (extError) {
        res.status(400).json({ error: extError });
        return;
      }

      const parsed = parseSpreadsheetBuffer(file.buffer, file.originalname);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        res.status(422).json({
          error: 'The uploaded dataset is empty or contains no data rows.',
        });
        return;
      }

      const previewRows = parsed.rows.slice(0, 8);
      const detected = detectColumns(parsed.headers, previewRows);
      const datasetId = storePreviewCache({
        filename: file.originalname,
        fileSizeBytes: file.size,
        headers: parsed.headers,
        rows: parsed.rows,
        createdAt: Date.now(),
      });

      res.json({
        datasetId,
        filename: file.originalname,
        fileSizeBytes: file.size,
        totalRows: parsed.rows.length,
        headers: parsed.headers,
        previewRows,
        detected,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to read uploaded dataset.';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/analyze-dataset', upload.single('file'), (req: Request, res: Response) => {
    try {
      let filename = '';
      let fileSizeBytes = 0;
      let headers: string[] = [];
      let rows: Array<Record<string, unknown>> = [];

      const datasetId = typeof req.body?.datasetId === 'string' ? req.body.datasetId : '';
      if (req.file) {
        const extError = validateDatasetExtension(req.file.originalname);
        if (extError) {
          res.status(400).json({ error: extError });
          return;
        }
        const parsed = parseSpreadsheetBuffer(req.file.buffer, req.file.originalname);
        filename = req.file.originalname;
        fileSizeBytes = req.file.size;
        headers = parsed.headers;
        rows = parsed.rows;
      } else if (datasetId && previewCache.has(datasetId)) {
        const cached = previewCache.get(datasetId)!;
        filename = cached.filename;
        fileSizeBytes = cached.fileSizeBytes;
        headers = cached.headers;
        rows = cached.rows;
      } else if (Array.isArray(req.body?.rows) && req.body.rows.length > 0) {
        rows = req.body.rows as Array<Record<string, unknown>>;
        headers = Array.isArray(req.body?.headers)
          ? (req.body.headers as string[])
          : Object.keys(rows[0] ?? {});
        filename = typeof req.body?.filename === 'string' ? req.body.filename : 'uploaded_dataset.csv';
        fileSizeBytes = Number(req.body?.fileSizeBytes) || 0;
      } else {
        res.status(400).json({
          error: 'Dataset session expired or missing file. Please upload your CSV or Excel file again.',
        });
        return;
      }

      if (rows.length === 0 || headers.length === 0) {
        res.status(422).json({ error: 'The dataset contains no rows to analyze.' });
        return;
      }

      const detected = detectColumns(headers, rows.slice(0, 8));
      const requestedTextCol =
        typeof req.body?.textColumn === 'string' && req.body.textColumn.trim()
          ? req.body.textColumn.trim()
          : detected.textColumn;

      if (!requestedTextCol || !headers.includes(requestedTextCol)) {
        res.status(400).json({
          error: 'Please select a valid text column from the dataset before running analysis.',
        });
        return;
      }

      const requestedLabelCol =
        typeof req.body?.labelColumn === 'string' &&
        req.body.labelColumn.trim() &&
        headers.includes(req.body.labelColumn.trim())
          ? req.body.labelColumn.trim()
          : null;

      const requestedDateCol =
        typeof req.body?.dateColumn === 'string' &&
        req.body.dateColumn.trim() &&
        headers.includes(req.body.dateColumn.trim())
          ? req.body.dateColumn.trim()
          : null;

      const modelId: ModelId = isValidModelId(req.body?.modelId)
        ? req.body.modelId
        : 'linear_svm_tuned';

      const summary = analyzeDatasetRows(rows, {
        filename,
        fileSizeBytes,
        textColumn: requestedTextCol,
        labelColumn: requestedLabelCol,
        dateColumn: requestedDateCol,
        modelId,
      });

      if (summary.kpis.totalRecordsAnalyzed === 0) {
        res.status(422).json({
          error: `No valid text records remained in column "${requestedTextCol}" after missing-value and preprocessing checks.`,
          validation: summary.validation,
        });
        return;
      }

      latestAnalysisSummary = summary;
      res.json(summary);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze dataset.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/analysis-summary', (_req: Request, res: Response) => {
    res.json({ summary: latestAnalysisSummary });
  });

  app.get('/api/download-results', (req: Request, res: Response) => {
    if (!latestAnalysisSummary) {
      res.status(404).json({ error: 'No analyzed dataset results are available for download.' });
      return;
    }

    const format = String(req.query.format ?? 'csv').toLowerCase();
    const baseName = latestAnalysisSummary.filename.replace(/\.[^.]+$/, '') || 'sentiment_results';

    if (format === 'xlsx' || format === 'excel') {
      const buf = exportSummaryToXlsxBuffer(latestAnalysisSummary);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${baseName}_analyzed.xlsx"`,
      );
      res.send(buf);
      return;
    }

    const csv = exportSummaryToCsv(latestAnalysisSummary);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${baseName}_analyzed.csv"`,
    );
    res.send(csv);
  });

  app.post('/api/download-results', (req: Request, res: Response) => {
    const summary: DatasetAnalysisSummary | null =
      req.body?.summary && Array.isArray(req.body.summary.records)
        ? (req.body.summary as DatasetAnalysisSummary)
        : latestAnalysisSummary;

    if (!summary) {
      res.status(404).json({ error: 'No analyzed dataset results available to export.' });
      return;
    }

    const format = String(req.query.format ?? req.body?.format ?? 'csv').toLowerCase();
    const baseName = summary.filename.replace(/\.[^.]+$/, '') || 'sentiment_results';

    if (format === 'xlsx' || format === 'excel') {
      const buf = exportSummaryToXlsxBuffer(summary);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${baseName}_analyzed.xlsx"`,
      );
      res.send(buf);
      return;
    }

    const csv = exportSummaryToCsv(summary);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${baseName}_analyzed.csv"`,
    );
    res.send(csv);
  });

  // Return JSON error payloads for Multer upload limits & unexpected API errors
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Uploaded file exceeds the 50 MB limit.'
          : `Upload error: ${err.message}`;
      res.status(400).json({ error: msg });
      return;
    }
    if (req.path.startsWith('/api/') && err) {
      const message = err instanceof Error ? err.message : 'Internal server error';
      res.status(500).json({ error: message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AeroSentiment] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[AeroSentiment] Fatal server startup error:', err);
  process.exit(1);
});

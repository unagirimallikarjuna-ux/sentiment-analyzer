import fs from 'node:fs';
import path from 'node:path';
import { createWorker, type Worker } from 'tesseract.js';

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg']);

let workerPromise: Promise<Worker> | null = null;
let ocrQueue: Promise<unknown> = Promise.resolve();

async function getOcrWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const hasLocalTrainedData = fs.existsSync(path.resolve(process.cwd(), 'eng.traineddata'));
      const worker = await createWorker(
        'eng',
        1,
        hasLocalTrainedData
          ? {
              langPath: process.cwd(),
              gzip: false,
            }
          : undefined,
      );
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

export function validateImageUpload(originalname: string, mimetype: string): string | null {
  const ext = path.extname(originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext) && !ALLOWED_MIME_TYPES.has((mimetype || '').toLowerCase())) {
    return 'Unsupported image format. Please upload a PNG, JPG, or JPEG image.';
  }
  return null;
}

export interface OcrExtractionResult {
  extractedText: string;
  ocrConfidence: number;
}

export async function extractTextFromImage(buffer: Buffer): Promise<OcrExtractionResult> {
  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded image file is empty.');
  }

  // Serialize recognize() calls against the shared Tesseract worker to avoid race conditions
  const task = ocrQueue.then(async () => {
    const worker = await getOcrWorker();
    const { data } = await worker.recognize(buffer);
    const cleanedText = (data.text ?? '')
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return {
      extractedText: cleanedText,
      ocrConfidence: Number(((data.confidence ?? 0) / 100).toFixed(4)),
    };
  });

  ocrQueue = task.catch(() => undefined);
  return task;
}

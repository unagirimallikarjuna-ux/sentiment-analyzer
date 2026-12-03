import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';
import { fitCorpusEngine, type SentimentLabel } from '../src/nlp/classifier.ts';

let initialized = false;

export function initializeCorpusEngine(): {
  trainingDocs: number;
  vocabSize: number;
  sourceFile: string | null;
} {
  if (initialized) {
    return { trainingDocs: 0, vocabSize: 0, sourceFile: null };
  }

  const candidatePaths = [
    path.resolve(process.cwd(), 'public/assets/aistudio/tweets_preprocessed_c23f34cb.csv'),
    path.resolve(process.cwd(), 'public/assets/tweets_preprocessed.csv'),
  ];

  const foundPath = candidatePaths.find((p) => fs.existsSync(p)) ?? null;
  if (!foundPath) {
    initialized = true;
    return { trainingDocs: 0, vocabSize: 0, sourceFile: null };
  }

  try {
    const fileBuf = fs.readFileSync(foundPath);
    const workbook = XLSX.read(fileBuf, { type: 'buffer', raw: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      initialized = true;
      return { trainingDocs: 0, vocabSize: 0, sourceFile: foundPath };
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

    const corpusRows: Array<{ cleanText: string; label: SentimentLabel }> = [];
    for (const row of rawRows) {
      const cleanText = String(row.clean_text ?? '').trim();
      const rawLabel = String(row.label ?? '').trim().toLowerCase();
      if (
        cleanText &&
        (rawLabel === 'negative' || rawLabel === 'neutral' || rawLabel === 'positive')
      ) {
        corpusRows.push({ cleanText, label: rawLabel });
      }
    }

    const res = fitCorpusEngine(corpusRows);
    initialized = true;
    return {
      trainingDocs: res.trainingDocs,
      vocabSize: res.vocabSize,
      sourceFile: path.relative(process.cwd(), foundPath),
    };
  } catch (err) {
    console.warn('Could not load preprocessed corpus CSV, falling back to built-in seed corpus:', err);
    initialized = true;
    return { trainingDocs: 0, vocabSize: 0, sourceFile: null };
  }
}

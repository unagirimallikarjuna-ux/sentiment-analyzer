import {
  classifyText,
  type ModelId,
  type SentimentLabel,
} from './classifier.ts';

export interface ColumnDetectionResult {
  columns: string[];
  textColumn: string | null;
  labelColumn: string | null;
  dateColumn: string | null;
}

export interface WordFrequencyItem {
  word: string;
  count: number;
  dominantClass: SentimentLabel;
}

export interface SentimentTrendPoint {
  date: string;
  negative: number;
  neutral: number;
  positive: number;
  total: number;
}

export interface PerClassEvalRow {
  cls: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface GroundTruthEvaluation {
  evaluatedCount: number;
  accuracy: number;
  precisionMacro: number;
  recallMacro: number;
  f1Macro: number;
  f1Weighted: number;
  perClass: PerClassEvalRow[];
  confusionMatrix: number[][];
}

export interface DatasetPredictionRecord {
  recordId: number;
  originalText: string;
  cleanText: string;
  predictedLabel: SentimentLabel;
  confidence: number;
  scores: Record<SentimentLabel, number>;
  actualLabel: SentimentLabel | null;
  dateValue: string | null;
  isEmptyAfterCleaning: boolean;
}

export interface DatasetAnalysisSummary {
  filename: string;
  fileSizeBytes: number;
  modelId: ModelId;
  modelName: string;
  textColumn: string;
  labelColumn: string | null;
  dateColumn: string | null;
  analyzedAt: string;
  validation: {
    totalRawRows: number;
    skippedMissingOrEmptyCount: number;
    emptyAfterCleaningCount: number;
    validAnalyzedCount: number;
  };
  kpis: {
    totalRecordsAnalyzed: number;
    positiveCount: number;
    negativeCount: number;
    neutralCount: number;
    positivePct: number;
    negativePct: number;
    neutralPct: number;
  };
  wordFrequencies: WordFrequencyItem[];
  sentimentTrend: SentimentTrendPoint[] | null;
  evaluation: GroundTruthEvaluation | null;
  records: DatasetPredictionRecord[];
}

export function normalizeActualLabel(raw: unknown): SentimentLabel | null {
  if (raw === null || raw === undefined) return null;
  const val = String(raw).trim().toLowerCase();
  if (!val) return null;
  if (val === 'negative' || val === 'neg' || val === '0') return 'negative';
  if (val === 'neutral' || val === 'neu' || val === '1') return 'neutral';
  if (val === 'positive' || val === 'pos' || val === '2') return 'positive';
  return null;
}

export function parseFlexibleDate(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const year = raw.getUTCFullYear();
    if (year >= 1990 && year <= 2035) {
      return raw.toISOString().slice(0, 10);
    }
    return null;
  }

  const str = String(raw).trim();
  if (!str || /^\d+(\.\d+)?$/.test(str)) {
    // Reject bare numeric IDs (like tweet_id) being misread as dates
    return null;
  }
  if (!/[-/:\sT]/.test(str)) return null;

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getUTCFullYear();
  if (year < 1990 || year > 2035) return null;
  return parsed.toISOString().slice(0, 10);
}

export function detectColumns(
  headers: string[],
  sampleRows: Array<Record<string, unknown>>,
): ColumnDetectionResult {
  const columns = headers.filter((h) => h.trim().length > 0);
  if (columns.length === 0) {
    return { columns: [], textColumn: null, labelColumn: null, dateColumn: null };
  }

  const lowerMap = columns.map((col) => ({ col, lower: col.toLowerCase().trim() }));

  // 1. Auto-detect text column
  const textPriority = [
    'text',
    'tweet',
    'message',
    'review',
    'comment',
    'feedback',
    'content',
    'body',
    'description',
  ];
  let textColumn: string | null = null;
  for (const candidate of textPriority) {
    const match = lowerMap.find((c) => c.lower === candidate || c.lower.includes(candidate));
    if (match && !match.lower.includes('clean') && !match.lower.includes('stem')) {
      textColumn = match.col;
      break;
    }
  }
  if (!textColumn) {
    // Fallback: pick column with longest average non-empty string length in preview
    let bestLen = 0;
    for (const col of columns) {
      const vals = sampleRows.map((r) => String(r[col] ?? '').trim()).filter(Boolean);
      if (vals.length === 0) continue;
      const avg = vals.reduce((acc, s) => acc + s.length, 0) / vals.length;
      if (avg > bestLen) {
        bestLen = avg;
        textColumn = col;
      }
    }
  }

  // 2. Auto-detect optional label/sentiment column
  const labelPriority = [
    'airline_sentiment',
    'sentiment',
    'label',
    'actual_sentiment',
    'actual',
    'target',
    'class',
  ];
  let labelColumn: string | null = null;
  for (const candidate of labelPriority) {
    const match = lowerMap.find(
      (c) =>
        (c.lower === candidate || c.lower.includes(candidate)) &&
        !c.lower.includes('confidence') &&
        !c.lower.includes('gold') &&
        c.col !== textColumn,
    );
    if (match) {
      const validCount = sampleRows
        .slice(0, 15)
        .filter((r) => normalizeActualLabel(r[match.col]) !== null).length;
      if (validCount > 0) {
        labelColumn = match.col;
        break;
      }
    }
  }

  // 3. Auto-detect optional date column
  const datePriority = ['tweet_created', 'created_at', 'date', 'timestamp', 'time', 'day'];
  let dateColumn: string | null = null;
  for (const candidate of datePriority) {
    const match = lowerMap.find(
      (c) =>
        (c.lower === candidate || c.lower.includes(candidate)) &&
        !c.lower.includes('zone') &&
        c.col !== textColumn &&
        c.col !== labelColumn,
    );
    if (match) {
      const validDates = sampleRows
        .slice(0, 15)
        .filter((r) => parseFlexibleDate(r[match.col]) !== null).length;
      if (validDates > 0) {
        dateColumn = match.col;
        break;
      }
    }
  }

  return { columns, textColumn, labelColumn, dateColumn };
}

function computeGroundTruthEvaluation(
  pairs: Array<{ actual: SentimentLabel; predicted: SentimentLabel }>,
): GroundTruthEvaluation {
  const classes: SentimentLabel[] = ['negative', 'neutral', 'positive'];
  const idxMap: Record<SentimentLabel, number> = { negative: 0, neutral: 1, positive: 2 };
  const cm = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  let correct = 0;
  for (const pair of pairs) {
    const r = idxMap[pair.actual];
    const c = idxMap[pair.predicted];
    cm[r][c] += 1;
    if (pair.actual === pair.predicted) correct += 1;
  }

  const total = pairs.length || 1;
  const accuracy = correct / total;
  const perClass: PerClassEvalRow[] = [];

  for (let i = 0; i < classes.length; i++) {
    const tp = cm[i][i];
    const fp = cm[0][i] + cm[1][i] + cm[2][i] - tp;
    const fn = cm[i][0] + cm[i][1] + cm[i][2] - tp;
    const support = cm[i][0] + cm[i][1] + cm[i][2];
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    perClass.push({
      cls: classes[i].charAt(0).toUpperCase() + classes[i].slice(1),
      precision: Number(precision.toFixed(4)),
      recall: Number(recall.toFixed(4)),
      f1: Number(f1.toFixed(4)),
      support,
    });
  }

  const activeClasses = perClass.filter((r) => r.support > 0 || cm.some((_, idx) => cm[idx][perClass.indexOf(r)] > 0));
  const denom = Math.max(1, activeClasses.length);
  const precisionMacro = perClass.reduce((a, r) => a + r.precision, 0) / denom;
  const recallMacro = perClass.reduce((a, r) => a + r.recall, 0) / denom;
  const f1Macro = perClass.reduce((a, r) => a + r.f1, 0) / denom;

  const precisionWeighted = perClass.reduce((a, r) => a + r.precision * r.support, 0) / total;
  const recallWeighted = perClass.reduce((a, r) => a + r.recall * r.support, 0) / total;
  const f1Weighted = perClass.reduce((a, r) => a + r.f1 * r.support, 0) / total;
  void precisionWeighted;
  void recallWeighted;

  return {
    evaluatedCount: pairs.length,
    accuracy: Number(accuracy.toFixed(4)),
    precisionMacro: Number(precisionMacro.toFixed(4)),
    recallMacro: Number(recallMacro.toFixed(4)),
    f1Macro: Number(f1Macro.toFixed(4)),
    f1Weighted: Number(f1Weighted.toFixed(4)),
    perClass,
    confusionMatrix: cm,
  };
}

export function analyzeDatasetRows(
  rows: Array<Record<string, unknown>>,
  options: {
    filename: string;
    fileSizeBytes: number;
    textColumn: string;
    labelColumn?: string | null;
    dateColumn?: string | null;
    modelId?: ModelId;
  },
): DatasetAnalysisSummary {
  const modelId: ModelId = options.modelId ?? 'linear_svm_tuned';
  const records: DatasetPredictionRecord[] = [];
  let skippedMissingOrEmptyCount = 0;
  let emptyAfterCleaningCount = 0;

  let positiveCount = 0;
  let negativeCount = 0;
  let neutralCount = 0;
  let modelName = 'Linear SVM (tuned)';

  const wordCounts = new Map<
    string,
    { total: number; negative: number; neutral: number; positive: number }
  >();
  const trendMap = new Map<string, SentimentTrendPoint>();
  const evalPairs: Array<{ actual: SentimentLabel; predicted: SentimentLabel }> = [];

  for (let i = 0; i < rows.length; i++) {
    const rawRow = rows[i];
    const rawVal = rawRow[options.textColumn];
    const text = rawVal === null || rawVal === undefined ? '' : String(rawVal).trim();

    if (!text) {
      skippedMissingOrEmptyCount += 1;
      continue;
    }

    const res = classifyText(text, modelId);
    modelName = res.modelName;

    if (res.isEmptyAfterCleaning) {
      emptyAfterCleaningCount += 1;
      continue;
    }

    const actualLabel = options.labelColumn ? normalizeActualLabel(rawRow[options.labelColumn]) : null;
    const dateValue = options.dateColumn ? parseFlexibleDate(rawRow[options.dateColumn]) : null;

    if (res.predictedLabel === 'positive') positiveCount += 1;
    else if (res.predictedLabel === 'negative') negativeCount += 1;
    else neutralCount += 1;

    // Word frequency aggregation from lemmatized clean tokens
    for (const token of res.trace.lemmatizedTokens) {
      const entry = wordCounts.get(token) ?? { total: 0, negative: 0, neutral: 0, positive: 0 };
      entry.total += 1;
      entry[res.predictedLabel] += 1;
      wordCounts.set(token, entry);
    }

    if (dateValue) {
      const pt = trendMap.get(dateValue) ?? {
        date: dateValue,
        negative: 0,
        neutral: 0,
        positive: 0,
        total: 0,
      };
      pt[res.predictedLabel] += 1;
      pt.total += 1;
      trendMap.set(dateValue, pt);
    }

    if (actualLabel) {
      evalPairs.push({ actual: actualLabel, predicted: res.predictedLabel });
    }

    records.push({
      recordId: records.length + 1,
      originalText: text,
      cleanText: res.cleanText,
      predictedLabel: res.predictedLabel,
      confidence: res.confidence,
      scores: res.scores,
      actualLabel,
      dateValue,
      isEmptyAfterCleaning: false,
    });
  }

  const totalAnalyzed = records.length;
  const pct = (n: number) => (totalAnalyzed > 0 ? Number(((n / totalAnalyzed) * 100).toFixed(2)) : 0);

  const wordFrequencies: WordFrequencyItem[] = Array.from(wordCounts.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 18)
    .map(([word, stats]) => {
      const maxCls = Math.max(stats.negative, stats.neutral, stats.positive);
      const dominantClass: SentimentLabel =
        stats.positive === maxCls ? 'positive' : stats.neutral === maxCls ? 'neutral' : 'negative';
      return { word, count: stats.total, dominantClass };
    });

  const sentimentTrend =
    options.dateColumn && trendMap.size > 0
      ? Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date))
      : null;

  const evaluation =
    options.labelColumn && evalPairs.length > 0 ? computeGroundTruthEvaluation(evalPairs) : null;

  return {
    filename: options.filename,
    fileSizeBytes: options.fileSizeBytes,
    modelId,
    modelName,
    textColumn: options.textColumn,
    labelColumn: options.labelColumn || null,
    dateColumn: options.dateColumn || null,
    analyzedAt: new Date().toISOString(),
    validation: {
      totalRawRows: rows.length,
      skippedMissingOrEmptyCount,
      emptyAfterCleaningCount,
      validAnalyzedCount: totalAnalyzed,
    },
    kpis: {
      totalRecordsAnalyzed: totalAnalyzed,
      positiveCount,
      negativeCount,
      neutralCount,
      positivePct: pct(positiveCount),
      negativePct: pct(negativeCount),
      neutralPct: pct(neutralCount),
    },
    wordFrequencies,
    sentimentTrend,
    evaluation,
    records,
  };
}

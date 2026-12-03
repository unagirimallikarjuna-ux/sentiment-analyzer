import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeDatasetRows,
  detectColumns,
  normalizeActualLabel,
  parseFlexibleDate,
} from './datasetAnalytics.ts';

test('detectColumns auto-identifies text, label, and date columns accurately', () => {
  const headers = ['tweet_id', 'airline_sentiment', 'tweet_created', 'text'];
  const sample = [
    {
      tweet_id: '570306',
      airline_sentiment: 'negative',
      tweet_created: '2015-02-24 11:35:52',
      text: '@united my flight was delayed for 4 hours!',
    },
    {
      tweet_id: '570307',
      airline_sentiment: 'positive',
      tweet_created: '2015-02-25 09:10:00',
      text: '@JetBlue thank you for the awesome service!',
    },
  ];
  const detected = detectColumns(headers, sample);
  assert.equal(detected.textColumn, 'text');
  assert.equal(detected.labelColumn, 'airline_sentiment');
  assert.equal(detected.dateColumn, 'tweet_created');
});

test('parseFlexibleDate parses valid dates and rejects bare numeric IDs', () => {
  assert.equal(parseFlexibleDate('2015-02-24 11:35:52'), '2015-02-24');
  assert.equal(parseFlexibleDate(new Date('2026-03-10T00:00:00Z')), '2026-03-10');
  assert.equal(parseFlexibleDate('570306133677760513'), null);
  assert.equal(parseFlexibleDate('not a date'), null);
});

test('normalizeActualLabel maps standard sentiment strings', () => {
  assert.equal(normalizeActualLabel('Positive'), 'positive');
  assert.equal(normalizeActualLabel('NEG'), 'negative');
  assert.equal(normalizeActualLabel('neutral'), 'neutral');
  assert.equal(normalizeActualLabel('unknown'), null);
});

test('analyzeDatasetRows validates missing text, calculates KPIs, word frequencies, trend, and ground-truth evaluation', () => {
  const rows = [
    {
      tweet_created: '2015-02-24',
      text: 'The flight was smooth and the crew were really friendly, thank you!',
      airline_sentiment: 'positive',
    },
    {
      tweet_created: '2015-02-24',
      text: 'My bag is lost and nobody at the counter will help me.',
      airline_sentiment: 'negative',
    },
    {
      tweet_created: '2015-02-25',
      text: 'What time does the first flight to Boston leave tomorrow?',
      airline_sentiment: 'neutral',
    },
    {
      tweet_created: '2015-02-25',
      text: '   ',
      airline_sentiment: 'negative',
    },
    {
      tweet_created: '2015-02-25',
      text: '@united https://t.co/abc 123',
      airline_sentiment: 'neutral',
    },
  ];

  const summary = analyzeDatasetRows(rows, {
    filename: 'sample_test.csv',
    fileSizeBytes: 512,
    textColumn: 'text',
    labelColumn: 'airline_sentiment',
    dateColumn: 'tweet_created',
    modelId: 'linear_svm_tuned',
  });

  assert.equal(summary.validation.totalRawRows, 5);
  assert.equal(summary.validation.skippedMissingOrEmptyCount, 1);
  assert.equal(summary.validation.emptyAfterCleaningCount, 1);
  assert.equal(summary.validation.validAnalyzedCount, 3);

  assert.equal(summary.kpis.totalRecordsAnalyzed, 3);
  assert.equal(summary.kpis.positiveCount, 1);
  assert.equal(summary.kpis.negativeCount, 1);
  assert.equal(summary.kpis.neutralCount, 1);

  assert.ok(summary.wordFrequencies.length > 0);
  assert.ok(summary.wordFrequencies.some((w) => w.word === 'flight' && w.count === 2));

  assert.ok(summary.sentimentTrend);
  assert.equal(summary.sentimentTrend.length, 2);
  assert.equal(summary.sentimentTrend[0].date, '2015-02-24');
  assert.equal(summary.sentimentTrend[0].total, 2);

  assert.ok(summary.evaluation);
  assert.equal(summary.evaluation.accuracy, 1);
  assert.equal(summary.evaluation.f1Macro, 1);
});

test('analyzeDatasetRows sets sentimentTrend and evaluation to null when date and label columns are absent', () => {
  const rows = [{ message: 'Great service, I will definitely fly with you again.' }];
  const summary = analyzeDatasetRows(rows, {
    filename: 'no_dates.csv',
    fileSizeBytes: 120,
    textColumn: 'message',
  });
  assert.equal(summary.sentimentTrend, null);
  assert.equal(summary.evaluation, null);
  assert.equal(summary.kpis.positiveCount, 1);
});

test('parseSpreadsheetBuffer handles UTF-8 BOM CSV and multi-sheet XLSX with leading blank rows', async () => {
  const XLSX = await import('xlsx');
  const { parseSpreadsheetBuffer } = await import('../../server/datasetService.ts');

  const bomCsv = Buffer.from('\uFEFFtweet,label\n"Great flight “ever”!",positive\n', 'utf8');
  const parsedCsv = parseSpreadsheetBuffer(bomCsv, 'bom_test.csv');
  assert.deepEqual(parsedCsv.headers, ['tweet', 'label']);
  assert.equal(parsedCsv.rows.length, 1);
  assert.equal(parsedCsv.rows[0].tweet, 'Great flight “ever”!');

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([]), 'EmptySheet');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      [],
      ['text', 'text', 'created_at'],
      ['Delayed four hours', 'extra', '2026-01-10'],
    ]),
    'DataSheet',
  );
  const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  const parsedXlsx = parseSpreadsheetBuffer(xlsxBuf, 'multi_sheet.xlsx');
  assert.deepEqual(parsedXlsx.headers, ['text', 'text (2)', 'created_at']);
  assert.equal(parsedXlsx.rows.length, 1);
  assert.equal(parsedXlsx.rows[0].text, 'Delayed four hours');
});


import { AlertCircle, Download, Play, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { SAMPLE_DATASET_TWEETS, SAMPLE_NEW_SENTENCES } from '../data/benchmarkData';
import {
  AVAILABLE_MODELS,
  classifyBatch,
  parseCsvTexts,
  resultsToCsv,
  type ClassificationResult,
  type ModelId,
  type SentimentLabel,
} from '../nlp/classifier';
import { SentimentDonutChart } from './Charts';
import { SentimentLabelTag } from './SentimentBadge';

const INITIAL_BATCH_TEXT = SAMPLE_NEW_SENTENCES.map((s) => s.sentence).join('\n');

export function BatchAnalyzerView() {
  const [rawLines, setRawLines] = useState<string>(INITIAL_BATCH_TEXT);
  const [modelId, setModelId] = useState<ModelId>('linear_svm_tuned');
  const [filterClass, setFilterClass] = useState<'all' | SentimentLabel>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<ClassificationResult[]>(() =>
    classifyBatch(INITIAL_BATCH_TEXT.split('\n'), 'linear_svm_tuned'),
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runBatch = (textInput: string, targetModel: ModelId) => {
    const lines = textInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setErrorMsg('Paste one or more messages (one per line) or upload a CSV file before running.');
      setResults([]);
      return;
    }
    setErrorMsg(null);
    setResults(classifyBatch(lines, targetModel));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const extracted = parseCsvTexts(content);
      if (extracted.length === 0) {
        setErrorMsg('No text rows were found in the uploaded file.');
        return;
      }
      const joined = extracted.join('\n');
      setRawLines(joined);
      runBatch(joined, modelId);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCsv = () => {
    if (results.length === 0) return;
    const csv = resultsToCsv(results);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aerosentiment_batch_${modelId}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const counts = {
    total: results.length,
    negative: results.filter((r) => !r.isEmptyAfterCleaning && r.predictedLabel === 'negative').length,
    neutral: results.filter((r) => !r.isEmptyAfterCleaning && r.predictedLabel === 'neutral').length,
    positive: results.filter((r) => !r.isEmptyAfterCleaning && r.predictedLabel === 'positive').length,
  };

  const filteredResults =
    filterClass === 'all'
      ? results
      : results.filter((r) => !r.isEmptyAfterCleaning && r.predictedLabel === filterClass);

  return (
    <div className="space-y-6">
      {/* Input & Controls */}
      <section
        aria-labelledby="batch-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="batch-heading" className="text-lg font-semibold text-slate-900">
              Batch Text &amp; CSV Classification
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Classify multiple tweets or upload a CSV containing a <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">text</code> column.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="batch-model-select" className="sr-only">
              Select classification model
            </label>
            <select
              id="batch-model-select"
              value={modelId}
              onChange={(e) => {
                const next = e.target.value as ModelId;
                setModelId(next);
                if (rawLines.trim()) runBatch(rawLines, next);
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="hidden"
              aria-label="Upload CSV or text file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload CSV</span>
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="batch-textarea" className="block text-sm font-medium text-slate-800">
            Messages (one per line)
          </label>
          <textarea
            id="batch-textarea"
            rows={5}
            value={rawLines}
            onChange={(e) => {
              setRawLines(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Paste tweets or customer feedback lines here, one message per line..."
            className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          {errorMsg && (
            <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runBatch(rawLines, modelId)}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Batch Analysis</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const sample = SAMPLE_DATASET_TWEETS.map((t) => t.rawText).join('\n');
                setRawLines(sample);
                runBatch(sample, modelId);
              }}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Load Table 14 Tweets
            </button>
            <button
              type="button"
              onClick={() => {
                setRawLines('');
                setResults([]);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>

          <button
            type="button"
            disabled={results.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Processed Rows</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {counts.total}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Negative</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
            {counts.negative}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Neutral</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-orange-600">
            {counts.neutral}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Positive</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {counts.positive}
          </div>
        </div>
      </div>

      {/* Visual Batch Distribution & Confidence Panel */}
      {results.length > 0 && (
        <section
          aria-labelledby="batch-visual-heading"
          className="rounded-lg border border-slate-200 bg-white p-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <h3 id="batch-visual-heading" className="text-base font-semibold text-slate-900 mb-3">
                Batch Sentiment Mix
              </h3>
              <SentimentDonutChart
                size={128}
                centerValue={`${counts.total}`}
                centerLabel="Tweets"
                segments={[
                  { label: 'negative', value: counts.negative },
                  { label: 'neutral', value: counts.neutral },
                  { label: 'positive', value: counts.positive },
                ]}
              />
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span>Proportional Class Split</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {counts.negative} Neg · {counts.neutral} Neu · {counts.positive} Pos
                  </span>
                </div>
                <div className="h-4 w-full rounded-md bg-slate-100 overflow-hidden flex">
                  {counts.negative > 0 && (
                    <div
                      className="h-full bg-blue-600 transition-all duration-200"
                      style={{ width: `${(counts.negative / counts.total) * 100}%` }}
                      title={`Negative: ${counts.negative}`}
                    />
                  )}
                  {counts.neutral > 0 && (
                    <div
                      className="h-full bg-orange-500 transition-all duration-200"
                      style={{ width: `${(counts.neutral / counts.total) * 100}%` }}
                      title={`Neutral: ${counts.neutral}`}
                    />
                  )}
                  {counts.positive > 0 && (
                    <div
                      className="h-full bg-emerald-600 transition-all duration-200"
                      style={{ width: `${(counts.positive / counts.total) * 100}%` }}
                      title={`Positive: ${counts.positive}`}
                    />
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">
                  Prediction Confidence Distribution
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  {[
                    {
                      label: 'High (≥ 80%)',
                      count: results.filter((r) => !r.isEmptyAfterCleaning && r.confidence >= 0.8).length,
                      color: 'bg-emerald-600',
                    },
                    {
                      label: 'Medium (60–79%)',
                      count: results.filter(
                        (r) => !r.isEmptyAfterCleaning && r.confidence >= 0.6 && r.confidence < 0.8,
                      ).length,
                      color: 'bg-blue-600',
                    },
                    {
                      label: 'Low (< 60%)',
                      count: results.filter((r) => !r.isEmptyAfterCleaning && r.confidence < 0.6).length,
                      color: 'bg-orange-500',
                    },
                  ].map((tier) => (
                    <div key={tier.label} className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>{tier.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {tier.count}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${tier.color}`}
                          style={{ width: `${(tier.count / Math.max(1, counts.total)) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Results Table */}
      <section
        aria-labelledby="batch-results-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 id="batch-results-heading" className="text-base font-semibold text-slate-900">
            Batch Classification Results
          </h3>

          <div
            role="group"
            aria-label="Filter results by sentiment class"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(['all', 'negative', 'neutral', 'positive'] as const).map((cls) => {
              const active = filterClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setFilterClass(cls)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>
        </div>

        {results.length === 0 ? (
          <div className="mt-6 rounded-md border border-dashed border-slate-300 p-8 text-center">
            <p className="text-sm font-medium text-slate-800">No batch results yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Load the sample tweets or paste text lines above and click Run Batch Analysis.
            </p>
            <button
              type="button"
              onClick={() => {
                setRawLines(INITIAL_BATCH_TEXT);
                runBatch(INITIAL_BATCH_TEXT, modelId);
              }}
              className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Load Table 13 Test Sentences
            </button>
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No rows matched the <span className="font-semibold capitalize">{filterClass}</span> filter.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-3 w-10">#</th>
                  <th className="py-2.5 px-3">Raw Input</th>
                  <th className="py-2.5 px-3">Preprocessed Tokens</th>
                  <th className="py-2.5 px-3">Prediction</th>
                  <th className="py-2.5 pl-3 text-right">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResults.map((row, idx) => (
                  <tr key={`${idx}-${row.rawText.slice(0, 24)}`} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-mono text-xs tabular-nums text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-800 max-w-md">
                      {row.rawText}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600 max-w-sm">
                      {row.cleanText || '(empty)'}
                    </td>
                    <td className="py-3 px-3">
                      <SentimentLabelTag
                        label={row.isEmptyAfterCleaning ? 'empty' : row.predictedLabel}
                      />
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-xs tabular-nums text-slate-800">
                      {row.isEmptyAfterCleaning ? '—' : `${(row.confidence * 100).toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

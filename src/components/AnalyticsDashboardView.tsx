import { Download, FileSpreadsheet, Search, UploadCloud } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SentimentLabel } from '../nlp/classifier';
import type { DatasetAnalysisSummary } from '../nlp/datasetAnalytics';
import { downloadResultsFile, formatBytes } from '../services/api';
import {
  SentimentComparisonChart,
  SentimentCountBarChart,
  SentimentDonutChart,
  SentimentTrendChart,
  WordFrequencyChart,
} from './Charts';
import { SentimentLabelTag } from './SentimentBadge';

interface AnalyticsDashboardViewProps {
  summary: DatasetAnalysisSummary | null;
  onGoToUpload: () => void;
}

const PAGE_SIZE = 25;

export function AnalyticsDashboardView({ summary, onGoToUpload }: AnalyticsDashboardViewProps) {
  const [filterLabel, setFilterLabel] = useState<'all' | SentimentLabel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<'csv' | 'xlsx' | null>(null);

  const filteredRecords = useMemo(() => {
    if (!summary) return [];
    const q = searchQuery.trim().toLowerCase();
    return summary.records.filter((rec) => {
      if (filterLabel !== 'all' && rec.predictedLabel !== filterLabel) return false;
      if (q) {
        const hitText = rec.originalText.toLowerCase().includes(q);
        const hitId = String(rec.recordId).includes(q);
        if (!hitText && !hitId) return false;
      }
      return true;
    });
  }, [summary, filterLabel, searchQuery]);

  if (!summary) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <FileSpreadsheet className="h-6 w-6" />
        </div>
        <div className="max-w-md mx-auto space-y-1.5">
          <h2 className="text-lg font-semibold text-slate-900">
            No Dataset Analyzed Yet
          </h2>
          <p className="text-sm text-slate-600">
            Upload a CSV or Excel dataset and click Analyze Dataset to populate dynamic KPI cards,
            charts, word frequencies, and downloadable predictions.
          </p>
        </div>
        <div>
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Go to Dataset Analysis</span>
          </button>
        </div>
      </section>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRecords = filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const chartItems = [
    { label: 'positive' as SentimentLabel, count: summary.kpis.positiveCount, pct: summary.kpis.positivePct },
    { label: 'negative' as SentimentLabel, count: summary.kpis.negativeCount, pct: summary.kpis.negativePct },
    { label: 'neutral' as SentimentLabel, count: summary.kpis.neutralCount, pct: summary.kpis.neutralPct },
  ];

  const handleExport = async (format: 'csv' | 'xlsx') => {
    setExportError(null);
    setIsExporting(format);
    try {
      await downloadResultsFile(format, summary);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Uploaded Dataset Metadata & Export Header */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-lg font-semibold text-slate-900">
              {summary.filename}
            </h2>
            <span className="font-mono text-xs text-slate-500">
              ({formatBytes(summary.fileSizeBytes)})
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Model: <strong className="text-slate-900">{summary.modelName}</strong> (pre-trained, not
            retrained on upload) · Text column:{' '}
            <code className="font-mono text-slate-800">{summary.textColumn}</code> · Validated{' '}
            <span className="font-mono tabular-nums">
              {summary.validation.validAnalyzedCount.toLocaleString()} /{' '}
              {summary.validation.totalRawRows.toLocaleString()}
            </span>{' '}
            rows
            {summary.validation.skippedMissingOrEmptyCount > 0 && (
              <> ({summary.validation.skippedMissingOrEmptyCount} missing/empty skipped)</>
            )}
            {summary.validation.emptyAfterCleaningCount > 0 && (
              <> ({summary.validation.emptyAfterCleaningCount} empty after cleaning skipped)</>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isExporting !== null}
            onClick={() => void handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExporting === 'csv' ? 'Exporting CSV...' : 'Download CSV'}</span>
          </button>
          <button
            type="button"
            disabled={isExporting !== null}
            onClick={() => void handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExporting === 'xlsx' ? 'Exporting Excel...' : 'Download Excel (.xlsx)'}</span>
          </button>
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            <span>New Dataset</span>
          </button>
        </div>
      </section>

      {exportError && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          {exportError}
        </div>
      )}

      {/* 7 Required KPI Cards */}
      <section aria-label="Sentiment analysis KPI metrics" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4 col-span-2 sm:col-span-1">
          <div className="text-[11px] font-medium text-slate-500">Total Analyzed</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.kpis.totalRecordsAnalyzed.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Valid records</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-emerald-700">Positive Count</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {summary.kpis.positiveCount.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Records</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-blue-700">Negative Count</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
            {summary.kpis.negativeCount.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Records</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-orange-700">Neutral Count</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-orange-700">
            {summary.kpis.neutralCount.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Records</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-emerald-700">Positive %</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.kpis.positivePct.toFixed(1)}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Share</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-blue-700">Negative %</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.kpis.negativePct.toFixed(1)}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Share</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-orange-700">Neutral %</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.kpis.neutralPct.toFixed(1)}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Share</div>
        </div>
      </section>

      {/* Primary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Sentiment Distribution</h3>
            <p className="text-xs text-slate-500">Proportional share across uploaded records</p>
          </div>
          <SentimentDonutChart
            size={146}
            centerValue={summary.kpis.totalRecordsAnalyzed.toLocaleString()}
            centerLabel="records"
            segments={[
              { label: 'positive', value: summary.kpis.positiveCount },
              { label: 'negative', value: summary.kpis.negativeCount },
              { label: 'neutral', value: summary.kpis.neutralCount },
            ]}
          />
        </section>

        <section className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Sentiment Count Bar Chart</h3>
            <p className="text-xs text-slate-500">Absolute counts per predicted class</p>
          </div>
          <SentimentCountBarChart items={chartItems} />
        </section>

        <section className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Positive vs Negative vs Neutral %
            </h3>
            <p className="text-xs text-slate-500">Direct percentage balance comparison</p>
          </div>
          <SentimentComparisonChart items={chartItems} />
        </section>
      </div>

      {/* Most Frequent Words + Conditional Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className={`${
            summary.sentimentTrend ? 'lg:col-span-5' : 'lg:col-span-12'
          } rounded-lg border border-slate-200 bg-white p-5 space-y-4`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Most Frequently Used Words
              </h3>
              <p className="text-xs text-slate-500">
                Top lemmatized terms colored by dominant predicted class
              </p>
            </div>
          </div>
          <WordFrequencyChart words={summary.wordFrequencies} />
        </section>

        {/* Sentiment Trend Analysis — rendered ONLY when a valid date column exists */}
        {summary.sentimentTrend && summary.sentimentTrend.length > 0 && (
          <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Sentiment Trend Analysis
              </h3>
              <p className="text-xs text-slate-500">
                Daily predicted sentiment volume from valid dates in{' '}
                <code className="font-mono text-slate-700">{summary.dateColumn}</code>
              </p>
            </div>
            <SentimentTrendChart points={summary.sentimentTrend} />
          </section>
        )}
      </div>

      {/* Ground-Truth Evaluation — rendered ONLY when Actual Sentiment Column is provided */}
      {summary.evaluation && (
        <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Uploaded Dataset Ground-Truth Evaluation
              </h3>
              <p className="text-xs text-slate-500">
                Evaluated against column <code className="font-mono text-slate-800">{summary.labelColumn}</code> across{' '}
                <span className="font-mono tabular-nums">{summary.evaluation.evaluatedCount.toLocaleString()}</span> labeled records
                (separate from original internship test benchmarks).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Uploaded Accuracy</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {(summary.evaluation.accuracy * 100).toFixed(2)}%
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Macro Precision</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {summary.evaluation.precisionMacro.toFixed(4)}
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Macro Recall</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {summary.evaluation.recallMacro.toFixed(4)}
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Macro F1</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {summary.evaluation.f1Macro.toFixed(4)}
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-slate-500">Weighted F1</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {summary.evaluation.f1Weighted.toFixed(4)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 px-3 text-right">Precision</th>
                    <th className="py-2 px-3 text-right">Recall</th>
                    <th className="py-2 px-3 text-right">F1-Score</th>
                    <th className="py-2 pl-3 text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.evaluation.perClass.map((row) => (
                    <tr key={row.cls}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{row.cls}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.precision.toFixed(4)}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.recall.toFixed(4)}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">{row.f1.toFixed(4)}</td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-600">{row.support}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-6 overflow-x-auto">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Confusion Matrix (Rows = Actual, Columns = Predicted)
              </div>
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 px-2 text-left">Actual \ Pred</th>
                    <th className="py-2 px-2">Negative</th>
                    <th className="py-2 px-2">Neutral</th>
                    <th className="py-2 px-2">Positive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(['Negative', 'Neutral', 'Positive'] as const).map((clsName, rIdx) => (
                    <tr key={clsName}>
                      <td className="py-2 px-2 text-left font-medium text-slate-800">{clsName}</td>
                      {summary.evaluation!.confusionMatrix[rIdx].map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-2 px-2 font-mono tabular-nums ${
                            rIdx === cIdx
                              ? 'bg-blue-50 font-bold text-blue-900'
                              : 'text-slate-600'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Searchable & Filterable Prediction Table */}
      <section aria-labelledby="predictions-table-heading" className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 id="predictions-table-heading" className="text-base font-semibold text-slate-900">
              Detailed Prediction Results
            </h3>
            <p className="text-xs text-slate-500">
              Showing {filteredRecords.length.toLocaleString()} matching records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Sentiment Filter Group */}
            <div role="group" aria-label="Filter predictions by sentiment" className="inline-flex rounded-md bg-slate-100 p-1">
              {(['all', 'positive', 'negative', 'neutral'] as const).map((tab) => {
                const active = filterLabel === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setFilterLabel(tab);
                      setPage(1);
                    }}
                    className={`rounded px-3 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                aria-label="Search analyzed records"
                placeholder="Search text or ID..."
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="rounded-md border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none w-56"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3 w-20 font-mono">Record ID</th>
                <th className="py-2.5 px-3">Original Text</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Predicted Sentiment</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Confidence Score</th>
                {summary.labelColumn && (
                  <th className="py-2.5 px-3 whitespace-nowrap">Actual Sentiment</th>
                )}
                {summary.dateColumn && (
                  <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + (summary.labelColumn ? 1 : 0) + (summary.dateColumn ? 1 : 0)}
                    className="py-8 text-center text-slate-500"
                  >
                    No prediction rows match your current filter criteria.
                  </td>
                </tr>
              ) : (
                pageRecords.map((rec) => (
                  <tr key={rec.recordId} className="hover:bg-slate-50 align-top">
                    <td className="py-2.5 px-3 font-mono text-slate-500 tabular-nums">
                      #{rec.recordId}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 max-w-xl break-words">
                      {rec.originalText}
                    </td>
                    <td className="py-2.5 px-3">
                      <SentimentLabelTag label={rec.predictedLabel} />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-800">
                      {(rec.confidence * 100).toFixed(1)}%
                    </td>
                    {summary.labelColumn && (
                      <td className="py-2.5 px-3">
                        {rec.actualLabel ? (
                          <SentimentLabelTag label={rec.actualLabel} />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    )}
                    {summary.dateColumn && (
                      <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {rec.dateValue ?? '—'}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

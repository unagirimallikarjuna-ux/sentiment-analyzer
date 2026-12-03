import { ArrowUpDown } from 'lucide-react';
import { useState } from 'react';
import {
  BEST_MODEL_REPORT,
  BILSTM_HISTORY,
  CONFUSION_MATRIX,
  CONFUSION_MATRIX_LABELS,
  GRID_SEARCH_RESULTS,
  MODEL_BENCHMARKS,
  type ModelBenchmarkRow,
} from '../data/benchmarkData';
import {
  BiLstmCurvesChart,
  ModelComparisonGroupedBarChart,
  type GroupedBarItem,
} from './Charts';

type SortKey = 'accuracy' | 'f1Macro' | 'f1Weighted' | 'precisionMacro' | 'recallMacro';
type CategoryFilter = 'all' | ModelBenchmarkRow['category'];

const COMPARISON_CHART_ITEMS: GroupedBarItem[] = [
  { label: 'Linear SVM', sublabel: 'Tuned TF-IDF', accuracy: 0.7984, f1Macro: 0.7363 },
  { label: 'LogReg', sublabel: 'Tuned TF-IDF', accuracy: 0.7831, f1Macro: 0.7251 },
  { label: 'LogReg', sublabel: 'BoW (Base)', accuracy: 0.7876, f1Macro: 0.7217 },
  { label: 'Linear SVM', sublabel: 'TF-IDF (Base)', accuracy: 0.7807, f1Macro: 0.7047 },
  { label: 'BiLSTM', sublabel: 'Keras (3 ep)', accuracy: 0.7713, f1Macro: 0.6801 },
  { label: 'Naive Bayes', sublabel: 'BoW (Base)', accuracy: 0.7689, f1Macro: 0.6792 },
  { label: 'Naive Bayes', sublabel: 'TF-IDF (Base)', accuracy: 0.7124, f1Macro: 0.5258 },
];

function getConfusionCellColors(value: number, maxVal = 1620): {
  backgroundColor: string;
  color: string;
  borderColor: string;
} {
  const t = Math.max(0, Math.min(1, value / maxVal));
  // Piecewise Blues colormap interpolation: #f8fafc -> #dbeafe -> #60a5fa -> #1e40af
  const stops: Array<[number, [number, number, number]]> = [
    [0, [248, 250, 252]],
    [0.12, [219, 234, 254]],
    [0.32, [147, 197, 253]],
    [0.65, [59, 130, 246]],
    [1, [30, 64, 175]],
  ];
  let rgb: [number, number, number] = stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const local = (t - t0) / (t1 - t0);
      rgb = [
        Math.round(c0[0] + (c1[0] - c0[0]) * local),
        Math.round(c0[1] + (c1[1] - c0[1]) * local),
        Math.round(c0[2] + (c1[2] - c0[2]) * local),
      ];
      break;
    }
  }
  const darkBg = t >= 0.48;
  return {
    backgroundColor: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`,
    color: darkBg ? '#ffffff' : '#0f172a',
    borderColor: darkBg ? '#1d4ed8' : '#cbd5e1',
  };
}

export function BenchmarksView({ hideSummaryCards = false }: { hideSummaryCards?: boolean }) {
  const [sortKey, setSortKey] = useState<SortKey>('f1Macro');
  const [sortAsc, setSortAsc] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const filteredModels = MODEL_BENCHMARKS.filter((row) =>
    categoryFilter === 'all' ? true : row.category === categoryFilter,
  ).sort((a, b) => (sortAsc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]));

  return (
    <div className="space-y-6">
      {/* Top 4-Card KPI Strip */}
      {!hideSummaryCards && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Champion Accuracy</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              79.84%
            </div>
            <div className="mt-1 text-xs text-slate-500">Linear SVM (tuned)</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Champion Macro F1</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
              0.7363
            </div>
            <div className="mt-1 text-xs text-slate-500">5-fold CV selected</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Held-Out Test Split</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              2,882
            </div>
            <div className="mt-1 text-xs text-slate-500">Stratified 20% unseen</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Models Evaluated</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              10
            </div>
            <div className="mt-1 text-xs text-slate-500">6 Base · 3 Tuned · BiLSTM</div>
          </div>
        </div>
      )}

      {/* 10-Model Leaderboard Table */}
      <section
        aria-labelledby="leaderboard-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div>
            <h2 id="leaderboard-heading" className="text-base font-semibold text-slate-900">
              Test-Set Model Leaderboard (Table 11)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Evaluated on the identical 2,882-tweet stratified held-out test set (random_state = 42).
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter models by category"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0 self-start xl:self-auto"
          >
            {(['all', 'Tuned (GridSearchCV)', 'Baseline', 'Deep Learning'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'all' ? 'All Models' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-2">Model</th>
                <th className="py-2.5 px-1.5">Features</th>
                <th className="py-2.5 px-1.5">Stage</th>
                {(
                  [
                    ['accuracy', 'Accuracy'],
                    ['precisionMacro', 'Macro Prec'],
                    ['recallMacro', 'Macro Rec'],
                    ['f1Macro', 'Macro F1'],
                    ['f1Weighted', 'Weighted F1'],
                  ] as Array<[SortKey, string]>
                ).map(([key, label]) => (
                  <th key={key} className="py-2.5 px-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort(key)}
                      className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                    >
                      <span>{label}</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredModels.map((row) => (
                <tr
                  key={`${row.model}-${row.features}`}
                  className={row.isWinner ? 'bg-blue-50/60' : 'hover:bg-slate-50'}
                >
                  <td className="py-2.5 pr-2 text-[13px] font-medium text-slate-900 whitespace-nowrap">
                    {row.model}
                    {row.isWinner && (
                      <span className="ml-1.5 text-xs font-normal text-blue-700">· Selected</span>
                    )}
                  </td>
                  <td className="py-2.5 px-1.5 text-xs text-slate-600 whitespace-nowrap">
                    {row.features}
                  </td>
                  <td className="py-2.5 px-1.5 text-xs text-slate-500 whitespace-nowrap">
                    {row.category === 'Tuned (GridSearchCV)' ? 'GridSearchCV' : row.category}
                  </td>
                  <td className="py-2.5 px-1.5 text-right font-mono text-xs tabular-nums text-slate-800">
                    {(row.accuracy * 100).toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-1.5 text-right font-mono text-xs tabular-nums text-slate-700">
                    {row.precisionMacro.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-1.5 text-right font-mono text-xs tabular-nums text-slate-700">
                    {row.recallMacro.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-1.5 text-right font-mono text-xs tabular-nums font-semibold text-slate-900">
                    {row.f1Macro.toFixed(4)}
                  </td>
                  <td className="py-2.5 pl-1.5 text-right font-mono text-xs tabular-nums text-slate-700">
                    {row.f1Weighted.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Model Comparison Grouped Bar Chart (Fig 5) */}
      <section
        aria-labelledby="acc-f1-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 id="acc-f1-heading" className="text-base font-semibold text-slate-900">
              Model Comparison: Accuracy vs. Macro F1 on Test Set (Fig 5)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Tuned Linear SVM leads both metrics; Naive Bayes TF-IDF macro F1 drops to 0.526 due to class imbalance.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
              Accuracy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-orange-600" />
              Macro F1
            </span>
          </div>
        </div>

        <div className="mt-4">
          <ModelComparisonGroupedBarChart items={COMPARISON_CHART_ITEMS} />
        </div>
      </section>

      {/* Confusion Matrix & Classification Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-labelledby="confusion-heading"
          className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div>
            <h3 id="confusion-heading" className="text-base font-semibold text-slate-900">
              Confusion Matrix — Linear SVM (tuned) (Fig 6)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Rows represent true labels; columns represent predicted labels (n = 2,882).
            </p>

            <div className="mt-5 overflow-x-auto">
              <div className="min-w-[340px]">
                <div className="grid grid-cols-4 gap-2 text-xs font-medium text-slate-500 mb-2 text-center">
                  <div className="text-left">True \ Pred</div>
                  {CONFUSION_MATRIX_LABELS.map((l) => (
                    <div key={l} className="capitalize">
                      {l}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  {CONFUSION_MATRIX.map((row, i) => {
                    const rowSum = row.reduce((a, b) => a + b, 0);
                    return (
                      <div key={CONFUSION_MATRIX_LABELS[i]} className="grid grid-cols-4 gap-2 items-center">
                        <div className="text-xs font-medium capitalize text-slate-700">
                          {CONFUSION_MATRIX_LABELS[i]}
                        </div>
                        {row.map((val, j) => {
                          const pct = ((val / rowSum) * 100).toFixed(1);
                          const cellStyle = getConfusionCellColors(val);
                          return (
                            <div
                              key={`${i}-${j}`}
                              style={cellStyle}
                              className="rounded-md border p-3 text-center transition-transform"
                            >
                              <div className="font-mono text-sm font-bold tabular-nums">{val}</div>
                              <div className="font-mono text-xs tabular-nums opacity-85">
                                {pct}%
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Continuous Blues Colorbar Legend */}
          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span className="font-mono tabular-nums">0</span>
            <div
              className="h-2.5 flex-1 rounded-full border border-slate-200"
              style={{
                background:
                  'linear-gradient(90deg, rgb(248,250,252) 0%, rgb(219,234,254) 18%, rgb(147,197,253) 40%, rgb(59,130,246) 72%, rgb(30,64,175) 100%)',
              }}
            />
            <span className="font-mono tabular-nums">1,620 tweets</span>
          </div>
        </section>

        <section
          aria-labelledby="class-report-heading"
          className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div>
            <h3 id="class-report-heading" className="text-base font-semibold text-slate-900">
              Per-Class Classification Report (Table 8)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Balanced class weights boosted macro recall from 0.6827 to 0.7284. Neutral remains the hardest class (31.4% confused with Negative).
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 px-3 text-right">Precision</th>
                    <th className="py-2 px-3 text-right">Recall</th>
                    <th className="py-2 px-3 text-right">F1-Score</th>
                    <th className="py-2 pl-3 text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {BEST_MODEL_REPORT.map((r) => (
                    <tr key={r.cls}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{r.cls}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                        {r.precision.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                        {r.recall.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-semibold">
                        {r.f1.toFixed(4)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums text-slate-600">
                        {r.support.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-slate-200 bg-slate-50 font-medium">
                    <td className="py-2.5 pr-3 text-xs text-slate-700">Macro Average</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">0.7453</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">0.7284</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-semibold">0.7363</td>
                    <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums">2,882</td>
                  </tr>
                  <tr className="bg-slate-50 font-medium">
                    <td className="py-2.5 pr-3 text-xs text-slate-700">Weighted Average</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">0.7940</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">0.7984</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-semibold">0.7957</td>
                    <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums">2,882</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* BiLSTM Training History & Curves (Fig 7 & Table 10) */}
      <section
        aria-labelledby="bilstm-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 id="bilstm-heading" className="text-base font-semibold text-slate-900">
              Bidirectional LSTM Training Curves &amp; Epoch History (Fig 7 &amp; Table 10)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              1,084,867 parameters · EarlyStopping (patience = 2) restored Epoch 1 weights as validation loss diverged in Epochs 2–3.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
            Test Acc 77.13% · Macro F1 0.6801
          </span>
        </div>

        <div className="mt-4">
          <BiLstmCurvesChart history={BILSTM_HISTORY} />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2 pr-3">Epoch</th>
                <th className="py-2 px-3 text-right">Train Acc</th>
                <th className="py-2 px-3 text-right">Val Acc</th>
                <th className="py-2 px-3 text-right">Train Loss</th>
                <th className="py-2 pl-3 text-right">Val Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BILSTM_HISTORY.map((row) => (
                <tr key={row.epoch} className={row.best ? 'bg-blue-50/60' : ''}>
                  <td className="py-2.5 pr-3 font-mono text-xs tabular-nums font-medium text-slate-900">
                    Epoch {row.epoch} {row.best ? '· Best' : ''}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {row.trainAcc.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {row.valAcc.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {row.trainLoss.toFixed(4)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums font-semibold">
                    {row.valLoss.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* GridSearchCV Hyperparameter Tuning Table */}
      <section
        aria-labelledby="gridsearch-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <h3 id="gridsearch-heading" className="text-base font-semibold text-slate-900">
          5-Fold Stratified GridSearchCV Results (Table 9)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Vectorisers were placed inside scikit-learn Pipelines so vocabulary and IDF weights were never leaked across CV folds.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Model</th>
                <th className="py-2.5 px-3 text-right">Candidates</th>
                <th className="py-2.5 px-3 text-right">CV Macro F1</th>
                <th className="py-2.5 px-3 text-right">Test Accuracy</th>
                <th className="py-2.5 px-3 text-right">Test Macro F1</th>
                <th className="py-2.5 pl-4">Best Hyperparameters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {GRID_SEARCH_RESULTS.map((g) => (
                <tr key={g.model} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                    {g.model}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {g.candidates}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {g.cvF1Macro.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {(g.testAccuracy * 100).toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-semibold">
                    {g.testF1Macro.toFixed(4)}
                  </td>
                  <td className="py-2.5 pl-4 font-mono text-xs text-slate-600">
                    {g.bestParams}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

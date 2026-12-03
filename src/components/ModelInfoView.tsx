import { BarChart3, Code2, Database, Info } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchModelInfo, type ModelInfoResponse } from '../services/api';
import { BenchmarksView } from './BenchmarksView';
import { DatasetEdaView } from './DatasetEdaView';
import { MethodologyView } from './MethodologyView';

type ModelSubTab = 'benchmarks' | 'eda' | 'pipeline';

export function ModelInfoView() {
  const [subTab, setSubTab] = useState<ModelSubTab>('benchmarks');
  const [serverInfo, setServerInfo] = useState<ModelInfoResponse | null>(null);

  useEffect(() => {
    void fetchModelInfo().then((data) => {
      if (data) setServerInfo(data);
    });
  }, []);

  return (
    <div className="space-y-6">
      {/* Separation Notice & Reported Test Summary */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Info className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Original Internship Report Benchmarks (2,882 Test Tweets)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              These metrics are fixed historical evaluation results reported in the internship project
              notebook on the 80/20 stratified hold-out split (Seed 42). Models load pre-fitted startup
              artifacts ({serverInfo?.engine.corpusLoaded ? `${serverInfo.engine.trainingDocs.toLocaleString()} corpus tweets, ${serverInfo.engine.vocabSize.toLocaleString()} TF-IDF terms` : 'TF-IDF (1,2)-grams'}) and are never retrained when users upload new datasets.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Model information sections"
            className="inline-flex rounded-lg bg-slate-100 p-1 self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'benchmarks'}
              onClick={() => setSubTab('benchmarks')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'benchmarks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Evaluation Results</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'eda'}
              onClick={() => setSubTab('eda')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'eda' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              <span>Original Dataset EDA</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'pipeline'}
              onClick={() => setSubTab('pipeline')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'pipeline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Pipeline &amp; Code</span>
            </button>
          </div>
        </div>

        {/* Exact Reported Champion Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5">
            <div className="text-[11px] text-slate-500">Accuracy</div>
            <div className="font-mono text-base font-bold tabular-nums text-slate-900">79.84%</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5">
            <div className="text-[11px] text-slate-500">Macro F1-Score</div>
            <div className="font-mono text-base font-bold tabular-nums text-slate-900">0.7363</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5">
            <div className="text-[11px] text-slate-500">Weighted F1-Score</div>
            <div className="font-mono text-base font-bold tabular-nums text-slate-900">0.7957</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5">
            <div className="text-[11px] text-slate-500">Macro Precision</div>
            <div className="font-mono text-base font-bold tabular-nums text-slate-900">0.7453</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-500">Macro Recall</div>
            <div className="font-mono text-base font-bold tabular-nums text-slate-900">0.7284</div>
          </div>
        </div>
      </section>

      {subTab === 'benchmarks' && <BenchmarksView hideSummaryCards />}
      {subTab === 'eda' && <DatasetEdaView />}
      {subTab === 'pipeline' && <MethodologyView />}
    </div>
  );
}

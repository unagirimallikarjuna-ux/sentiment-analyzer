import { ArrowRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import {
  CODE_SNIPPETS,
  PIPELINE_STAGES,
  PROJECT_METADATA,
} from '../data/benchmarkData';

const STAGE_THEMES: Record<string, { borderTop: string; labelColor: string; phase: string }> = {
  '01': { borderTop: 'border-t-2 border-t-blue-600', labelColor: 'text-blue-700', phase: 'Data Prep' },
  '02': { borderTop: 'border-t-2 border-t-blue-600', labelColor: 'text-blue-700', phase: 'Data Prep' },
  '03': { borderTop: 'border-t-2 border-t-indigo-600', labelColor: 'text-indigo-700', phase: 'NLP & Features' },
  '04': { borderTop: 'border-t-2 border-t-indigo-600', labelColor: 'text-indigo-700', phase: 'NLP & Features' },
  '05': { borderTop: 'border-t-2 border-t-emerald-600', labelColor: 'text-emerald-700', phase: 'Modeling' },
  '06': { borderTop: 'border-t-2 border-t-emerald-600', labelColor: 'text-emerald-700', phase: 'Modeling' },
  '07': { borderTop: 'border-t-2 border-t-orange-500', labelColor: 'text-orange-700', phase: 'Eval & Tuning' },
  '08': { borderTop: 'border-t-2 border-t-orange-500', labelColor: 'text-orange-700', phase: 'Eval & Tuning' },
};

const FUNNEL_STEPS = [
  { label: 'Raw Corpus', count: '14,640', sub: '15 columns', style: 'border-slate-300 bg-slate-50 text-slate-900' },
  { label: 'Deduplicated', count: '14,427', sub: '−213 dup texts', style: 'border-blue-200 bg-blue-50/70 text-blue-950' },
  { label: 'Clean Non-Empty', count: '14,407', sub: '−20 empty rows', style: 'border-indigo-200 bg-indigo-50/70 text-indigo-950' },
  { label: 'Train Split (80%)', count: '11,525', sub: 'Stratified CV pool', style: 'border-emerald-200 bg-emerald-50/70 text-emerald-950' },
  { label: 'Test Split (20%)', count: '2,882', sub: 'Held-out benchmark', style: 'border-orange-200 bg-orange-50/70 text-orange-950' },
];

export function MethodologyView() {
  const [activeSnippetId, setActiveSnippetId] = useState(CODE_SNIPPETS[0].id);
  const [copied, setCopied] = useState(false);

  const activeSnippet =
    CODE_SNIPPETS.find((s) => s.id === activeSnippetId) ?? CODE_SNIPPETS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted iframe contexts; ignore silently
    }
  };

  return (
    <div className="space-y-6">
      {/* Corpus & Split Transformation Funnel */}
      <section
        aria-labelledby="funnel-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 id="funnel-heading" className="text-base font-semibold text-slate-900">
              Corpus Filtering &amp; Leak-Free Split Funnel
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Strict deduplication and train/test isolation prior to TF-IDF vocabulary fitting (random_state = {PROJECT_METADATA.randomState}).
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
            13,579 (1,2)-gram features
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {FUNNEL_STEPS.map((item, idx) => (
            <div key={item.label} className="flex items-stretch gap-2">
              <div className={`flex-1 rounded-md border p-3.5 ${item.style}`}>
                <div className="text-xs font-medium opacity-80">{item.label}</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums">{item.count}</div>
                <div className="mt-0.5 text-[11px] font-mono opacity-75">{item.sub}</div>
              </div>
              {idx < FUNNEL_STEPS.length - 1 && (
                <div className="hidden lg:flex items-center text-slate-300">
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 8-Stage Sentiment Analysis Pipeline */}
      <section
        aria-labelledby="pipeline-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 id="pipeline-heading" className="text-base font-semibold text-slate-900">
              8-Stage Sentiment Analysis Pipeline (Fig 2)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              End-to-end reproducible workflow executed with random_state = {PROJECT_METADATA.randomState}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-blue-600" /> Data Prep
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-indigo-600" /> NLP &amp; Features
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-emerald-600" /> Modeling
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-orange-500" /> Eval &amp; Tuning
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PIPELINE_STAGES.map((stage) => {
            const theme = STAGE_THEMES[stage.step] ?? STAGE_THEMES['01'];
            return (
              <div
                key={stage.step}
                className={`min-w-0 break-words rounded-md border border-slate-200 bg-slate-50/50 p-4 ${theme.borderTop}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-mono font-semibold ${theme.labelColor}`}>
                    {stage.step}. {stage.title}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {stage.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Source Code Explorer */}
      <section
        aria-labelledby="code-explorer-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 id="code-explorer-heading" className="text-base font-semibold text-slate-900">
              Notebook Implementation Reference (Sentiment_Analysis.ipynb)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Core Python pipeline modules ported into the interactive TypeScript classifier.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Python code snippets"
          className="mt-4 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1"
        >
          {CODE_SNIPPETS.map((snippet) => {
            const active = snippet.id === activeSnippetId;
            return (
              <button
                key={snippet.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSnippetId(snippet.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {snippet.title}
              </button>
            );
          })}
        </div>

        <pre className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100 leading-relaxed">
          <code>{activeSnippet.code}</code>
        </pre>
      </section>

      {/* Project & Internship Attribution */}
      <section
        aria-labelledby="project-info-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <h2 id="project-info-heading" className="text-base font-semibold text-slate-900">
          Project &amp; Research Attribution
        </h2>

        <dl className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <div className="border-b border-slate-100 pb-2.5">
            <dt className="text-xs text-slate-500">Project Title</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_METADATA.title}</dd>
          </div>
          <div className="border-b border-slate-100 pb-2.5">
            <dt className="text-xs text-slate-500">Author &amp; Registration</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {PROJECT_METADATA.author} ({PROJECT_METADATA.regNo})
            </dd>
          </div>
          <div className="border-b border-slate-100 pb-2.5">
            <dt className="text-xs text-slate-500">Department &amp; University</dt>
            <dd className="mt-0.5 text-slate-800">{PROJECT_METADATA.institution}</dd>
          </div>
          <div className="border-b border-slate-100 pb-2.5">
            <dt className="text-xs text-slate-500">Internship Organisation &amp; Role</dt>
            <dd className="mt-0.5 text-slate-800">
              {PROJECT_METADATA.organisation} · {PROJECT_METADATA.role} ({PROJECT_METADATA.period})
            </dd>
          </div>
          <div className="pb-1">
            <dt className="text-xs text-slate-500">Dataset</dt>
            <dd className="mt-0.5 text-slate-800">
              {PROJECT_METADATA.datasetName} ({PROJECT_METADATA.datasetSource})
            </dd>
          </div>
          <div className="pb-1">
            <dt className="text-xs text-slate-500">Faculty Guide &amp; Certificate</dt>
            <dd className="mt-0.5 text-slate-800">
              {PROJECT_METADATA.supervisor} · Cert {PROJECT_METADATA.certificateNo}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

import { Activity, ArrowRight, BarChart3, FileSpreadsheet, Image as ImageIcon, LayoutDashboard } from 'lucide-react';
import { PROJECT_METADATA } from '../data/benchmarkData';
import type { NavTab } from './Sidebar';

interface HomeViewProps {
  onNavigate: (tab: NavTab) => void;
  hasDatasetResult: boolean;
}

export function HomeView({ onNavigate, hasDatasetResult }: HomeViewProps) {
  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            NLP Internship Project · Three-Class Sentiment Workbench
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
            Sentiment Analysis Using Natural Language Processing
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Classify customer text, extracted image screenshots (OCR), and CSV/Excel datasets into{' '}
            <strong className="font-semibold text-emerald-700">Positive</strong>,{' '}
            <strong className="font-semibold text-blue-700">Negative</strong>, and{' '}
            <strong className="font-semibold text-orange-700">Neutral</strong> categories using the
            NLTK negation-preserving preprocessing pipeline and TF-IDF (1,2)-gram Linear SVM model
            validated on 14,407 US Airline tweets.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('dataset')}
              className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <span>Start Analysis</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('image-ocr')}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <ImageIcon className="h-4 w-4 text-slate-600" />
              <span>Analyze Image (OCR)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('classifier')}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Activity className="h-4 w-4 text-slate-600" />
              <span>Live Text Classifier</span>
            </button>
          </div>
        </div>

        {/* Reported Benchmark Snapshot */}
        <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Reported Test Accuracy</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              79.84%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Linear SVM · TF-IDF</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Macro F1-Score</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              0.7363
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">5-fold CV selected</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Weighted F1-Score</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              0.7957
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">2,882 unseen tweets</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Macro Precision</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              0.7453
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Balanced weights</div>
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3.5 col-span-2 sm:col-span-1">
            <div className="text-xs text-slate-500">Macro Recall</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              0.7284
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">3 sentiment classes</div>
          </div>
        </div>
      </section>

      {/* Workflow Cards */}
      <section aria-labelledby="modules-heading" className="space-y-3">
        <h3 id="modules-heading" className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Application Modules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold text-base">
                <FileSpreadsheet className="h-5 w-5 text-blue-600 shrink-0" />
                <span>CSV &amp; Excel Dataset Analysis</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Upload CSV, XLSX, or XLS files, preview rows, select the text column, optionally map
                actual sentiment and date columns, and run batch NLP predictions across every valid
                record.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('dataset')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Dataset Upload</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold text-base">
                <ImageIcon className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>Image Upload &amp; OCR Sentiment</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Upload PNG, JPG, or JPEG screenshots containing text. Tesseract OCR extracts the
                readable text first, then runs the pre-trained NLP pipeline purely on the extracted
                text.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('image-ocr')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Image OCR</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold text-base">
                <LayoutDashboard className="h-5 w-5 text-orange-600 shrink-0" />
                <span>Interactive Analytics Dashboard</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Automatically renders 7 dynamic KPIs, distribution pie and count charts, most
                frequent terms, conditional date trends, ground-truth confusion matrices, searchable
                tables, and CSV/Excel exports.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate(hasDatasetResult ? 'dashboard' : 'dataset')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{hasDatasetResult ? 'View Active Dashboard' : 'Upload Data for Dashboard'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-slate-900 font-semibold text-base">
                <BarChart3 className="h-5 w-5 text-slate-700 shrink-0" />
                <span>Model Performance &amp; Notebook Benchmarks</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Inspect all 10 evaluated models, Linear SVM GridSearchCV results, Keras BiLSTM
                epoch curves, the 14,407-tweet exploratory analysis, and notebook code references.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('model-info')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Model Benchmarks</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Attribution Card */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-500">Intern Author</div>
            <div className="mt-0.5 font-semibold text-slate-900">{PROJECT_METADATA.author}</div>
            <div className="font-mono text-slate-500">Reg: {PROJECT_METADATA.regNo}</div>
          </div>
          <div>
            <div className="text-slate-500">Academic Institution</div>
            <div className="mt-0.5 font-medium text-slate-800">{PROJECT_METADATA.institution}</div>
          </div>
          <div>
            <div className="text-slate-500">Host Organisation</div>
            <div className="mt-0.5 font-semibold text-slate-900">{PROJECT_METADATA.organisation}</div>
            <div className="text-slate-500">{PROJECT_METADATA.role} · {PROJECT_METADATA.period}</div>
          </div>
          <div>
            <div className="text-slate-500">Dataset &amp; Reproducibility</div>
            <div className="mt-0.5 font-medium text-slate-800">{PROJECT_METADATA.datasetName}</div>
            <div className="font-mono text-slate-500">Random Seed {PROJECT_METADATA.randomState} · Supervisor {PROJECT_METADATA.supervisor}</div>
          </div>
        </div>
      </section>
    </div>
  );
}

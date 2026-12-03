import { useEffect, useState } from 'react';
import { AnalyticsDashboardView } from './components/AnalyticsDashboardView';
import { DatasetUploadView } from './components/DatasetUploadView';
import { HomeView } from './components/HomeView';
import { ImageOcrView } from './components/ImageOcrView';
import { LiveClassifierView } from './components/LiveClassifierView';
import { ModelInfoView } from './components/ModelInfoView';
import { Sidebar, type NavTab } from './components/Sidebar';
import type { DatasetAnalysisSummary } from './nlp/datasetAnalytics';
import { fetchLatestAnalysisSummary } from './services/api';

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  home: {
    title: 'Project Overview & NLP Workflow',
    subtitle: 'Three-class Positive · Negative · Neutral classification for text, OCR images, and datasets',
  },
  'image-ocr': {
    title: 'Image Analysis & OCR Sentiment',
    subtitle: 'Upload PNG, JPG, or JPEG images · Extract text with Tesseract OCR · Classify extracted text',
  },
  dataset: {
    title: 'CSV & Excel Dataset Analysis',
    subtitle: 'Preview records · Map text, sentiment, and date columns · Run pre-trained inference',
  },
  dashboard: {
    title: 'Interactive Analytics Dashboard',
    subtitle: 'Dynamic KPIs, distribution charts, word frequencies, conditional trends, and CSV/Excel exports',
  },
  classifier: {
    title: 'Live Text Classifier',
    subtitle: 'Real-time NLTK negation-aware preprocessing · TF-IDF (1,2)-gram token attribution',
  },
  'model-info': {
    title: 'Model Performance & Benchmarks',
    subtitle: 'Original internship evaluation results · 10-model comparison · Dataset EDA & source code',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [datasetSummary, setDatasetSummary] = useState<DatasetAnalysisSummary | null>(null);

  useEffect(() => {
    void fetchLatestAnalysisSummary().then((summary) => {
      if (summary) setDatasetSummary(summary);
    });
  }, []);

  const currentHeader = TAB_TITLES[activeTab];

  const handleDatasetComplete = (summary: DatasetAnalysisSummary) => {
    setDatasetSummary(summary);
    setActiveTab('dashboard');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasDatasetResult={datasetSummary !== null}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {currentHeader.title}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                {currentHeader.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeTab !== 'image-ocr' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('image-ocr')}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Image OCR
                </button>
              )}
              {activeTab !== 'dataset' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('dataset')}
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Upload Dataset
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-6">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'home' && (
              <HomeView
                onNavigate={setActiveTab}
                hasDatasetResult={datasetSummary !== null}
              />
            )}
            {activeTab === 'image-ocr' && <ImageOcrView />}
            {activeTab === 'dataset' && (
              <DatasetUploadView onAnalysisComplete={handleDatasetComplete} />
            )}
            {activeTab === 'dashboard' && (
              <AnalyticsDashboardView
                summary={datasetSummary}
                onGoToUpload={() => setActiveTab('dataset')}
              />
            )}
            {activeTab === 'classifier' && <LiveClassifierView />}
            {activeTab === 'model-info' && <ModelInfoView />}
          </div>
        </main>
      </div>
    </div>
  );
}

import {
  Activity,
  BarChart3,
  FileSpreadsheet,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

export type NavTab =
  | 'home'
  | 'image-ocr'
  | 'dataset'
  | 'dashboard'
  | 'classifier'
  | 'model-info';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hasDatasetResult: boolean;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'image-ocr', label: 'Image OCR', icon: ImageIcon },
  { id: 'dataset', label: 'Dataset Upload', icon: FileSpreadsheet },
  { id: 'dashboard', label: 'Analytics Dashboard', icon: LayoutDashboard },
  { id: 'classifier', label: 'Live Text Classifier', icon: Activity },
  { id: 'model-info', label: 'Model Performance', icon: BarChart3 },
];

export function Sidebar({ activeTab, onSelectTab, hasDatasetResult }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          AeroSentiment
        </a>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-b border-slate-200 bg-white px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'dashboard' && hasDatasetResult && (
                  <span className="font-mono text-[10px] opacity-80">Ready</span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Desktop 256px Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-200 bg-white">
        <div className="px-6 py-5 border-b border-slate-200">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleSelect('home');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap block"
          >
            AeroSentiment
          </a>
          <p className="mt-1 text-xs text-slate-500">
            NLP Sentiment Workbench
          </p>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'dashboard' && hasDatasetResult && (
                  <span className="font-mono text-[10px] opacity-80">Ready</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500 space-y-1.5">
          <div className="font-medium text-slate-700">Selected Champion</div>
          <div>Linear SVM (tuned) · TF-IDF</div>
          <div className="font-mono tabular-nums text-slate-700">
            79.84% Acc · 0.7363 Macro F1
          </div>
          <div className="pt-1 text-slate-400">
            14,407 Tweets · Seed 42
          </div>
        </div>
      </aside>
    </>
  );
}

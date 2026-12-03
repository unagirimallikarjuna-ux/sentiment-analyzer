import type { SentimentLabel } from '../nlp/classifier';

interface SentimentBadgeProps {
  label: SentimentLabel | 'empty';
  size?: 'sm' | 'md';
}

const STYLE_MAP: Record<SentimentLabel | 'empty', { text: string; classes: string; symbol: string }> = {
  negative: {
    text: 'Negative',
    classes: 'bg-blue-50 text-blue-800 border-blue-200',
    symbol: '−',
  },
  neutral: {
    text: 'Neutral',
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
    symbol: '=',
  },
  positive: {
    text: 'Positive',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    symbol: '+',
  },
  empty: {
    text: 'Empty Tokens',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    symbol: '∅',
  },
};

export function SentimentLabelTag({ label, size = 'sm' }: SentimentBadgeProps) {
  const cfg = STYLE_MAP[label];
  const sizing = size === 'md' ? 'px-3 py-1 text-sm font-semibold' : 'px-2 py-0.5 text-xs font-medium';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border whitespace-nowrap shrink-0 ${cfg.classes} ${sizing}`}
    >
      <span aria-hidden="true" className="font-mono font-semibold">
        {cfg.symbol}
      </span>
      <span>{cfg.text}</span>
    </span>
  );
}

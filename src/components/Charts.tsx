import { useState } from 'react';
import type { SentimentLabel, TokenAttribution } from '../nlp/classifier';

export const SENTIMENT_HEX: Record<SentimentLabel, string> = {
  negative: '#2563eb',
  neutral: '#ea580c',
  positive: '#059669',
};

interface DonutSegment {
  label: SentimentLabel;
  value: number;
}

interface SentimentDonutChartProps {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  size?: number;
}

export function SentimentDonutChart({
  segments,
  centerValue,
  centerLabel,
  size = 148,
}: SentimentDonutChartProps) {
  const total = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0) || 1;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Sentiment distribution donut chart: ${segments
            .map((s) => `${s.label} ${((s.value / total) * 100).toFixed(1)}%`)
            .join(', ')}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const fraction = Math.max(0, seg.value) / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += dashLength;
            if (dashLength <= 0.5) return null;
            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={SENTIMENT_HEX[seg.label]}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
            {centerValue}
          </span>
          <span className="text-[11px] font-medium text-slate-500">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 space-y-2 text-xs min-w-0">
        {segments.map((seg) => {
          const pct = ((seg.value / total) * 100).toFixed(1);
          return (
            <div key={seg.label} className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 capitalize text-slate-700 font-medium">
                <span
                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: SENTIMENT_HEX[seg.label] }}
                />
                {seg.label}
              </span>
              <span className="font-mono tabular-nums text-slate-800 font-semibold">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface FeatureAttributionChartProps {
  attributions: TokenAttribution[];
}

export function FeatureAttributionChart({ attributions }: FeatureAttributionChartProps) {
  if (attributions.length === 0) return null;
  const maxImpact = Math.max(...attributions.map((a) => a.impactScore), 0.1);

  return (
    <div className="space-y-2.5">
      {attributions.map((attr) => {
        const widthPct = Math.max(6, (attr.impactScore / maxImpact) * 100);
        const color = SENTIMENT_HEX[attr.dominantClass];
        return (
          <div key={attr.ngram} className="grid grid-cols-12 items-center gap-3 text-xs">
            <div className="col-span-5 sm:col-span-4 font-mono font-medium text-slate-800 truncate">
              {attr.ngram}
            </div>
            <div className="col-span-4 sm:col-span-6 h-5 rounded bg-slate-100 overflow-hidden flex items-center">
              <div
                className="h-full rounded-r transition-all duration-200"
                style={{ width: `${widthPct}%`, backgroundColor: color }}
              />
            </div>
            <div className="col-span-3 sm:col-span-2 text-right font-mono tabular-nums text-slate-700">
              {attr.impactScore.toFixed(3)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface GroupedBarItem {
  label: string;
  sublabel: string;
  accuracy: number;
  f1Macro: number;
}

export function ModelComparisonGroupedBarChart({ items }: { items: GroupedBarItem[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 760;
  const height = 280;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 56;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const minY = 0.5;
  const maxY = 0.85;

  const yToPx = (val: number) =>
    padTop + plotH - ((Math.max(minY, Math.min(maxY, val)) - minY) / (maxY - minY)) * plotH;

  const groupWidth = plotW / items.length;
  const barWidth = Math.min(26, groupWidth * 0.34);
  const ticks = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[540px] h-auto"
        role="img"
        aria-label="Model Comparison grouped bar chart showing Accuracy and Macro F1 score on test set"
      >
        {ticks.map((t) => {
          const y = yToPx(t);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {t.toFixed(2)}
              </text>
            </g>
          );
        })}

        <line
          x1={padLeft}
          y1={padTop}
          x2={padLeft}
          y2={height - padBottom}
          stroke="#94a3b8"
          strokeWidth={1}
        />

        {items.map((item, idx) => {
          const cx = padLeft + groupWidth * (idx + 0.5);
          const accY = yToPx(item.accuracy);
          const f1Y = yToPx(item.f1Macro);
          const baseY = yToPx(minY);
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={`${item.label}-${item.sublabel}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <rect
                  x={cx - groupWidth * 0.46}
                  y={padTop}
                  width={groupWidth * 0.92}
                  height={plotH}
                  rx={4}
                  fill="#f8fafc"
                />
              )}

              {/* Accuracy bar */}
              <rect
                x={cx - barWidth - 2}
                y={accY}
                width={barWidth}
                height={Math.max(2, baseY - accY)}
                rx={2}
                fill="#2563eb"
                opacity={hoveredIdx !== null && !isHovered ? 0.65 : 1}
              />
              <text
                x={cx - barWidth / 2 - 2}
                y={accY - 5}
                textAnchor="middle"
                className="fill-slate-800 text-[9px] font-mono font-semibold"
              >
                {item.accuracy.toFixed(3)}
              </text>

              {/* Macro F1 bar */}
              <rect
                x={cx + 2}
                y={f1Y}
                width={barWidth}
                height={Math.max(2, baseY - f1Y)}
                rx={2}
                fill="#ea580c"
                opacity={hoveredIdx !== null && !isHovered ? 0.65 : 1}
              />
              <text
                x={cx + barWidth / 2 + 2}
                y={f1Y - 5}
                textAnchor="middle"
                className="fill-slate-800 text-[9px] font-mono font-semibold"
              >
                {item.f1Macro.toFixed(3)}
              </text>

              <text
                x={cx}
                y={height - padBottom + 16}
                textAnchor="middle"
                className="fill-slate-800 text-[10px] font-medium"
              >
                {item.label}
              </text>
              <text
                x={cx}
                y={height - padBottom + 30}
                textAnchor="middle"
                className="fill-slate-500 text-[9px]"
              >
                {item.sublabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface BiLstmEpochPoint {
  epoch: number;
  trainAcc: number;
  valAcc: number;
  trainLoss: number;
  valLoss: number;
  best: boolean;
}

export function BiLstmCurvesChart({ history }: { history: BiLstmEpochPoint[] }) {
  const renderPanel = (
    title: string,
    trainKey: 'trainAcc' | 'trainLoss',
    valKey: 'valAcc' | 'valLoss',
    minY: number,
    maxY: number,
    ticks: number[],
  ) => {
    const w = 360;
    const h = 210;
    const pl = 44;
    const pr = 30;
    const pt = 20;
    const pb = 34;
    const pw = w - pl - pr;
    const ph = h - pt - pb;

    const xPx = (epoch: number) => pl + ((epoch - 1) / Math.max(1, history.length - 1)) * pw;
    const yPx = (val: number) => pt + ph - ((val - minY) / (maxY - minY)) * ph;

    const trainPts = history.map((d) => `${xPx(d.epoch)},${yPx(d[trainKey])}`).join(' ');
    const valPts = history.map((d) => `${xPx(d.epoch)},${yPx(d[valKey])}`).join(' ');

    return (
      <div className="rounded-md border border-slate-200 bg-slate-50/40 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-800">{title}</span>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              Train
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-orange-600" />
              Validation
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label={title}>
          {ticks.map((t) => {
            const y = yPx(t);
            return (
              <g key={t}>
                <line x1={pl} y1={y} x2={w - pr} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                <text
                  x={pl - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 text-[9px] font-mono"
                >
                  {t.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Best epoch dashed line at Epoch 1 */}
          <line
            x1={xPx(1)}
            y1={pt}
            x2={xPx(1)}
            y2={h - pb}
            stroke="#64748b"
            strokeWidth={1}
            strokeDasharray="4 3"
          />
          <text
            x={xPx(1) + 5}
            y={pt + 10}
            className="fill-slate-500 text-[9px] font-mono"
          >
            best epoch (1)
          </text>

          <polyline fill="none" stroke="#2563eb" strokeWidth={2.2} points={trainPts} />
          <polyline fill="none" stroke="#ea580c" strokeWidth={2.2} points={valPts} />

          {history.map((d) => (
            <g key={d.epoch}>
              <circle cx={xPx(d.epoch)} cy={yPx(d[trainKey])} r={4} fill="#2563eb" />
              <rect
                x={xPx(d.epoch) - 3.5}
                y={yPx(d[valKey]) - 3.5}
                width={7}
                height={7}
                fill="#ea580c"
              />
              <text
                x={xPx(d.epoch)}
                y={h - pb + 16}
                textAnchor="middle"
                className="fill-slate-600 text-[10px] font-mono"
              >
                Epoch {d.epoch}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {renderPanel('BiLSTM Accuracy per Epoch', 'trainAcc', 'valAcc', 0.68, 0.92, [0.7, 0.75, 0.8, 0.85, 0.9])}
      {renderPanel('BiLSTM Loss per Epoch', 'trainLoss', 'valLoss', 0.25, 0.75, [0.3, 0.4, 0.5, 0.6, 0.7])}
    </div>
  );
}

interface ClassColumnItem {
  label: SentimentLabel;
  count: number;
  pct: number;
}

export function ClassDistributionColumnChart({ items }: { items: ClassColumnItem[] }) {
  const w = 440;
  const h = 230;
  const pl = 48;
  const pr = 16;
  const pt = 28;
  const pb = 32;
  const pw = w - pl - pr;
  const ph = h - pt - pb;
  const maxVal = 10500;
  const ticks = [0, 2000, 4000, 6000, 8000, 10000];
  const colW = pw / items.length;
  const barW = Math.min(64, colW * 0.52);

  const yPx = (v: number) => pt + ph - (v / maxVal) * ph;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto"
      role="img"
      aria-label="Class distribution vertical bar chart of tweets"
    >
      {ticks.map((t) => {
        const y = yPx(t);
        return (
          <g key={t}>
            <line x1={pl} y1={y} x2={w - pr} y2={y} stroke="#e2e8f0" strokeWidth={1} />
            <text
              x={pl - 8}
              y={y + 3}
              textAnchor="end"
              className="fill-slate-500 text-[9px] font-mono"
            >
              {t.toLocaleString()}
            </text>
          </g>
        );
      })}

      {items.map((item, idx) => {
        const cx = pl + colW * (idx + 0.5);
        const topY = yPx(item.count);
        const baseY = yPx(0);
        return (
          <g key={item.label}>
            <rect
              x={cx - barW / 2}
              y={topY}
              width={barW}
              height={baseY - topY}
              rx={3}
              fill={SENTIMENT_HEX[item.label]}
            />
            <text
              x={cx}
              y={topY - 14}
              textAnchor="middle"
              className="fill-slate-900 text-[10px] font-mono font-semibold"
            >
              {item.count.toLocaleString()}
            </text>
            <text
              x={cx}
              y={topY - 3}
              textAnchor="middle"
              className="fill-slate-500 text-[9px] font-mono"
            >
              ({item.pct.toFixed(1)}%)
            </text>
            <text
              x={cx}
              y={h - pb + 16}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-medium capitalize"
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export interface SentimentCountItem {
  label: SentimentLabel;
  count: number;
  pct: number;
}

export function SentimentCountBarChart({ items }: { items: SentimentCountItem[] }) {
  const [hovered, setHovered] = useState<SentimentLabel | null>(null);
  const w = 440;
  const h = 236;
  const pl = 48;
  const pr = 16;
  const pt = 30;
  const pb = 34;
  const pw = w - pl - pr;
  const ph = h - pt - pb;

  const maxCount = Math.max(...items.map((i) => i.count), 1);
  const niceMax = Math.max(4, Math.ceil((maxCount * 1.15) / 4) * 4);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));
  const colW = pw / items.length;
  const barW = Math.min(68, colW * 0.54);
  const yPx = (v: number) => pt + ph - (v / niceMax) * ph;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto"
      role="img"
      aria-label="Uploaded dataset sentiment count bar chart"
    >
      {ticks.map((t, idx) => {
        const y = yPx(t);
        return (
          <g key={`${idx}-${t}`}>
            <line x1={pl} y1={y} x2={w - pr} y2={y} stroke="#e2e8f0" strokeWidth={1} />
            <text
              x={pl - 8}
              y={y + 3}
              textAnchor="end"
              className="fill-slate-500 text-[9px] font-mono"
            >
              {t.toLocaleString()}
            </text>
          </g>
        );
      })}

      {items.map((item, idx) => {
        const cx = pl + colW * (idx + 0.5);
        const topY = yPx(item.count);
        const baseY = yPx(0);
        const isHovered = hovered === item.label;
        return (
          <g
            key={item.label}
            onMouseEnter={() => setHovered(item.label)}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x={cx - barW / 2}
              y={topY}
              width={barW}
              height={Math.max(2, baseY - topY)}
              rx={4}
              fill={SENTIMENT_HEX[item.label]}
              opacity={hovered && !isHovered ? 0.65 : 1}
            />
            <text
              x={cx}
              y={topY - 14}
              textAnchor="middle"
              className="fill-slate-900 text-[10px] font-mono font-semibold"
            >
              {item.count.toLocaleString()}
            </text>
            <text
              x={cx}
              y={topY - 3}
              textAnchor="middle"
              className="fill-slate-500 text-[9px] font-mono"
            >
              ({item.pct.toFixed(1)}%)
            </text>
            <text
              x={cx}
              y={h - pb + 18}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-medium capitalize"
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SentimentComparisonChart({ items }: { items: SentimentCountItem[] }) {
  const total = items.reduce((acc, i) => acc + i.count, 0) || 1;
  return (
    <div className="space-y-4">
      <div
        className="flex h-6 w-full overflow-hidden rounded-md bg-slate-100"
        role="img"
        aria-label="Positive vs Negative vs Neutral percentage comparison bar"
      >
        {items.map((item) => {
          const width = (item.count / total) * 100;
          if (width <= 0) return null;
          return (
            <div
              key={item.label}
              title={`${item.label}: ${item.count.toLocaleString()} (${item.pct.toFixed(1)}%)`}
              className="h-full transition-all duration-300"
              style={{
                width: `${width}%`,
                backgroundColor: SENTIMENT_HEX[item.label],
              }}
            />
          );
        })}
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-medium capitalize text-slate-800">
                <span
                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: SENTIMENT_HEX[item.label] }}
                />
                {item.label}
              </span>
              <span className="font-mono tabular-nums text-slate-700">
                {item.count.toLocaleString()} ({item.pct.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(item.count > 0 ? 2 : 0, item.pct)}%`,
                  backgroundColor: SENTIMENT_HEX[item.label],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface WordFreqChartItem {
  word: string;
  count: number;
  dominantClass: SentimentLabel;
}

export function WordFrequencyChart({ words }: { words: WordFreqChartItem[] }) {
  if (words.length === 0) {
    return (
      <p className="text-xs text-slate-500 py-6 text-center">
        No frequent terms extracted from the analyzed records.
      </p>
    );
  }
  const maxCount = Math.max(...words.map((w) => w.count), 1);

  return (
    <div className="space-y-2">
      {words.slice(0, 15).map((item) => {
        const widthPct = Math.max(6, (item.count / maxCount) * 100);
        return (
          <div key={item.word} className="grid grid-cols-12 items-center gap-3 text-xs">
            <div className="col-span-4 sm:col-span-3 font-mono font-medium text-slate-800 truncate">
              {item.word}
            </div>
            <div className="col-span-6 sm:col-span-7 h-5 rounded bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-r transition-all duration-200"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: SENTIMENT_HEX[item.dominantClass],
                }}
              />
            </div>
            <div className="col-span-2 text-right font-mono tabular-nums text-slate-700 font-medium">
              {item.count.toLocaleString()}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface TrendPointItem {
  date: string;
  negative: number;
  neutral: number;
  positive: number;
  total: number;
}

export function SentimentTrendChart({ points }: { points: TrendPointItem[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (points.length === 0) return null;

  const w = 720;
  const h = 250;
  const pl = 52;
  const pr = 48;
  const pt = 22;
  const pb = 42;
  const pw = w - pl - pr;
  const ph = h - pt - pb;

  const maxY = Math.max(
    4,
    ...points.flatMap((p) => [p.negative, p.neutral, p.positive]),
  );
  const niceMax = Math.ceil(maxY * 1.15);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));

  const xPx = (idx: number) =>
    points.length === 1 ? pl + pw / 2 : pl + (idx / (points.length - 1)) * pw;
  const yPx = (v: number) => pt + ph - (v / niceMax) * ph;

  const makeLine = (cls: SentimentLabel) =>
    points.map((p, i) => `${xPx(i)},${yPx(p[cls])}`).join(' ');

  const labelIndices =
    points.length <= 7
      ? points.map((_, i) => i)
      : [0, Math.floor((points.length - 1) / 3), Math.floor(((points.length - 1) * 2) / 3), points.length - 1];

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          {(['positive', 'negative', 'neutral'] as SentimentLabel[]).map((cls) => (
            <span key={cls} className="inline-flex items-center gap-1.5 capitalize font-medium">
              <span
                className="h-2.5 w-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: SENTIMENT_HEX[cls] }}
              />
              {cls}
            </span>
          ))}
        </div>

        <div className="font-mono tabular-nums text-slate-700 min-h-[18px]">
          {activePoint ? (
            <span>
              {activePoint.date}: +{activePoint.positive} / −{activePoint.negative} / ={activePoint.neutral} ({activePoint.total} total)
            </span>
          ) : (
            <span className="text-slate-400">Hover a date point to inspect counts</span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full min-w-[520px] h-auto"
          role="img"
          aria-label="Sentiment trend over time chart"
        >
          {ticks.map((t, i) => {
            const y = yPx(t);
            return (
              <g key={`${i}-${t}`}>
                <line x1={pl} y1={y} x2={w - pr} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                <text
                  x={pl - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 text-[9px] font-mono"
                >
                  {t}
                </text>
              </g>
            );
          })}

          {points.length > 1 && (
            <>
              <polyline fill="none" stroke={SENTIMENT_HEX.negative} strokeWidth={2.2} points={makeLine('negative')} />
              <polyline fill="none" stroke={SENTIMENT_HEX.neutral} strokeWidth={2.2} points={makeLine('neutral')} />
              <polyline fill="none" stroke={SENTIMENT_HEX.positive} strokeWidth={2.2} points={makeLine('positive')} />
            </>
          )}

          {points.map((p, i) => {
            const cx = xPx(i);
            const isHovered = hoveredIdx === i;
            return (
              <g
                key={p.date}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {isHovered && (
                  <line x1={cx} y1={pt} x2={cx} y2={h - pb} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth={1} />
                )}
                <circle cx={cx} cy={yPx(p.negative)} r={isHovered ? 5 : 3.5} fill={SENTIMENT_HEX.negative} />
                <circle cx={cx} cy={yPx(p.neutral)} r={isHovered ? 5 : 3.5} fill={SENTIMENT_HEX.neutral} />
                <circle cx={cx} cy={yPx(p.positive)} r={isHovered ? 5 : 3.5} fill={SENTIMENT_HEX.positive} />
                {labelIndices.includes(i) && (
                  <text
                    x={cx}
                    y={h - pb + 18}
                    textAnchor="middle"
                    className="fill-slate-600 text-[10px] font-mono"
                  >
                    {p.date}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}


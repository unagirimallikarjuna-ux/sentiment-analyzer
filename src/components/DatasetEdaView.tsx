import { Search } from 'lucide-react';
import { useState } from 'react';
import {
  DATASET_SUMMARY,
  SAMPLE_DATASET_TWEETS,
  TOP_WORDS_BY_CLASS,
} from '../data/benchmarkData';
import type { SentimentLabel } from '../nlp/classifier';
import { ClassDistributionColumnChart } from './Charts';
import { SentimentLabelTag } from './SentimentBadge';

const CLASS_BAR_COLORS: Record<SentimentLabel, string> = {
  negative: 'bg-blue-600',
  neutral: 'bg-orange-500',
  positive: 'bg-emerald-600',
};

const AIRLINE_BAR_COLORS: Record<string, { bar: string; dot: string }> = {
  United: { bar: 'bg-blue-700', dot: 'bg-blue-700' },
  'US Airways': { bar: 'bg-indigo-600', dot: 'bg-indigo-600' },
  American: { bar: 'bg-cyan-600', dot: 'bg-cyan-600' },
  Southwest: { bar: 'bg-orange-500', dot: 'bg-orange-500' },
  Delta: { bar: 'bg-emerald-600', dot: 'bg-emerald-600' },
  'Virgin America': { bar: 'bg-rose-600', dot: 'bg-rose-600' },
};

export function DatasetEdaView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<'all' | SentimentLabel>('all');

  const filteredTweets = SAMPLE_DATASET_TWEETS.filter((t) => {
    const matchesClass = classFilter === 'all' || t.label === classFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.rawText.toLowerCase().includes(q) ||
      t.cleanText.toLowerCase().includes(q) ||
      t.airline.toLowerCase().includes(q);
    return matchesClass && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Corpus KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Raw Corpus Rows</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {DATASET_SUMMARY.rawRows.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">15 columns · Feb 2015</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Clean Unique Tweets</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {DATASET_SUMMARY.finalRows.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            155 dup IDs · 213 dup texts · 20 empty
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">TF-IDF Vocabulary</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {DATASET_SUMMARY.tfidfVocabSize.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Unigrams &amp; bigrams (min_df = 2)
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Mean Words (Raw)</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {DATASET_SUMMARY.wordsMean}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {DATASET_SUMMARY.cleanWordsMean} clean tokens · 19.69 neg
          </div>
        </div>
      </div>

      {/* Class Distribution & Airline Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-labelledby="class-dist-heading"
          className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div>
            <h2 id="class-dist-heading" className="text-base font-semibold text-slate-900">
              Sentiment Class Distribution (n = 14,407 · Fig 3)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Strong class imbalance (63.0% negative) makes macro F1 essential alongside accuracy.
            </p>

            <div className="mt-4">
              <ClassDistributionColumnChart items={DATASET_SUMMARY.classDistributionFinal} />
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-medium text-slate-700">Train Split (80% · 11,525)</div>
              <div className="mt-1 font-mono tabular-nums text-slate-500">
                <span className="text-blue-700">Neg 7,260</span> ·{' '}
                <span className="text-orange-600">Neu 2,436</span> ·{' '}
                <span className="text-emerald-700">Pos 1,829</span>
              </div>
            </div>
            <div>
              <div className="font-medium text-slate-700">Test Split (20% · 2,882)</div>
              <div className="mt-1 font-mono tabular-nums text-slate-500">
                <span className="text-blue-700">Neg 1,815</span> ·{' '}
                <span className="text-orange-600">Neu 609</span> ·{' '}
                <span className="text-emerald-700">Pos 458</span>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="airline-dist-heading"
          className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div>
            <h2 id="airline-dist-heading" className="text-base font-semibold text-slate-900">
              Tweets by US Airline (Raw Corpus)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribution across the six airlines in Figure Eight&apos;s February 2015 dataset.
            </p>

            <div className="mt-5 space-y-4">
              {DATASET_SUMMARY.airlines.map((airline) => {
                const palette = AIRLINE_BAR_COLORS[airline.name] ?? {
                  bar: 'bg-slate-700',
                  dot: 'bg-slate-700',
                };
                return (
                  <div key={airline.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                        <span className={`h-2 w-2 rounded-xs ${palette.dot}`} />
                        {airline.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {airline.count.toLocaleString()} ({airline.pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${palette.bar}`}
                        style={{ width: `${(airline.count / 3822) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-500">
            United accounts for the highest share (26.1%) of raw tweets across the 6 carriers.
          </div>
        </section>
      </div>

      {/* Top 12 Frequent Words per Class (Fig 4) */}
      <section
        aria-labelledby="top-words-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <h2 id="top-words-heading" className="text-base font-semibold text-slate-900">
          Top 12 Frequent Words per Class After Preprocessing (Fig 4)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Retaining negations reveals &ldquo;not&rdquo; (3,169 occurrences) as the second most frequent term in negative tweets.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['negative', 'neutral', 'positive'] as SentimentLabel[]).map((cls) => {
            const words = TOP_WORDS_BY_CLASS[cls];
            const maxCount = words[0].count;
            return (
              <div key={cls} className="space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-sm font-semibold capitalize text-slate-900">
                    {cls} Tweets
                  </span>
                  <SentimentLabelTag label={cls} />
                </div>

                <div className="space-y-2">
                  {words.map((item) => (
                    <div key={item.word} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-4 font-mono text-slate-800 truncate">
                        {item.word}
                      </span>
                      <div className="col-span-6 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${CLASS_BAR_COLORS[cls]}`}
                          style={{ width: `${(item.count / maxCount) * 100}%` }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-mono tabular-nums text-slate-600">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Appendix B Sample Dataset Explorer */}
      <section
        aria-labelledby="sample-tweets-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 id="sample-tweets-heading" className="text-base font-semibold text-slate-900">
              Dataset Before &amp; After Preprocessing (Table 14)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Eight representative tweets drawn with random_state = 42 comparing lemmatized and Porter-stemmed outputs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search sample tweets"
                placeholder="Search tweets or airline..."
                className="rounded-md border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label="Filter sample tweets by label"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(['all', 'negative', 'neutral', 'positive'] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    classFilter === cls
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredTweets.length === 0 ? (
          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No sample tweets matched your filter.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-3">Airline</th>
                  <th className="py-2.5 px-3">Raw Tweet</th>
                  <th className="py-2.5 px-3">Lemmatized Text</th>
                  <th className="py-2.5 px-3">Porter Stemmed</th>
                  <th className="py-2.5 pl-3">Label</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTweets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {t.airline}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 max-w-xs">
                      {t.rawText}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-blue-800 max-w-xs">
                      {t.cleanText}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-500 max-w-xs">
                      {t.stemmedText}
                    </td>
                    <td className="py-3 pl-3">
                      <SentimentLabelTag label={t.label} />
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

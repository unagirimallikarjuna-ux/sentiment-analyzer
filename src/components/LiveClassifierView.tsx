import { AlertCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { SAMPLE_NEW_SENTENCES } from '../data/benchmarkData';
import {
  AVAILABLE_MODELS,
  classifyText,
  type ClassificationResult,
  type ModelId,
  type SentimentLabel,
  type TokenVisualRole,
} from '../nlp/classifier';
import { FeatureAttributionChart, SentimentDonutChart } from './Charts';
import { SentimentLabelTag } from './SentimentBadge';

const DEFAULT_TEXT = 'Not happy at all, the flight was delayed for five hours.';

const SCORE_BAR_COLORS: Record<SentimentLabel, string> = {
  negative: 'bg-blue-600',
  neutral: 'bg-orange-500',
  positive: 'bg-emerald-600',
};

const TOKEN_ROLE_STYLES: Record<TokenVisualRole, { chip: string; label: string }> = {
  negation: {
    chip: 'bg-red-50 text-red-800 border-red-300 font-semibold',
    label: 'Negation preserved',
  },
  negative: {
    chip: 'bg-blue-50 text-blue-800 border-blue-200 font-medium',
    label: 'Negative signal',
  },
  neutral: {
    chip: 'bg-orange-50 text-orange-800 border-orange-200 font-medium',
    label: 'Neutral signal',
  },
  positive: {
    chip: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-medium',
    label: 'Positive signal',
  },
  domain: {
    chip: 'bg-slate-100 text-slate-800 border-slate-200',
    label: 'Kept token',
  },
  stopword: {
    chip: 'bg-slate-50 text-slate-400 border-slate-200 line-through',
    label: 'Stopword stripped',
  },
};

export function LiveClassifierView() {
  const [inputText, setInputText] = useState<string>(DEFAULT_TEXT);
  const [selectedModel, setSelectedModel] = useState<ModelId>('linear_svm_tuned');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult>(() =>
    classifyText(DEFAULT_TEXT, 'linear_svm_tuned'),
  );

  const handleAnalyze = (textOverride?: string, modelOverride?: ModelId) => {
    const targetText = textOverride !== undefined ? textOverride : inputText;
    const targetModel = modelOverride ?? selectedModel;

    if (!targetText.trim()) {
      setValidationError('Enter a tweet, review, or support message to run sentiment classification.');
      return;
    }
    setValidationError(null);
    setResult(classifyText(targetText, targetModel));
  };

  const handleSelectModel = (modelId: ModelId) => {
    setSelectedModel(modelId);
    if (inputText.trim()) {
      setValidationError(null);
      setResult(classifyText(inputText, modelId));
    }
  };

  const handlePresetClick = (sentence: string) => {
    setInputText(sentence);
    handleAnalyze(sentence, selectedModel);
  };

  const handleClear = () => {
    setInputText('');
    setValidationError(null);
  };

  const activeModelMeta =
    AVAILABLE_MODELS.find((m) => m.id === selectedModel) ?? AVAILABLE_MODELS[0];

  return (
    <div className="space-y-6">
      {/* Input & Model Selection Card */}
      <section
        aria-labelledby="classifier-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 id="classifier-heading" className="text-lg font-semibold text-slate-900">
                Real-Time Sentiment Classification
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Runs the NLTK negation-aware preprocessing pipeline and (1,2)-gram classification in real time.
              </p>
            </div>

            {/* Model Selector Segmented Control */}
            <div
              role="group"
              aria-label="Classifier model selection"
              className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-lg bg-slate-100 p-1 self-start xl:self-auto"
            >
              {AVAILABLE_MODELS.map((m) => {
                const active = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectModel(m.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>{activeModelMeta.features}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Test Accuracy {(activeModelMeta.testAccuracy * 100).toFixed(2)}%
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Macro F1 {activeModelMeta.macroF1.toFixed(4)}
            </span>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAnalyze();
          }}
          className="mt-4 space-y-3"
        >
          <div>
            <label htmlFor="tweet-input" className="block text-sm font-medium text-slate-800">
              Tweet or customer message
            </label>
            <textarea
              id="tweet-input"
              rows={3}
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Example: @United flight delayed 3 hours and nobody at the gate can help..."
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {validationError && (
              <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{validationError}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <span>Analyze Sentiment</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {inputText.length} chars · {inputText.trim() ? inputText.trim().split(/\s+/).length : 0} words
            </div>
          </div>
        </form>

        {/* Notebook Table 13 Preset Sentences */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="text-xs font-medium text-slate-600 mb-2.5">
            Notebook Evaluation Sentences (Table 13)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {SAMPLE_NEW_SENTENCES.map((item) => {
              const isSelected = inputText.trim() === item.sentence;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePresetClick(item.sentence)}
                  title={item.note}
                  className={`rounded-md border px-3 py-2 text-xs transition-colors text-left truncate focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-medium'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.id}. {item.sentence}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Prediction & Score Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Prediction Result Panel */}
        <section
          aria-labelledby="prediction-output-heading"
          className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-4">
              <h3 id="prediction-output-heading" className="text-base font-semibold text-slate-900">
                Classification Output
              </h3>
              <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                {result.modelName}
              </span>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <div className="text-xs text-slate-500 mb-1.5">Predicted Class</div>
                <SentimentLabelTag
                  label={result.isEmptyAfterCleaning ? 'empty' : result.predictedLabel}
                  size="md"
                />
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500 mb-1">Confidence</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {result.isEmptyAfterCleaning
                    ? '0.0%'
                    : `${(result.confidence * 100).toFixed(1)}%`}
                </div>
              </div>
            </div>

            {result.isEmptyAfterCleaning ? (
              <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed">
                No valid tokens remained after removing URLs, @mentions, numbers, punctuation, and stop words (mirroring the 20 empty rows removed in Section 4.8).
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <SentimentDonutChart
                  size={132}
                  centerValue={`${(result.confidence * 100).toFixed(0)}%`}
                  centerLabel={result.predictedLabel}
                  segments={[
                    { label: 'negative', value: result.scores.negative },
                    { label: 'neutral', value: result.scores.neutral },
                    { label: 'positive', value: result.scores.positive },
                  ]}
                />

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  {(['negative', 'neutral', 'positive'] as SentimentLabel[]).map((cls) => {
                    const prob = result.scores[cls];
                    const pct = (prob * 100).toFixed(1);
                    const isPredicted = result.predictedLabel === cls;
                    return (
                      <div key={cls} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={`capitalize ${
                              isPredicted ? 'font-semibold text-slate-900' : 'text-slate-600'
                            }`}
                          >
                            {cls}
                          </span>
                          <span className="font-mono tabular-nums font-medium text-slate-800">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-200 ${SCORE_BAR_COLORS[cls]}`}
                            style={{ width: `${Math.max(2, prob * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {result.contextCaveat && (
            <div className="mt-5 rounded-md border border-orange-200 bg-orange-50 p-3.5 text-xs text-orange-900 leading-relaxed">
              {result.contextCaveat}
            </div>
          )}
        </section>

        {/* NLTK Preprocessing Trace Panel */}
        <section
          aria-labelledby="preprocessing-trace-heading"
          className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 id="preprocessing-trace-heading" className="text-base font-semibold text-slate-900">
              NLTK Preprocessing Pipeline Trace
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {result.trace.lemmatizedTokens.length} clean tokens
            </span>
          </div>

          {/* Color-coded Token Visual Stream */}
          {result.tokenAnnotations.length > 0 && (
            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-medium text-slate-700">
                  Token-Level NLP Annotation
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-red-600" />
                    Negation
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-blue-600" />
                    Neg
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-orange-500" />
                    Neu
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-emerald-600" />
                    Pos
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-slate-300" />
                    Stopword
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.tokenAnnotations.map((tok, i) => (
                  <span
                    key={`${i}-${tok.token}`}
                    title={
                      tok.lemma && tok.lemma !== tok.token
                        ? `${TOKEN_ROLE_STYLES[tok.role].label} → lemma: ${tok.lemma}`
                        : TOKEN_ROLE_STYLES[tok.role].label
                    }
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs ${
                      TOKEN_ROLE_STYLES[tok.role].chip
                    }`}
                  >
                    <span>{tok.token}</span>
                    {tok.lemma && tok.lemma !== tok.token && (
                      <span className="text-[10px] opacity-75">→{tok.lemma}</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          <dl className="mt-4 divide-y divide-slate-200 text-sm">
            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <dt className="sm:col-span-4 text-xs font-medium text-slate-500">
                1. Normalised &amp; Expanded
              </dt>
              <dd className="sm:col-span-8 font-mono text-xs text-slate-800 break-words">
                {result.trace.normalised || '—'}
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <dt className="sm:col-span-4 text-xs font-medium text-slate-500">
                2. Retained Negations
              </dt>
              <dd className="sm:col-span-8 font-mono text-xs text-slate-800">
                {result.trace.retainedNegations.length > 0
                  ? result.trace.retainedNegations.join(', ')
                  : 'None in input'}
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <dt className="sm:col-span-4 text-xs font-medium text-slate-500">
                3. Stop Words Stripped
              </dt>
              <dd className="sm:col-span-8 font-mono text-xs text-slate-500 break-words">
                {result.trace.removedStopWords.length > 0
                  ? result.trace.removedStopWords.join(', ')
                  : 'None'}
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <dt className="sm:col-span-4 text-xs font-medium text-slate-700">
                4. Lemmatized (Model Input)
              </dt>
              <dd className="sm:col-span-8 font-mono text-xs font-semibold text-blue-700 break-words">
                {result.trace.cleanText || '(empty)'}
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <dt className="sm:col-span-4 text-xs font-medium text-slate-500">
                5. Porter Stemmed (Comparison)
              </dt>
              <dd className="sm:col-span-8 font-mono text-xs text-slate-600 break-words">
                {result.trace.stemmedText || '(empty)'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Extracted (1,2)-gram Feature Attribution Table */}
      <section
        aria-labelledby="feature-attribution-heading"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 id="feature-attribution-heading" className="text-base font-semibold text-slate-900">
              Unigram &amp; Bigram Feature Attribution
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Top (1,2)-gram features extracted from the lemmatized text and their directional class weights.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {result.ngramsMatched.length} total n-grams
          </span>
        </div>

        {result.attributions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No weighted n-grams extracted for this input.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-md border border-slate-200 bg-slate-50/50 p-4">
              <div className="text-xs font-semibold text-slate-800 mb-3">
                Feature Impact Magnitude (by Dominant Class Color)
              </div>
              <FeatureAttributionChart attributions={result.attributions} />
            </div>

            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-4">Feature (n-gram)</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Dominant Signal</th>
                    <th className="py-2.5 px-4 text-right">Negative</th>
                    <th className="py-2.5 px-4 text-right">Neutral</th>
                  <th className="py-2.5 pl-4 text-right">Positive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.attributions.map((attr) => (
                  <tr key={attr.ngram} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium text-slate-900">
                      {attr.ngram}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">
                      {attr.ngram.includes(' ') ? 'Bigram' : 'Unigram'}
                    </td>
                    <td className="py-2.5 px-4">
                      <SentimentLabelTag label={attr.dominantClass} />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                      {attr.weightNegative >= 0 ? `+${attr.weightNegative.toFixed(3)}` : attr.weightNegative.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                      {attr.weightNeutral >= 0 ? `+${attr.weightNeutral.toFixed(3)}` : attr.weightNeutral.toFixed(3)}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono text-xs tabular-nums text-slate-700">
                      {attr.weightPositive >= 0 ? `+${attr.weightPositive.toFixed(3)}` : attr.weightPositive.toFixed(3)}
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

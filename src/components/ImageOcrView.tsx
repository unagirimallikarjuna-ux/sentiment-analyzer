import { AlertCircle, FileImage, Loader2, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { type DragEvent, useRef, useState } from 'react';
import { AVAILABLE_MODELS, type ModelId, type SentimentLabel } from '../nlp/classifier';
import { analyzeImageViaApi, formatBytes, type ImageOcrResponse } from '../services/api';
import { FeatureAttributionChart, SentimentDonutChart } from './Charts';
import { SentimentLabelTag } from './SentimentBadge';

const SAMPLE_IMAGE_TEXTS: Array<{ id: string; label: string; text: string }> = [
  {
    id: 'positive',
    label: 'Generate Positive Sample PNG',
    text: 'Thank you so much for the friendly crew and smooth flight today!',
  },
  {
    id: 'negative',
    label: 'Generate Negative Sample PNG',
    text: 'My flight was delayed four hours and my bag is lost at the gate.',
  },
  {
    id: 'neutral',
    label: 'Generate Neutral Sample PNG',
    text: 'What time does the first flight to Boston leave tomorrow?',
  },
];

async function createSampleTextImageFile(text: string, filename: string): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 860;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas for sample image creation.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px Arial, Helvetica, sans-serif';

  // Wrap lines cleanly for high OCR legibility
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > canvas.width - 96) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);

  const startY = 86;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 48, startY + idx * 44);
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) {
    throw new Error('Failed to encode sample PNG.');
  }
  return new File([blob], filename, { type: 'image/png' });
}

export function ImageOcrView() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedModel, setSelectedModel] = useState<ModelId>('linear_svm_tuned');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ w: number; h: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageOcrResponse | null>(null);

  const runImageOcr = async (file: File, modelId: ModelId) => {
    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);
    try {
      const response = await analyzeImageViaApi(file, modelId);
      setAnalysis(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR text extraction failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChosen = (file: File | undefined) => {
    if (!file) return;
    const validExt = /\.(png|jpe?g)$/i.test(file.name);
    const validMime = ['image/png', 'image/jpeg', 'image/jpg'].includes(file.type.toLowerCase());
    if (!validExt && !validMime) {
      setError('Unsupported file type. Please upload a PNG, JPG, or JPEG image.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setImageDimensions(null);
    void runImageOcr(file, selectedModel);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileChosen(e.dataTransfer.files?.[0]);
  };

  const handleSampleClick = async (id: string, text: string) => {
    try {
      setError(null);
      const file = await createSampleTextImageFile(text, `sample_${id}_tweet.png`);
      handleFileChosen(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create sample image.');
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setImageDimensions(null);
    setError(null);
    setAnalysis(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleModelChange = (modelId: ModelId) => {
    setSelectedModel(modelId);
    if (selectedFile) {
      void runImageOcr(selectedFile, modelId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload & OCR Controls */}
      <section aria-labelledby="ocr-upload-heading" className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 id="ocr-upload-heading" className="text-lg font-semibold text-slate-900">
              Image Upload &amp; OCR Sentiment Analysis
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Extracts text from PNG, JPG, or JPEG images using Tesseract OCR, then classifies only the
              extracted text with the pre-trained NLP pipeline.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="ocr-model-select" className="text-xs font-medium text-slate-700 whitespace-nowrap">
              Classifier:
            </label>
            <select
              id="ocr-model-select"
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value as ModelId)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Drag & Drop Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-5 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            id="image-ocr-file-input"
            type="file"
            accept=".png,.jpg,.jpeg"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              handleFileChosen(file);
            }}
            className="sr-only"
          />

          <div className="mx-auto flex max-w-md flex-col items-center space-y-3">
            <label
              htmlFor="image-ocr-file-input"
              className="flex flex-col items-center space-y-3 cursor-pointer"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-700">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Drag and drop a PNG, JPG, or JPEG image here, or click to browse
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Screenshots of tweets, customer reviews, or support tickets (up to 50 MB)
                </p>
              </div>
            </label>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label
                htmlFor="image-ocr-file-input"
                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileImage className="h-4 w-4" />
                <span>Browse &amp; Select Image</span>
              </label>
              {selectedFile && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sample PNG Generators for Immediate OCR Testing */}
        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 mr-1">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Quick OCR Test Images:
          </span>
          {SAMPLE_IMAGE_TEXTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isAnalyzing}
              onClick={() => void handleSampleClick(sample.id, sample.text)}
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">OCR / Analysis Notice</div>
              <div className="mt-0.5">{error}</div>
            </div>
          </div>
        )}
      </section>

      {/* Preview + OCR Extraction & Classification Output */}
      {(previewUrl || isAnalyzing || analysis) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Uploaded Image Preview */}
          <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">Uploaded Image Preview</h3>
              {selectedFile && (
                <span className="font-mono text-xs text-slate-500">
                  {formatBytes(selectedFile.size)}
                </span>
              )}
            </div>

            {previewUrl && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-2 flex items-center justify-center overflow-hidden">
                <img
                  src={previewUrl}
                  alt={selectedFile?.name ? `Preview of ${selectedFile.name}` : 'Uploaded preview'}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setImageDimensions({ w: img.naturalWidth, h: img.naturalHeight });
                  }}
                  className="max-h-72 w-auto object-contain rounded"
                />
              </div>
            )}

            {selectedFile && (
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-slate-500">Filename</dt>
                  <dd className="font-mono text-slate-800 truncate">{selectedFile.name}</dd>
                </div>
                {imageDimensions && (
                  <div className="py-2 flex justify-between gap-2">
                    <dt className="text-slate-500">Dimensions</dt>
                    <dd className="font-mono tabular-nums text-slate-800">
                      {imageDimensions.w} × {imageDimensions.h} px
                    </dd>
                  </div>
                )}
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-slate-500">Analysis Basis</dt>
                  <dd className="font-medium text-slate-800">OCR-extracted text only</dd>
                </div>
              </dl>
            )}
          </section>

          {/* OCR Extracted Text & Predicted Sentiment */}
          <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5 space-y-5">
            {isAnalyzing ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                <div className="text-sm font-medium text-slate-800">
                  Running Tesseract OCR &amp; NLP Sentiment Classification...
                </div>
                <p className="text-xs text-slate-500 max-w-sm">
                  Extracting legible text from the image before passing tokens through NLTK
                  negation-aware preprocessing and {AVAILABLE_MODELS.find((m) => m.id === selectedModel)?.name}.
                </p>
              </div>
            ) : analysis ? (
              <>
                {/* Extracted Text */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      Extracted Text (Tesseract OCR)
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      OCR confidence {(analysis.ocrConfidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 text-sm font-mono text-slate-900 whitespace-pre-wrap break-words">
                    {analysis.extractedText}
                  </div>
                </div>

                {/* Predicted Sentiment Summary */}
                <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  <div className="sm:col-span-5 space-y-3">
                    <div>
                      <div className="text-xs text-slate-500 mb-1.5">Predicted Sentiment</div>
                      <SentimentLabelTag
                        label={
                          analysis.result.isEmptyAfterCleaning
                            ? 'empty'
                            : analysis.result.predictedLabel
                        }
                        size="md"
                      />
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Model Confidence</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                        {(analysis.result.confidence * 100).toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-500">{analysis.result.modelName}</div>
                    </div>
                  </div>

                  <div className="sm:col-span-7">
                    <SentimentDonutChart
                      size={124}
                      centerValue={`${(analysis.result.confidence * 100).toFixed(0)}%`}
                      centerLabel={analysis.result.predictedLabel}
                      segments={(['negative', 'neutral', 'positive'] as SentimentLabel[]).map(
                        (cls) => ({
                          label: cls,
                          value: analysis.result.scores[cls],
                        }),
                      )}
                    />
                  </div>
                </div>

                {/* Cleaned Text & Top Feature Attributions */}
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Preprocessed Tokens (NLTK Lemmatized)
                    </div>
                    <div className="mt-1 font-mono text-xs text-blue-700 break-words">
                      {analysis.result.cleanText || '(empty after stopword & noise removal)'}
                    </div>
                  </div>

                  {analysis.result.attributions.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-semibold text-slate-800 mb-2">
                        Top (1,2)-gram Drivers from Extracted Text
                      </div>
                      <FeatureAttributionChart attributions={analysis.result.attributions.slice(0, 6)} />
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500 py-8 text-center">
                Select a classifier or upload another image to view OCR extraction and sentiment output.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

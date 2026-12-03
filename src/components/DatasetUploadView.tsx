import { AlertCircle, ArrowRight, FileSpreadsheet, Loader2, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { type DragEvent, useRef, useState } from 'react';
import { AVAILABLE_MODELS, type ModelId } from '../nlp/classifier';
import type { DatasetAnalysisSummary } from '../nlp/datasetAnalytics';
import {
  analyzeDatasetViaApi,
  formatBytes,
  previewDatasetViaApi,
  type DatasetPreviewResponse,
} from '../services/api';

interface DatasetUploadViewProps {
  onAnalysisComplete: (summary: DatasetAnalysisSummary) => void;
}

function buildSampleAirlineDatasetCsv(): File {
  const sampleRows: Array<[string, string, string, string, string]> = [
    ['570301', 'United', 'negative', '2015-02-20 09:15:00', '@united Flight delayed four hours with zero updates at the gate!'],
    ['570302', 'JetBlue', 'positive', '2015-02-20 11:30:00', '@JetBlue Thank you for the smooth flight and friendly crew!'],
    ['570303', 'Southwest', 'neutral', '2015-02-20 14:10:00', '@SouthwestAir What time does the first flight to Boston leave tomorrow?'],
    ['570304', 'US Airways', 'negative', '2015-02-21 08:45:00', '@USAirways My bag is lost and nobody at the counter will help me.'],
    ['570305', 'Delta', 'positive', '2015-02-21 12:05:00', 'Great service on Delta today, definitely flying with you again!'],
    ['570306', 'American', 'negative', '2015-02-21 16:20:00', 'Worst customer service ever, still waiting on hold for 90 minutes.'],
    ['570307', 'Southwest', 'neutral', '2015-02-21 19:00:00', '@SouthwestAir Please let me know the baggage allowance for carry-on bags.'],
    ['570308', 'Virgin America', 'positive', '2015-02-22 10:12:00', '@VirginAmerica Awesome gate agents and super smooth boarding experience!'],
    ['570309', 'United', 'negative', '2015-02-22 13:50:00', 'Not happy at all, flight cancelled again with no rebooking options.'],
    ['570310', 'Delta', 'neutral', '2015-02-22 17:40:00', 'Could someone DM me the terminal number for arrival in Chicago?'],
    ['570311', 'American', 'positive', '2015-02-23 09:05:00', 'Kudos to the pilot and flight attendants for getting us home early!'],
    ['570312', 'US Airways', 'negative', '2015-02-23 11:22:00', 'Broken seat and dirty cabin on flight 412, completely unacceptable.'],
    ['570313', 'United', 'neutral', '2015-02-23 15:18:00', 'How do I add my frequent flyer number to my existing confirmation?'],
    ['570314', 'JetBlue', 'positive', '2015-02-23 18:30:00', '@JetBlue Love flying with you guys, always on time and helpful staff!'],
    ['570315', 'Southwest', 'negative', '2015-02-24 07:45:00', 'Website keeps crashing with an error when I try to check in.'],
    ['570316', 'United', 'negative', '2015-02-24 10:00:00', 'Stuck on the tarmac for three hours and missed my connecting flight.'],
    ['570317', 'Delta', 'positive', '2015-02-24 13:15:00', 'Thank you for the complimentary upgrade and wonderful hospitality!'],
    ['570318', 'American', 'neutral', '2015-02-24 16:40:00', 'Is there a direct flight from Atlanta to Seattle next Friday morning?'],
    ['570319', 'Southwest', 'positive', '2015-02-25 09:20:00', 'Thanks for rebooking us so quickly and saving our family vacation!'],
    ['570320', 'US Airways', 'negative', '2015-02-25 12:10:00', 'Rude agent refused to help with our boarding pass at Terminal B.'],
    ['570321', 'United', 'negative', '2015-02-25 15:55:00', '   '], // Intentional blank row to demonstrate missing/empty validation
    ['570322', 'Virgin America', 'positive', '2015-02-25 18:05:00', 'Best airline experience all year, clean seats and polite crew!'],
    ['570323', 'Delta', 'neutral', '2015-02-26 08:30:00', 'Checking if standby is available for tomorrow afternoon departure.'],
    ['570324', 'American', 'negative', '2015-02-26 11:45:00', 'Lost luggage in Denver and nobody answers the baggage claim phone.'],
    ['570325', 'JetBlue', 'positive', '2015-02-26 14:25:00', 'You operate a world class company and for that I thank you!'],
  ];

  // Duplicate with unique IDs to create a crisp 50-row sample CSV with dates & labels
  const allRows: string[] = ['tweet_id,airline,airline_sentiment,tweet_created,text'];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;

  for (let pass = 0; pass < 2; pass++) {
    for (const [id, airline, label, dt, txt] of sampleRows) {
      const fullId = `${pass + 1}${id}`;
      allRows.push([fullId, esc(airline), esc(label), esc(dt), esc(txt)].join(','));
    }
  }

  return new File([allRows.join('\n')], 'airline_tweets_sample_50.csv', {
    type: 'text/csv',
  });
}

export function DatasetUploadView({ onAnalysisComplete }: DatasetUploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<DatasetPreviewResponse | null>(null);
  const [textColumn, setTextColumn] = useState<string>('');
  const [labelColumn, setLabelColumn] = useState<string>('');
  const [dateColumn, setDateColumn] = useState<string>('');
  const [modelId, setModelId] = useState<ModelId>('linear_svm_tuned');
  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFileForPreview = async (file: File) => {
    const validExt = /\.(csv|xlsx|xls|tsv|xlsm|ods)$/i.test(file.name);
    if (!validExt) {
      setError('Unsupported dataset format. Please upload a .csv, .xlsx, .xls, or .tsv file.');
      return;
    }

    setError(null);
    setSelectedFile(file);
    setIsPreviewLoading(true);
    setPreview(null);

    try {
      const data = await previewDatasetViaApi(file);
      setPreview(data);
      setTextColumn(data.detected.textColumn ?? data.headers[0] ?? '');
      setLabelColumn(data.detected.labelColumn ?? '');
      setDateColumn(data.detected.dateColumn ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse uploaded dataset.');
      setSelectedFile(null);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void loadFileForPreview(file);
  };

  const handleAnalyzeDataset = async () => {
    if (!preview) {
      setError('Please upload a CSV or Excel dataset first.');
      return;
    }
    if (!textColumn) {
      setError('Please select the text column to analyze.');
      return;
    }

    setError(null);
    setIsAnalyzing(true);
    try {
      const summary = await analyzeDatasetViaApi({
        datasetId: preview.datasetId,
        file: selectedFile,
        localRows: preview.localRows,
        headers: preview.headers,
        filename: preview.filename,
        fileSizeBytes: preview.fileSizeBytes,
        textColumn,
        labelColumn: labelColumn || null,
        dateColumn: dateColumn || null,
        modelId,
      });
      onAnalysisComplete(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dataset analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreview(null);
    setTextColumn('');
    setLabelColumn('');
    setDateColumn('');
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <section aria-labelledby="dataset-upload-heading" className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 id="dataset-upload-heading" className="text-lg font-semibold text-slate-900">
              Dataset Upload (CSV &amp; Excel)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Upload a CSV, XLSX, or XLS dataset, verify the preview, map your text and optional
              sentiment/date columns, and generate the interactive analytics dashboard.
            </p>
          </div>

          <button
            type="button"
            disabled={isPreviewLoading || isAnalyzing}
            onClick={() => void loadFileForPreview(buildSampleAirlineDatasetCsv())}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span>Load Sample Airline CSV (50 Rows)</span>
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={`mt-5 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            id="dataset-file-input"
            type="file"
            accept=".csv,.xlsx,.xls,.tsv,.xlsm,.ods"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              if (file) void loadFileForPreview(file);
            }}
            className="sr-only"
          />

          <div className="mx-auto flex max-w-md flex-col items-center space-y-3">
            <label
              htmlFor="dataset-file-input"
              className="flex flex-col items-center space-y-3 cursor-pointer"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-700">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Drag and drop your CSV, XLSX, or XLS dataset here, or click to browse
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Missing/empty rows are validated and reported automatically (up to 50 MB)
                </p>
              </div>
            </label>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label
                htmlFor="dataset-file-input"
                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Browse CSV / Excel File</span>
              </label>
              {preview && (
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

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {isPreviewLoading && (
        <div className="rounded-lg border border-slate-200 bg-white p-10 flex items-center justify-center gap-3 text-sm text-slate-700">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>Reading spreadsheet and detecting columns...</span>
        </div>
      )}

      {/* File Info, Column Mapping, and Preview Table */}
      {preview && (
        <>
          <section aria-labelledby="column-config-heading" className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h3 id="column-config-heading" className="text-base font-semibold text-slate-900">
                  Uploaded File &amp; Column Configuration
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>
                    File: <strong className="font-mono text-slate-900">{preview.filename}</strong>
                  </span>
                  <span>
                    Size: <strong className="font-mono text-slate-900">{formatBytes(preview.fileSizeBytes)}</strong>
                  </span>
                  <span>
                    Rows: <strong className="font-mono tabular-nums text-slate-900">{preview.totalRows.toLocaleString()}</strong>
                  </span>
                  <span>
                    Columns: <strong className="font-mono tabular-nums text-slate-900">{preview.headers.length}</strong>
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isAnalyzing || !textColumn}
                onClick={() => void handleAnalyzeDataset()}
                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing {preview.totalRows.toLocaleString()} Rows...</span>
                  </>
                ) : (
                  <>
                    <span>Analyze Dataset</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {/* Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="text-col-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Text Column <span className="text-red-600">*</span>
                </label>
                <select
                  id="text-col-select"
                  value={textColumn}
                  onChange={(e) => setTextColumn(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {preview.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                      {preview.detected.textColumn === h ? ' (auto-detected)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="label-col-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Actual Sentiment Column (Optional)
                </label>
                <select
                  id="label-col-select"
                  value={labelColumn}
                  onChange={(e) => setLabelColumn(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">None (unlabeled dataset)</option>
                  {preview.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                      {preview.detected.labelColumn === h ? ' (auto-detected)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="date-col-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date Column (Optional, for Trend)
                </label>
                <select
                  id="date-col-select"
                  value={dateColumn}
                  onChange={(e) => setDateColumn(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">None (no trend chart)</option>
                  {preview.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                      {preview.detected.dateColumn === h ? ' (auto-detected)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dataset-model-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pre-Trained Classifier Model
                </label>
                <select
                  id="dataset-model-select"
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value as ModelId)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {AVAILABLE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* First Few Rows Preview Table */}
          <section aria-labelledby="dataset-preview-heading" className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 id="dataset-preview-heading" className="text-base font-semibold text-slate-900">
                  Dataset Preview (First {preview.previewRows.length} Rows)
                </h3>
                <p className="text-xs text-slate-500">
                  Highlighted column shows the currently selected text field ({textColumn || 'none'}).
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3 w-12 font-mono">#</th>
                    {preview.headers.map((header) => (
                      <th
                        key={header}
                        className={`py-2.5 px-3 whitespace-nowrap ${
                          header === textColumn ? 'bg-blue-50 text-blue-900' : ''
                        }`}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.previewRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono text-slate-400">{idx + 1}</td>
                      {preview.headers.map((header) => {
                        const rawVal = String(row[header] ?? '');
                        return (
                          <td
                            key={header}
                            className={`py-2 px-3 max-w-xs truncate text-slate-700 ${
                              header === textColumn ? 'bg-blue-50/40 font-medium text-slate-900' : ''
                            }`}
                            title={rawVal}
                          >
                            {rawVal.trim() ? rawVal : <span className="text-slate-400 italic">(empty)</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

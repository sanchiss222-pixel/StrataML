import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Upload, FileSpreadsheet, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetSpec } from '../data/sampleDatasets';

interface UploadWorkspaceProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetSpec) => void;
  isParsing: boolean;
  parseError: string | null;
}

const SAMPLE_TAGS: Record<string, string> = {
  'customer-churn': '12 cols · Classification',
  'retail-sales': '12 cols · Forecasting',
  'loan-default': '13 cols · Credit & Risk',
};

export const UploadWorkspace: React.FC<UploadWorkspaceProps> = ({
  onFileSelected,
  onSampleSelected,
  isParsing,
  parseError,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-12">
      {/* Hero & Upload Dropzone Split */}
      <motion.section
        id="upload"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-5 flex flex-col justify-between py-2 space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-cyan-400">
              Tabular Data Profiling · Machine Learning Strategy
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-tight">
              Turn raw tabular datasets into production ML blueprints.
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Upload any CSV or Excel workbook to compute exact column-level quality metrics in-browser, then receive fast, structured preprocessing plans, ranked ML models, and executive KPIs.
            </p>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 grid grid-cols-3 gap-4">
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                100%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Client-side parsing
              </p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                3–4
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ranked ML objectives
              </p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                MD / JSON
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Executive report export
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col">
          <div className="p-[1px] rounded-2xl bg-gradient-to-br from-indigo-500/30 via-slate-300/60 to-cyan-500/30 dark:from-indigo-500/40 dark:via-slate-800/80 dark:to-cyan-500/40 flex-1 flex">
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload CSV or Excel dataset"
              onClick={() => !isParsing && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isParsing) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex-1 flex flex-col items-center justify-center text-center p-10 rounded-[15px] border-2 border-dashed transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 backdrop-blur-md ${
                isDragging
                  ? 'border-cyan-500 bg-indigo-50/90 dark:bg-indigo-950/60 scale-[1.01]'
                  : 'border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 hover:border-indigo-400 dark:hover:border-cyan-500/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleInputChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-700 dark:text-cyan-400 mb-4">
                <Upload className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {isParsing
                  ? 'Parsing and profiling dataset…'
                  : 'Drop your dataset here, or browse files'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md">
                Raw rows remain in your browser. Only a compact schema summary and 5 representative sample rows are sent to Gemini AI.
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  .CSV
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  .XLSX
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  .XLS
                </span>
              </div>

              <div className="mt-6">
                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-medium transition-all shadow-sm whitespace-nowrap shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                  Select Dataset File
                </span>
              </div>
            </div>
          </div>

          {parseError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-3 p-4 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-200 text-sm"
            >
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Unable to load dataset</p>
                <p className="text-red-700 dark:text-red-300 mt-0.5">{parseError}</p>
              </div>
            </div>
          )}
        </div>
      </motion.section>

      {/* Sample Datasets Row */}
      <section
        id="samples"
        className="space-y-5 border-t border-slate-200 dark:border-slate-800/80 pt-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Built-In Benchmark Datasets
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Click any benchmark dataset to inspect profiling charts and live Gemini ML strategy recommendations.
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            3 curated datasets · 150 rows each
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isParsing}
              onClick={() => onSampleSelected(sample)}
              className="text-left group bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between hover:border-indigo-400 dark:hover:border-cyan-500/60 transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {sample.domain} <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono text-indigo-600 dark:text-cyan-400">
                    {SAMPLE_TAGS[sample.id] ?? '150 rows'}
                  </span>
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-cyan-300 transition-colors">
                  {sample.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {sample.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between w-full">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                  {sample.fileName}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 dark:text-cyan-400 whitespace-nowrap shrink-0">
                  Analyze
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Methodology Strip */}
      <section
        id="methodology"
        className="border-t border-slate-200 dark:border-slate-800/80 pt-10 grid grid-cols-1 md:grid-cols-3 gap-8"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
            <span>01. Exact Structural Audit</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Computes row/column counts, duplicate records, missing percentages, data health score, and statistical summaries directly in the browser.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
            <span>02. Fast Dynamic Ranking</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Gemini evaluates compact schema metadata with zero thinking overhead and session caching to map variables and rank ML algorithms rapidly.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
            <span>03. Interactive Exploration</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Compare model trade-offs side-by-side, inspect live AI payloads, ask follow-up questions in dataset chat, and export executive reports.
          </p>
        </div>
      </section>
    </div>
  );
};

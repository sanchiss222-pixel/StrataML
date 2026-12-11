import React, { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetSpec } from '../data/sampleDatasets';

interface UploadWorkspaceProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetSpec) => void;
  isParsing: boolean;
  parseError: string | null;
}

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
      <section id="upload" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between py-2 space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-blue-700">
              Tabular Data Profiling · Machine Learning Strategy
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
              Turn raw tabular datasets into production ML blueprints.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Upload any CSV or Excel workbook to compute exact column-level quality metrics client-side, then receive structured preprocessing plans, ranked algorithm recommendations, and business KPIs tailored to your schema.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-5 grid grid-cols-3 gap-4">
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">100%</p>
              <p className="text-xs text-slate-500 mt-0.5">Client-side parsing</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">3–4</p>
              <p className="text-xs text-slate-500 mt-0.5">Ranked ML objectives</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">MD / JSON</p>
              <p className="text-xs text-slate-500 mt-0.5">Executive report export</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col">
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
            className={`flex-1 flex flex-col items-center justify-center text-center p-10 rounded-xl border-2 border-dashed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              isDragging
                ? 'border-blue-600 bg-blue-50/60'
                : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleInputChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 mb-4">
              <Upload className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isParsing ? 'Parsing and profiling dataset…' : 'Drop your dataset here, or browse files'}
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 max-w-md">
              Supports <span className="font-mono text-slate-700">.csv</span>,{' '}
              <span className="font-mono text-slate-700">.xlsx</span>, and{' '}
              <span className="font-mono text-slate-700">.xls</span> files. Raw rows stay in your browser; only schema metadata and 15 sample rows are sent for AI advisory.
            </p>
            <div className="mt-6">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
                Select Dataset File
              </span>
            </div>
          </div>

          {parseError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Unable to load dataset</p>
                <p className="text-red-700 mt-0.5">{parseError}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sample Datasets Row */}
      <section id="samples" className="space-y-5 border-t border-slate-200 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Built-In Benchmark Datasets</h2>
            <p className="text-sm text-slate-600 mt-1">
              Test the profiling engine and Gemini advisory pipeline immediately with curated multi-feature datasets.
            </p>
          </div>
          <p className="text-xs text-slate-500 font-mono tabular-nums">3 curated datasets · 150 rows each</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_DATASETS.map((sample) => (
            <div
              key={sample.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500">
                  {sample.domain} <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono">{sample.fileName}</span>
                </p>
                <h3 className="text-base font-semibold text-slate-900">{sample.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{sample.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  150 rows · mixed schema
                </span>
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => onSampleSelected(sample)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Load Dataset
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Methodology Strip */}
      <section id="methodology" className="border-t border-slate-200 pt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
            <span>01. Exact Structural Audit</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Computes row/column counts, duplicate records, missing value percentages, cardinality, and numeric/temporal summaries directly in the browser.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
            <span>02. Dynamic Algorithm Ranking</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Gemini AI evaluates your exact schema, sample size, and feature mix to map target variables and rank algorithms without static templates.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
            <span>03. Statistical & Executive Rigor</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pairs model selection with targeted statistical diagnostics, measurable KPIs, data leakage warnings, and one-click Markdown or JSON report export.
          </p>
        </div>
      </section>
    </div>
  );
};

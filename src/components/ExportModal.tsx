import React, { useState } from 'react';
import { X, Copy, Check, FileText, FileJson } from 'lucide-react';
import type { AIAdvisoryReport, DatasetProfile } from '../../shared/types';
import { buildMarkdownReport, triggerFileDownload } from '../utils/exportReport';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: DatasetProfile;
  advisory: AIAdvisoryReport | null;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  profile,
  advisory,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const baseName = profile.fileName.replace(/\.[^/.]+$/, '') || 'dataset';
  const markdownText = buildMarkdownReport(profile, advisory);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdownText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markdownText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadMarkdown = () => {
    triggerFileDownload(
      markdownText,
      `${baseName}_analytics_report.md`,
      'text/markdown;charset=utf-8',
    );
  };

  const handleDownloadJson = () => {
    const jsonPayload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        datasetProfile: {
          fileName: profile.fileName,
          rowCount: profile.rowCount,
          columnCount: profile.columnCount,
          duplicateRowCount: profile.duplicateRowCount,
          overallCompletenessPct: profile.overallCompletenessPct,
          columns: profile.columns,
        },
        aiAdvisory: advisory,
      },
      null,
      2,
    );
    triggerFileDownload(jsonPayload, `${baseName}_analytics_report.json`, 'application/json');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
              Export Analytics Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
              {profile.fileName} · {profile.rowCount.toLocaleString()} rows
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium text-slate-900 dark:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied Report</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Download .md</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium text-slate-900 dark:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileJson className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span>Download .json</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Report Preview
              </span>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {markdownText.length.toLocaleString()} chars
              </span>
            </div>
            <pre className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 max-h-72 overflow-y-auto whitespace-pre-wrap leading-relaxed">
              {markdownText}
            </pre>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

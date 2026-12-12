import React, { useState } from 'react';
import { X, Copy, Check, Code2, FileJson, Terminal } from 'lucide-react';
import type { GeminiExecutionTrace } from '../../shared/types';

interface AIPayloadDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  trace: GeminiExecutionTrace | null;
  fileName: string;
}

type InspectorTab = 'payload' | 'response' | 'prompt';

export const AIPayloadDrawer: React.FC<AIPayloadDrawerProps> = ({
  isOpen,
  onClose,
  trace,
  fileName,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('payload');
  const [copiedTab, setCopiedTab] = useState<InspectorTab | null>(null);

  if (!isOpen || !trace) return null;

  const activeContent =
    activeTab === 'payload'
      ? trace.requestPayloadJson
      : activeTab === 'response'
      ? trace.rawResponseJson
      : trace.systemInstruction;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopiedTab(activeTab);
      setTimeout(() => setCopiedTab(null), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeContent;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedTab(activeTab);
      setTimeout(() => setCopiedTab(null), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payload-drawer-title"
    >
      <div className="bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 w-full max-w-3xl h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="payload-drawer-title" className="text-base font-semibold text-slate-900 dark:text-white">
              AI Payload & Prompt Metadata
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              {fileName} · Model: {trace.modelUsed} ·{' '}
              {trace.fromCache ? 'Cached (0ms)' : `Latency: ${(trace.latencyMs / 1000).toFixed(2)}s`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payload inspector"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('payload')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'payload'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Compact Payload Sent
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('response')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'response'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" />
              Live JSON Response
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prompt')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'prompt'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              System Instruction
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedTab === activeTab ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {activeTab === 'payload' &&
                'Compressed schema summary & 5 truncated sample rows sent to Gemini:'}
              {activeTab === 'response' &&
                'Exact structured JSON payload returned by the Gemini API:'}
              {activeTab === 'prompt' &&
                'System instruction governing dynamic grounding and concise output:'}
            </span>
            <span className="font-mono tabular-nums shrink-0">
              {activeContent.length.toLocaleString()} chars
            </span>
          </div>
          <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 border border-slate-800 text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
            {activeContent}
          </pre>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono">
            Completed: {new Date(trace.completedAt).toLocaleTimeString()}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};

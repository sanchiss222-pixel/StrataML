import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  TrendingUp,
  Layers,
  Target,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Table2,
} from 'lucide-react';
import type { AIAdvisoryReport } from '../../shared/types';

interface AdvisoryBannerProps {
  isLoading: boolean;
  error: string | null;
  advisory: AIAdvisoryReport | null;
  onRegenerate: () => void;
  onOpenInspector?: () => void;
}

const PROGRESS_STEPS = [
  '1. Profiling Schema',
  '2. Auditing Data Quality',
  '3. Ranking ML Models',
  '4. Generating Business Insights',
];

export const AdvisoryLoadingCard: React.FC<{ fileName: string }> = ({ fileName }) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => clearInterval(interval);
  }, []);

  const progressPct = Math.min(95, (stepIndex + 1) * 24);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <Loader2 className="w-5 h-5 text-indigo-600 dark:text-cyan-400 animate-spin shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Running Fast Gemini AI Analysis
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Analyzing compact schema & 5 representative rows for{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">{fileName}</span>.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
          Step {stepIndex + 1} / {PROGRESS_STEPS.length}
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        {PROGRESS_STEPS.map((label, idx) => {
          const isComplete = idx < stepIndex;
          const isCurrent = idx === stepIndex;
          return (
            <div
              key={label}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-colors ${
                isCurrent
                  ? 'border-indigo-300 dark:border-cyan-500/50 bg-indigo-50/70 dark:bg-cyan-950/30 text-slate-900 dark:text-white font-medium'
                  : isComplete
                  ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500'
              }`}
            >
              {isComplete ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-400 animate-spin shrink-0" />
              ) : (
                <span className="w-3.5 h-3.5 inline-block shrink-0" />
              )}
              <span className="truncate">{label}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export const AdvisoryErrorCard: React.FC<{ error: string; onRegenerate: () => void }> = ({
  error,
  onRegenerate,
}) => (
  <div
    role="alert"
    className="bg-white dark:bg-slate-900/75 border border-red-200 dark:border-red-900/70 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          AI Analysis Unavailable
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{error}</p>
      </div>
    </div>
    <button
      type="button"
      onClick={onRegenerate}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      <RefreshCw className="w-4 h-4" />
      Regenerate Analysis
    </button>
  </div>
);

export const ExecutiveOverviewStrip: React.FC<AdvisoryBannerProps> = ({
  isLoading,
  error,
  advisory,
  onRegenerate,
  onOpenInspector,
}) => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!isLoading) return;
    setStepIdx(0);
    const interval = setInterval(() => {
      setStepIdx((prev) => (prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => clearInterval(interval);
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 text-indigo-600 dark:text-cyan-400 animate-spin shrink-0" />
            <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
              {PROGRESS_STEPS[stepIdx]}…
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            Step {stepIdx + 1} / {PROGRESS_STEPS.length}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PROGRESS_STEPS.map((label, idx) => (
            <div
              key={label}
              className={`text-[11px] font-mono px-2.5 py-1 rounded border truncate ${
                idx < stepIdx
                  ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : idx === stepIdx
                  ? 'border-indigo-300 dark:border-cyan-500/50 bg-indigo-50/70 dark:bg-cyan-950/30 text-indigo-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500'
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <AdvisoryErrorCard error={error} onRegenerate={onRegenerate} />;
  }

  if (!advisory) return null;

  const { inferredDomain, executiveSummary, dataReadinessLevel, readinessRationale } =
    advisory.datasetOverview;

  const isReady = dataReadinessLevel === 'Production-Ready';
  const isHeavy = dataReadinessLevel === 'Heavy Preprocessing Required';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-800 dark:text-slate-200">{inferredDomain}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isReady ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle
                className={`w-3.5 h-3.5 ${
                  isHeavy
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
            )}
            <span
              className={
                isReady
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : isHeavy
                  ? 'text-red-700 dark:text-red-300'
                  : 'text-amber-700 dark:text-amber-300'
              }
            >
              {dataReadinessLevel}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
          {onOpenInspector && (
            <button
              type="button"
              onClick={onOpenInspector}
              className="text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              View AI Payload & Prompt Metadata
            </button>
          )}
          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Regenerate Analysis
          </button>
        </div>
      </div>

      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Executive Assessment</h3>
      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        {executiveSummary}
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
        {readinessRationale}
      </p>
    </motion.div>
  );
};

export const PreprocessingView: React.FC<{
  advisory: AIAdvisoryReport;
  onRegenerate: () => void;
  onOpenInspector?: () => void;
}> = ({ advisory, onRegenerate, onOpenInspector }) => {
  const {
    missingValueStrategies,
    outlierHandling,
    encodingMethods,
    scalingAndNormalization,
    featureEngineeringIdeas,
  } = advisory.preprocessingPlan;

  return (
    <div className="space-y-8">
      <ExecutiveOverviewStrip
        isLoading={false}
        error={null}
        advisory={advisory}
        onRegenerate={onRegenerate}
        onOpenInspector={onOpenInspector}
      />

      {/* Missing Value Imputation */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Missing Value Imputation Plan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Column-level imputation strategies tailored to missingness and distribution skew
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Column</th>
                <th className="py-3 px-4 text-right">Missing</th>
                <th className="py-3 px-4">Recommended Strategy</th>
                <th className="py-3 px-4">Technical Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {missingValueStrategies.map((item, idx) => (
                <tr
                  key={`${item.column}-${idx}`}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 dark:text-white whitespace-nowrap">
                    {item.column}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {item.missingPct}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-900 dark:text-slate-100 min-w-[180px]">
                    {item.strategy}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed min-w-[260px]">
                    {item.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Outlier Handling & Scaling */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Outlier Handling
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Targeted anomaly capping or transformation for continuous columns
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 flex-1">
            {outlierHandling.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                No severe numeric outlier interventions required.
              </p>
            ) : (
              outlierHandling.map((item, idx) => (
                <div key={`${item.column}-${idx}`} className="p-5 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {item.column}
                    </span>
                    <span className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                      {item.method}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.rationale}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Encoding & Feature Scaling
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Categorical transformations and numeric normalization requirements
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 flex-1">
            {encodingMethods.map((enc, idx) => (
              <div key={idx} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {enc.columns.join(', ')}
                  </span>
                  <span className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                    {enc.method}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {enc.rationale}
                </p>
              </div>
            ))}

            <div className="p-5 space-y-1.5 bg-slate-50/60 dark:bg-slate-950/50">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Scaling ({scalingAndNormalization.needed ? 'Required' : 'Algorithm-Dependent'})
                </span>
                <span className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                  {scalingAndNormalization.recommendedMethod}
                </span>
              </div>
              {scalingAndNormalization.targetColumns.length > 0 && (
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Columns: {scalingAndNormalization.targetColumns.join(', ')}
                </p>
              )}
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {scalingAndNormalization.rationale}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Engineering Ideas */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Feature Engineering Blueprint
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            High-leverage derived variables constructed directly from your schema
          </p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {featureEngineeringIdeas.map((idea, idx) => (
            <div key={idx} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                  {idea.featureName}
                </p>
                <p className="font-mono text-[11px] text-indigo-600 dark:text-cyan-400 break-words">
                  {idea.formulaOrLogic}
                </p>
              </div>
              <p className="lg:col-span-8 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {idea.expectedValue}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ObjectivesAndMLView: React.FC<{ advisory: AIAdvisoryReport }> = ({ advisory }) => {
  const objectives = advisory.analyticalObjectives;
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'cards' | 'compare'>('cards');
  const [expandedTopJustification, setExpandedTopJustification] = useState(true);

  useEffect(() => {
    setSelectedIdx(0);
    setExpandedTopJustification(true);
  }, [advisory]);

  const activeObjective = objectives[selectedIdx] ?? objectives[0];
  if (!activeObjective) return null;

  const sortedAlgorithms = [...activeObjective.rankedAlgorithms].sort((a, b) => a.rank - b.rank);
  const topAlgorithm =
    sortedAlgorithms.find((a) => a.isTopPick || a.rank === 1) ?? sortedAlgorithms[0];
  const secondaryAlgorithms = sortedAlgorithms.filter((a) => a !== topAlgorithm);

  const matchScore = topAlgorithm?.suitabilityScore ?? 92;
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, matchScore)) / 100);

  return (
    <div className="space-y-8">
      {/* Objective Selector Tabs + Variable Mapping */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Analytical Objectives & Variable Mapping
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {objectives.length} candidate objectives identified
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          {objectives.map((obj, idx) => (
            <button
              key={obj.id || idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors text-left cursor-pointer whitespace-nowrap truncate max-w-full ${
                idx === selectedIdx
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              0{idx + 1}. {obj.title}
            </button>
          ))}
        </div>

        {/* Selected Objective Metadata Header */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Problem Paradigm</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
              {activeObjective.problemType}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Target Variable</p>
            <p className="text-sm font-mono font-semibold text-indigo-600 dark:text-cyan-400 mt-1">
              {activeObjective.targetVariable}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Primary Evaluation Metrics</p>
            <p className="text-xs font-mono text-slate-800 dark:text-slate-200 mt-1.5 leading-relaxed">
              {activeObjective.evaluationMetrics.join(' · ')}
            </p>
          </div>
        </div>

        {/* Variable Mapping Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="lg:col-span-8 space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Selected Input / Predictor Variables ({activeObjective.predictorVariables.length})
            </h4>
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {activeObjective.predictorVariables.map((pred, idx) => (
                    <tr
                      key={`${pred.column}-${idx}`}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900 dark:text-white whitespace-nowrap w-44">
                        {pred.column}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pred.roleRationale}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Excluded Columns ({activeObjective.excludedColumns.length})
            </h4>
            {activeObjective.excludedColumns.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 p-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-950/40">
                No columns require exclusion for this objective.
              </p>
            ) : (
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800/70">
                {activeObjective.excludedColumns.map((excl, idx) => (
                  <div key={`${excl.column}-${idx}`} className="p-3 space-y-1">
                    <p className="font-mono text-xs font-medium text-slate-900 dark:text-white">
                      {excl.column}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {excl.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ML Recommendations Header + View Toggle */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Machine Learning Algorithm Recommendations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ranked for{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {activeObjective.title}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Ranked Spotlight
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compare')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'compare'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Compare Algorithms
            </button>
          </div>
        </div>

        {viewMode === 'cards' ? (
          <div className="space-y-6">
            {/* Highlighted #1 Top Pick Spotlight Card */}
            {topAlgorithm && (
              <div className="p-[1px] rounded-2xl bg-gradient-to-r from-indigo-500/50 via-cyan-500/40 to-indigo-500/50">
                <div className="bg-white dark:bg-slate-900/95 backdrop-blur-md rounded-[15px] p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                        <Award className="w-4 h-4 shrink-0" />
                        <span>Top Pick · Rank #1 Best-Suited Algorithm</span>
                      </div>
                      <h4 className="text-xl font-bold text-slate-900 dark:text-white">
                        {topAlgorithm.algorithmName}
                      </h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {topAlgorithm.fitSummary}
                      </p>
                    </div>

                    {/* Visual Suitability Match Score Ring */}
                    <div className="flex items-center gap-3.5 shrink-0 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
                      <div className="relative w-14 h-14 flex items-center justify-center">
                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="none"
                            stroke="currentColor"
                            className="text-slate-200 dark:text-slate-800"
                            strokeWidth="5"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="none"
                            stroke="#06b6d4"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={ringOffset}
                          />
                        </svg>
                        <span className="absolute font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                          {matchScore}%
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {matchScore}% Match
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {topAlgorithm.trainingSpeed} · {topAlgorithm.interpretabilityLevel} Interp.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Target & Predictor Variable Mapping Strip */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Target:</span>
                    <span className="font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300 border border-indigo-200 dark:border-indigo-500/30">
                      {activeObjective.targetVariable}
                    </span>
                    <span className="text-slate-400 ml-1">Predictors:</span>
                    {activeObjective.predictorVariables.slice(0, 6).map((p) => (
                      <span
                        key={p.column}
                        className="font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      >
                        {p.column}
                      </span>
                    ))}
                    {activeObjective.predictorVariables.length > 6 && (
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        +{activeObjective.predictorVariables.length - 6} more
                      </span>
                    )}
                  </div>

                  {/* Expandable Technical Justification & Pros/Cons */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                    <button
                      type="button"
                      onClick={() => setExpandedTopJustification((prev) => !prev)}
                      className="flex items-center justify-between w-full text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-cyan-400 cursor-pointer"
                    >
                      <span>Technical Justification, Trade-Offs & Hyperparameters</span>
                      {expandedTopJustification ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {expandedTopJustification && (
                      <div className="mt-3 space-y-4">
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {topAlgorithm.technicalJustification}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-3.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-1.5">
                            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                              Strengths
                            </p>
                            <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                              {topAlgorithm.pros.map((pro, i) => (
                                <li key={i}>• {pro}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="p-3.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 space-y-1.5">
                            <p className="font-semibold text-amber-800 dark:text-amber-300">
                              Trade-offs
                            </p>
                            <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                              {topAlgorithm.cons.map((con, i) => (
                                <li key={i}>• {con}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            Hyperparameter Focus:{' '}
                          </span>
                          <span className="font-mono">
                            {topAlgorithm.hyperparameterFocus.join(' · ')}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Secondary Ranked Algorithms */}
            {secondaryAlgorithms.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {secondaryAlgorithms.map((algo) => (
                  <div
                    key={`${algo.rank}-${algo.algorithmName}`}
                    className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Rank #{algo.rank}
                        </span>
                        <h4 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                          {algo.algorithmName}
                        </h4>
                      </div>
                      <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums shrink-0">
                        {algo.suitabilityScore}% Match
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 dark:bg-cyan-500"
                        style={{ width: `${Math.min(100, Math.max(0, algo.suitabilityScore))}%` }}
                      />
                    </div>

                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {algo.fitSummary}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {algo.technicalJustification}
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>Speed: {algo.trainingSpeed}</span>
                      <span>Interpretability: {algo.interpretabilityLevel}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Side-by-Side Comparison Matrix Table */
          <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Rank & Algorithm</th>
                    <th className="py-3 px-4 text-right">Match</th>
                    <th className="py-3 px-4">Pros</th>
                    <th className="py-3 px-4">Cons</th>
                    <th className="py-3 px-4">Interpretability</th>
                    <th className="py-3 px-4">Training Speed</th>
                    <th className="py-3 px-4">Ideal Use Case</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {sortedAlgorithms.map((algo) => {
                    const isBest = algo.isTopPick || algo.rank === 1;
                    return (
                      <tr
                        key={`${algo.rank}-${algo.algorithmName}`}
                        className={
                          isBest
                            ? 'bg-indigo-50/40 dark:bg-cyan-950/20'
                            : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-indigo-600 dark:text-cyan-400">
                              #{algo.rank}
                            </span>
                            <span>{algo.algorithmName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                          {algo.suitabilityScore}%
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 min-w-[180px]">
                          <ul className="space-y-1">
                            {algo.pros.map((p, idx) => (
                              <li key={idx}>• {p}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 min-w-[180px]">
                          <ul className="space-y-1">
                            {algo.cons.map((c, idx) => (
                              <li key={idx}>• {c}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {algo.interpretabilityLevel}
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {algo.trainingSpeed}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 min-w-[200px] leading-relaxed">
                          {algo.idealUseCase}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const StatisticalTechniquesView: React.FC<{ advisory: AIAdvisoryReport }> = ({
  advisory,
}) => {
  return (
    <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
        <FlaskConical className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Statistical & Diagnostic Techniques
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hypothesis tests, collinearity checks, and exploratory methods matched to your variables
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
        {advisory.statisticalTechniques.map((tech, idx) => (
          <div key={idx} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{tech.category}</p>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                {tech.techniqueName}
              </h4>
              <p className="font-mono text-xs text-indigo-600 dark:text-cyan-400 break-words">
                {tech.applicableColumns.join(' · ')}
              </p>
            </div>
            <div className="lg:col-span-8">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {tech.purposeAndInterpretation}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const BusinessImpactView: React.FC<{ advisory: AIAdvisoryReport }> = ({ advisory }) => {
  const { businessApplications, assumptionsAndLimitations } = advisory.businessImpactAndRisks;

  return (
    <div className="space-y-8">
      {/* Business Applications & Expected KPIs */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Business Applications & Expected Outcomes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Operational use cases, strategic decisions supported, and measurable business KPIs
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {businessApplications.map((app, idx) => (
            <div key={idx} className="p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                  {app.objectiveTitle}
                </p>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                  {app.useCase}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Strategic Decisions Supported
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {app.strategicDecisions.map((dec, dIdx) => (
                      <li key={dIdx} className="flex items-start gap-2">
                        <span className="text-slate-400 select-none">—</span>
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target Business Outcomes & KPIs
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {app.targetKPIs.map((kpi, kIdx) => (
                      <li key={kIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{kpi}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Key Assumptions, Limitations & Mitigations */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Assumptions, Data Limitations & Risks
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Methodological caveats, bias exposure, causality vs. correlation boundaries, and mitigations
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {assumptionsAndLimitations.map((risk, idx) => (
            <div key={idx} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 space-y-1">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  {risk.category}
                </p>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {risk.title}
                </h4>
              </div>
              <div className="lg:col-span-8 space-y-2 text-xs leading-relaxed">
                <p className="text-slate-700 dark:text-slate-300">{risk.description}</p>
                <p className="text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Mitigation:{' '}
                  </span>
                  {risk.mitigation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import type { AIAdvisoryReport } from '../../shared/types';

interface AdvisoryBannerProps {
  isLoading: boolean;
  error: string | null;
  advisory: AIAdvisoryReport | null;
  onRegenerate: () => void;
}

const PROGRESS_STEPS = [
  'Inspecting column schema, cardinality, and missingness distributions',
  'Designing column-specific imputation, encoding, and scaling plan',
  'Mapping analytical objectives and ranking ML architectures',
  'Formulating statistical diagnostics, business KPIs, and risk mitigations',
];

export const AdvisoryLoadingCard: React.FC<{ fileName: string }> = ({ fileName }) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  const progressPct = Math.min(92, (stepIndex + 1) * 23);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <Loader2 className="w-5 h-5 text-blue-700 animate-spin shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Generating Gemini AI Advisory
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Analyzing <span className="font-mono text-slate-800">{fileName}</span> schema, summary statistics, and 15 sample records.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
          Step {stepIndex + 1} of {PROGRESS_STEPS.length}
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-700 transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {PROGRESS_STEPS.map((label, idx) => {
          const isComplete = idx < stepIndex;
          const isCurrent = idx === stepIndex;
          return (
            <div
              key={label}
              className={`flex items-start gap-2.5 text-xs ${
                isCurrent
                  ? 'text-slate-900 font-medium'
                  : isComplete
                  ? 'text-slate-600'
                  : 'text-slate-400'
              }`}
            >
              {isComplete ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-blue-700 animate-spin shrink-0 mt-0.5" />
              ) : (
                <span className="w-4 h-4 inline-flex items-center justify-center font-mono text-[11px] text-slate-400 shrink-0">
                  {idx + 1}.
                </span>
              )}
              <span>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdvisoryErrorCard: React.FC<{ error: string; onRegenerate: () => void }> = ({
  error,
  onRegenerate,
}) => (
  <div
    role="alert"
    className="bg-white border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
      <div>
        <h3 className="text-sm font-semibold text-slate-900">AI Analysis Unavailable</h3>
        <p className="text-sm text-slate-600 mt-1">{error}</p>
      </div>
    </div>
    <button
      type="button"
      onClick={onRegenerate}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
}) => {
  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Loader2 className="w-4 h-4 text-blue-700 animate-spin shrink-0" />
          <p className="text-sm text-slate-700">
            Gemini AI is synthesizing preprocessing strategies, ML rankings, and business KPIs in the background…
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
          Analyzing
        </span>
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
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{inferredDomain}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isReady ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <AlertTriangle
                className={`w-3.5 h-3.5 ${isHeavy ? 'text-red-600' : 'text-amber-600'}`}
              />
            )}
            <span
              className={
                isReady ? 'text-emerald-700' : isHeavy ? 'text-red-700' : 'text-amber-700'
              }
            >
              {dataReadinessLevel}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={onRegenerate}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Regenerate Analysis
        </button>
      </div>

      <h3 className="text-lg font-semibold text-slate-900">Executive Assessment</h3>
      <p className="text-sm text-slate-700 leading-relaxed">{executiveSummary}</p>
      <p className="text-xs text-slate-500 leading-relaxed pt-1 border-t border-slate-100">
        {readinessRationale}
      </p>
    </div>
  );
};

export const PreprocessingView: React.FC<{
  advisory: AIAdvisoryReport;
  onRegenerate: () => void;
}> = ({ advisory, onRegenerate }) => {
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
      />

      {/* Missing Value Imputation */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-blue-700 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Missing Value Imputation Plan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Column-level imputation methods tailored to missingness and distribution skew
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Column</th>
                <th className="py-3 px-4 text-right">Missing</th>
                <th className="py-3 px-4">Recommended Strategy</th>
                <th className="py-3 px-4">Technical Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {missingValueStrategies.map((item, idx) => (
                <tr key={`${item.column}-${idx}`} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                    {item.column}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {item.missingPct}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-900 min-w-[180px]">
                    {item.strategy}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed min-w-[260px]">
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
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Outlier Handling</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Targeted anomaly capping or transformation for continuous columns
            </p>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {outlierHandling.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No severe numeric outlier interventions required.</p>
            ) : (
              outlierHandling.map((item, idx) => (
                <div key={`${item.column}-${idx}`} className="p-5 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {item.column}
                    </span>
                    <span className="text-xs font-medium text-blue-700">{item.method}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.rationale}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Encoding & Feature Scaling</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Categorical transformations and numeric normalization requirements
            </p>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {encodingMethods.map((enc, idx) => (
              <div key={idx} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {enc.columns.join(', ')}
                  </span>
                  <span className="text-xs font-medium text-blue-700">{enc.method}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{enc.rationale}</p>
              </div>
            ))}

            <div className="p-5 space-y-1.5 bg-slate-50/50">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  Scaling ({scalingAndNormalization.needed ? 'Required' : 'Algorithm-Dependent'})
                </span>
                <span className="text-xs font-medium text-blue-700">
                  {scalingAndNormalization.recommendedMethod}
                </span>
              </div>
              {scalingAndNormalization.targetColumns.length > 0 && (
                <p className="font-mono text-[11px] text-slate-500">
                  Columns: {scalingAndNormalization.targetColumns.join(', ')}
                </p>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">
                {scalingAndNormalization.rationale}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Engineering Ideas */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Feature Engineering Blueprint</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            High-leverage derived variables constructed directly from your schema
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {featureEngineeringIdeas.map((idea, idx) => (
            <div key={idx} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-slate-900">{idea.featureName}</p>
                <p className="font-mono text-[11px] text-blue-700 break-words">
                  {idea.formulaOrLogic}
                </p>
              </div>
              <p className="lg:col-span-8 text-xs text-slate-600 leading-relaxed">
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

  useEffect(() => {
    setSelectedIdx(0);
  }, [advisory]);

  const activeObjective = objectives[selectedIdx] ?? objectives[0];
  if (!activeObjective) return null;

  const sortedAlgorithms = [...activeObjective.rankedAlgorithms].sort((a, b) => a.rank - b.rank);

  return (
    <div className="space-y-8">
      {/* Objective Selector Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-blue-700 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900">
              Analytical Objectives & Variable Mapping
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {objectives.length} candidate objectives identified
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
          {objectives.map((obj, idx) => (
            <button
              key={obj.id || idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors text-left cursor-pointer whitespace-nowrap truncate max-w-full ${
                idx === selectedIdx
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              0{idx + 1}. {obj.title}
            </button>
          ))}
        </div>

        {/* Selected Objective Metadata Header */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-slate-500">Problem Paradigm</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {activeObjective.problemType}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Target Variable</p>
            <p className="text-sm font-mono font-semibold text-blue-700 mt-1">
              {activeObjective.targetVariable}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Primary Evaluation Metrics</p>
            <p className="text-xs font-mono text-slate-800 mt-1.5 leading-relaxed">
              {activeObjective.evaluationMetrics.join(' · ')}
            </p>
          </div>
        </div>

        {/* Variable Mapping Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 border-t border-slate-100">
          <div className="lg:col-span-8 space-y-3">
            <h4 className="text-xs font-semibold text-slate-700">
              Selected Input / Predictor Variables ({activeObjective.predictorVariables.length})
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activeObjective.predictorVariables.map((pred, idx) => (
                    <tr key={`${pred.column}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900 whitespace-nowrap w-44">
                        {pred.column}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 leading-relaxed">
                        {pred.roleRationale}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold text-slate-700">
              Excluded Columns ({activeObjective.excludedColumns.length})
            </h4>
            {activeObjective.excludedColumns.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                No columns require exclusion for this objective.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {activeObjective.excludedColumns.map((excl, idx) => (
                  <div key={`${excl.column}-${idx}`} className="p-3 space-y-1">
                    <p className="font-mono text-xs font-medium text-slate-900">{excl.column}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{excl.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ranked ML Algorithms */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Ranked Machine Learning Algorithms
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dynamically selected and ranked for <span className="font-medium text-slate-700">{activeObjective.title}</span>
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {sortedAlgorithms.length} models ranked
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {sortedAlgorithms.map((algo) => {
            const isBest = algo.isTopPick || algo.rank === 1;
            return (
              <div
                key={`${algo.rank}-${algo.algorithmName}`}
                className={`p-6 space-y-3 ${isBest ? 'bg-blue-50/35' : 'bg-white'}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        isBest ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      #{algo.rank}
                    </span>
                    <h4 className="text-base font-semibold text-slate-900">
                      {algo.algorithmName}
                    </h4>
                    {isBest && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                        <Award className="w-4 h-4 shrink-0" />
                        Best-Suited Algorithm
                      </span>
                    )}
                  </div>

                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Interpretability:{' '}
                    <span className="font-medium text-slate-800">{algo.interpretabilityLevel}</span>
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-800">{algo.fitSummary}</p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {algo.technicalJustification}
                </p>

                <div className="pt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Hyperparameter Focus:</span>
                  <span className="font-mono text-slate-600">
                    {algo.hyperparameterFocus.join(' · ')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const StatisticalTechniquesView: React.FC<{ advisory: AIAdvisoryReport }> = ({
  advisory,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex items-center gap-2.5">
        <FlaskConical className="w-4 h-4 text-blue-700 shrink-0" />
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Statistical & Diagnostic Techniques
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Hypothesis tests, collinearity checks, and exploratory methods matched to your variables
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {advisory.statisticalTechniques.map((tech, idx) => (
          <div key={idx} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1.5">
              <p className="text-xs text-slate-500">{tech.category}</p>
              <h4 className="text-sm font-semibold text-slate-900">{tech.techniqueName}</h4>
              <p className="font-mono text-xs text-blue-700 break-words">
                {tech.applicableColumns.join(' · ')}
              </p>
            </div>
            <div className="lg:col-span-8">
              <p className="text-sm text-slate-600 leading-relaxed">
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
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center gap-2.5">
          <TrendingUp className="w-4 h-4 text-blue-700 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Business Applications & Expected Outcomes
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Operational use cases, strategic decisions supported, and measurable business KPIs
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {businessApplications.map((app, idx) => (
            <div key={idx} className="p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-blue-700">{app.objectiveTitle}</p>
                <p className="text-sm text-slate-800 mt-1 leading-relaxed">{app.useCase}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-700">
                    Strategic Decisions Supported
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {app.strategicDecisions.map((dec, dIdx) => (
                      <li key={dIdx} className="flex items-start gap-2">
                        <span className="text-slate-400 select-none">—</span>
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-700">
                    Target Business Outcomes & KPIs
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {app.targetKPIs.map((kpi, kIdx) => (
                      <li key={kIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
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
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Assumptions, Data Limitations & Risks
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Methodological caveats, bias exposure, causality vs. correlation boundaries, and mitigations
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {assumptionsAndLimitations.map((risk, idx) => (
            <div key={idx} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 space-y-1">
                <p className="text-xs font-medium text-amber-700">{risk.category}</p>
                <h4 className="text-sm font-semibold text-slate-900">{risk.title}</h4>
              </div>
              <div className="lg:col-span-8 space-y-2 text-xs leading-relaxed">
                <p className="text-slate-700">{risk.description}</p>
                <p className="text-slate-500">
                  <span className="font-semibold text-slate-700">Mitigation: </span>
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

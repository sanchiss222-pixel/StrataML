export type InferredColumnType =
  | 'Numeric'
  | 'Categorical'
  | 'Boolean'
  | 'Date/Time'
  | 'Text/ID';

export interface TopValueItem {
  value: string;
  count: number;
  pct: number;
}

export interface NumericStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
}

export interface DateStats {
  minDate: string;
  maxDate: string;
  spanDays: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: InferredColumnType;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  nonMissingCount: number;
  numericStats?: NumericStats;
  dateStats?: DateStats;
  topValues?: TopValueItem[];
  sampleValues: string[];
}

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes?: number;
  sourceLabel: string;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  completeRowCount: number;
  overallCompletenessPct: number;
  columns: ColumnProfile[];
  previewRows: Record<string, string | number | boolean | null>[];
  sampleRowsForAI: Record<string, string | number | boolean | null>[];
}

export interface MissingValueStrategy {
  column: string;
  missingPct: string;
  strategy: string;
  rationale: string;
}

export interface OutlierStrategy {
  column: string;
  method: string;
  rationale: string;
}

export interface EncodingStrategy {
  columns: string[];
  method: string;
  rationale: string;
}

export interface ScalingPlan {
  needed: boolean;
  recommendedMethod: string;
  targetColumns: string[];
  rationale: string;
}

export interface FeatureEngineeringIdea {
  featureName: string;
  formulaOrLogic: string;
  expectedValue: string;
}

export interface PreprocessingPlan {
  missingValueStrategies: MissingValueStrategy[];
  outlierHandling: OutlierStrategy[];
  encodingMethods: EncodingStrategy[];
  scalingAndNormalization: ScalingPlan;
  featureEngineeringIdeas: FeatureEngineeringIdea[];
}

export interface PredictorVariable {
  column: string;
  roleRationale: string;
}

export interface ExcludedColumn {
  column: string;
  reason: string;
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  objectiveMatched: string;
  suitabilityScore: number;
  isTopPick: boolean;
  fitSummary: string;
  technicalJustification: string;
  pros: string[];
  cons: string[];
  trainingSpeed: 'Fast' | 'Moderate' | 'Slow';
  idealUseCase: string;
  hyperparameterFocus: string[];
  interpretabilityLevel: 'High' | 'Medium' | 'Low';
}

export interface AnalyticalObjective {
  id: string;
  title: string;
  problemType: string;
  targetVariable: string;
  predictorVariables: PredictorVariable[];
  excludedColumns: ExcludedColumn[];
  evaluationMetrics: string[];
  rankedAlgorithms: RankedAlgorithm[];
}

export interface StatisticalTechnique {
  techniqueName: string;
  category: string;
  applicableColumns: string[];
  purposeAndInterpretation: string;
}

export interface BusinessApplication {
  objectiveTitle: string;
  useCase: string;
  strategicDecisions: string[];
  targetKPIs: string[];
}

export interface AssumptionOrLimitation {
  title: string;
  category: string;
  description: string;
  mitigation: string;
}

export interface AIAdvisoryReport {
  datasetOverview: {
    inferredDomain: string;
    executiveSummary: string;
    dataReadinessLevel: 'Production-Ready' | 'Moderate Cleaning Needed' | 'Heavy Preprocessing Required';
    readinessRationale: string;
  };
  preprocessingPlan: PreprocessingPlan;
  analyticalObjectives: AnalyticalObjective[];
  statisticalTechniques: StatisticalTechnique[];
  businessImpactAndRisks: {
    businessApplications: BusinessApplication[];
    assumptionsAndLimitations: AssumptionOrLimitation[];
  };
}

export interface AnalyzeRequestPayload {
  fileName: string;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  overallCompletenessPct: number;
  columns: ColumnProfile[];
  sampleRows: Record<string, string | number | boolean | null>[];
}

export interface GeminiExecutionTrace {
  modelUsed: string;
  latencyMs: number;
  fromCache?: boolean;
  completedAt: string;
  systemInstruction: string;
  requestPayloadJson: string;
  rawResponseJson: string;
}

export interface GeminiAnalysisResult {
  advisory: AIAdvisoryReport;
  trace: GeminiExecutionTrace;
}

export interface DatasetChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  latencyMs?: number;
}

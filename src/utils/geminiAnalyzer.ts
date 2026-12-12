import type {
  AIAdvisoryReport,
  AnalyzeRequestPayload,
  DatasetChatMessage,
  GeminiAnalysisResult,
} from '../../shared/types';

function truncateValue(val: string | number | boolean | null): string | number | boolean | null {
  if (typeof val === 'string' && val.length > 40) {
    return `${val.slice(0, 37)}...`;
  }
  return val;
}

function buildCompactRequestBody(payload: AnalyzeRequestPayload): AnalyzeRequestPayload {
  const sampleRows = payload.sampleRows.slice(0, 5).map((row) => {
    const compact: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(row)) {
      compact[k] = truncateValue(v);
    }
    return compact;
  });

  return {
    fileName: payload.fileName,
    rowCount: payload.rowCount,
    columnCount: payload.columnCount,
    duplicateRowCount: payload.duplicateRowCount,
    overallCompletenessPct: payload.overallCompletenessPct,
    columns: payload.columns,
    sampleRows,
  };
}

function computeSchemaCacheKey(payload: AnalyzeRequestPayload): string {
  const signature = `${payload.fileName}|${payload.rowCount}|${payload.columnCount}|${payload.duplicateRowCount}|${payload.columns
    .map((c) => `${c.name}:${c.inferredType}:${c.missingCount}:${c.uniqueCount}`)
    .join(',')}`;

  let hash = 2166136261;
  for (let i = 0; i < signature.length; i++) {
    hash ^= signature.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `strataml_advisory_v3_${(hash >>> 0).toString(16)}`;
}

export async function analyzeDatasetWithGemini(
  payload: AnalyzeRequestPayload,
  options?: { skipCache?: boolean },
): Promise<GeminiAnalysisResult> {
  const cacheKey = computeSchemaCacheKey(payload);

  if (!options?.skipCache) {
    try {
      const cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as GeminiAnalysisResult;
        return {
          advisory: cached.advisory,
          trace: {
            ...cached.trace,
            fromCache: true,
            latencyMs: 0,
          },
        };
      }
    } catch {
      // Ignore storage read errors
    }
  }

  const compactPayload = buildCompactRequestBody(payload);
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(compactPayload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Analysis request failed (${response.status})`);
  }

  const result = data as GeminiAnalysisResult;
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(result));
  } catch {
    // Ignore storage quota errors
  }

  return result;
}

export async function askDatasetQuestion(params: {
  question: string;
  payload: AnalyzeRequestPayload;
  advisory: AIAdvisoryReport | null;
  history: DatasetChatMessage[];
}): Promise<{ answer: string; latencyMs: number; modelUsed: string }> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: params.question,
      payload: buildCompactRequestBody(params.payload),
      advisory: params.advisory,
      history: params.history,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Chat request failed (${response.status})`);
  }

  return data as { answer: string; latencyMs: number; modelUsed: string };
}

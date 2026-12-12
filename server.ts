import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AIAdvisoryReport,
  AnalyzeRequestPayload,
  DatasetChatMessage,
  GeminiAnalysisResult,
} from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const advisoryResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetOverview: {
      type: Type.OBJECT,
      properties: {
        inferredDomain: { type: Type.STRING },
        executiveSummary: { type: Type.STRING },
        dataReadinessLevel: {
          type: Type.STRING,
          enum: ['Production-Ready', 'Moderate Cleaning Needed', 'Heavy Preprocessing Required'],
        },
        readinessRationale: { type: Type.STRING },
      },
      required: [
        'inferredDomain',
        'executiveSummary',
        'dataReadinessLevel',
        'readinessRationale',
      ],
    },
    preprocessingPlan: {
      type: Type.OBJECT,
      properties: {
        missingValueStrategies: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              column: { type: Type.STRING },
              missingPct: { type: Type.STRING },
              strategy: { type: Type.STRING },
              rationale: { type: Type.STRING },
            },
            required: ['column', 'missingPct', 'strategy', 'rationale'],
          },
        },
        outlierHandling: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              column: { type: Type.STRING },
              method: { type: Type.STRING },
              rationale: { type: Type.STRING },
            },
            required: ['column', 'method', 'rationale'],
          },
        },
        encodingMethods: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              columns: { type: Type.ARRAY, items: { type: Type.STRING } },
              method: { type: Type.STRING },
              rationale: { type: Type.STRING },
            },
            required: ['columns', 'method', 'rationale'],
          },
        },
        scalingAndNormalization: {
          type: Type.OBJECT,
          properties: {
            needed: { type: Type.BOOLEAN },
            recommendedMethod: { type: Type.STRING },
            targetColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
            rationale: { type: Type.STRING },
          },
          required: ['needed', 'recommendedMethod', 'targetColumns', 'rationale'],
        },
        featureEngineeringIdeas: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              featureName: { type: Type.STRING },
              formulaOrLogic: { type: Type.STRING },
              expectedValue: { type: Type.STRING },
            },
            required: ['featureName', 'formulaOrLogic', 'expectedValue'],
          },
        },
      },
      required: [
        'missingValueStrategies',
        'outlierHandling',
        'encodingMethods',
        'scalingAndNormalization',
        'featureEngineeringIdeas',
      ],
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          problemType: { type: Type.STRING },
          targetVariable: { type: Type.STRING },
          predictorVariables: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                column: { type: Type.STRING },
                roleRationale: { type: Type.STRING },
              },
              required: ['column', 'roleRationale'],
            },
          },
          excludedColumns: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                column: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['column', 'reason'],
            },
          },
          evaluationMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
          rankedAlgorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                objectiveMatched: { type: Type.STRING },
                suitabilityScore: { type: Type.INTEGER },
                isTopPick: { type: Type.BOOLEAN },
                fitSummary: { type: Type.STRING },
                technicalJustification: { type: Type.STRING },
                pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                cons: { type: Type.ARRAY, items: { type: Type.STRING } },
                trainingSpeed: { type: Type.STRING, enum: ['Fast', 'Moderate', 'Slow'] },
                idealUseCase: { type: Type.STRING },
                hyperparameterFocus: { type: Type.ARRAY, items: { type: Type.STRING } },
                interpretabilityLevel: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
              },
              required: [
                'rank',
                'algorithmName',
                'objectiveMatched',
                'suitabilityScore',
                'isTopPick',
                'fitSummary',
                'technicalJustification',
                'pros',
                'cons',
                'trainingSpeed',
                'idealUseCase',
                'hyperparameterFocus',
                'interpretabilityLevel',
              ],
            },
          },
        },
        required: [
          'id',
          'title',
          'problemType',
          'targetVariable',
          'predictorVariables',
          'excludedColumns',
          'evaluationMetrics',
          'rankedAlgorithms',
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          category: { type: Type.STRING },
          applicableColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          purposeAndInterpretation: { type: Type.STRING },
        },
        required: ['techniqueName', 'category', 'applicableColumns', 'purposeAndInterpretation'],
      },
    },
    businessImpactAndRisks: {
      type: Type.OBJECT,
      properties: {
        businessApplications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              objectiveTitle: { type: Type.STRING },
              useCase: { type: Type.STRING },
              strategicDecisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              targetKPIs: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['objectiveTitle', 'useCase', 'strategicDecisions', 'targetKPIs'],
          },
        },
        assumptionsAndLimitations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              mitigation: { type: Type.STRING },
            },
            required: ['title', 'category', 'description', 'mitigation'],
          },
        },
      },
      required: ['businessApplications', 'assumptionsAndLimitations'],
    },
  },
  required: [
    'datasetOverview',
    'preprocessingPlan',
    'analyticalObjectives',
    'statisticalTechniques',
    'businessImpactAndRisks',
  ],
};

function truncateValue(val: string | number | boolean | null): string | number | boolean | null {
  if (typeof val === 'string' && val.length > 40) {
    return `${val.slice(0, 37)}...`;
  }
  return val;
}

function buildCompactAnalysisPayload(payload: AnalyzeRequestPayload): string {
  const columns = payload.columns.map((col) => {
    const entry: Record<string, unknown> = {
      name: col.name,
      type: col.inferredType,
      missingPct: Number(col.missingPct.toFixed(1)),
      unique: col.uniqueCount,
    };
    if (col.numericStats) {
      entry.min = col.numericStats.min;
      entry.max = col.numericStats.max;
      entry.mean = Number(col.numericStats.mean.toFixed(2));
    } else if (col.dateStats) {
      entry.min = col.dateStats.minDate;
      entry.max = col.dateStats.maxDate;
    } else if (col.topValues && col.topValues.length > 0) {
      entry.top3 = col.topValues.slice(0, 3).map((t) => `${truncateValue(t.value)} (${t.pct}%)`);
    }
    return entry;
  });

  const sampleRows = payload.sampleRows.slice(0, 5).map((row) => {
    const compact: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(row)) {
      compact[k] = truncateValue(v);
    }
    return compact;
  });

  return JSON.stringify({
    file: payload.fileName,
    rows: payload.rowCount,
    cols: payload.columnCount,
    duplicates: payload.duplicateRowCount,
    completenessPct: payload.overallCompletenessPct,
    columns,
    sampleRows,
  });
}

function parseGeminiJsonResponse(rawText: string): AIAdvisoryReport {
  let cleaned = rawText.trim();
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as AIAdvisoryReport;
  } catch (firstErr) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as AIAdvisoryReport;
      } catch {
        // Fall through
      }
    }
    const reason = firstErr instanceof Error ? firstErr.message : 'Invalid JSON format';
    throw new Error(`Could not parse structured AI response as JSON (${reason}).`);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildConfigForModel(model: string, systemInstruction: string): Record<string, unknown> {
  const baseConfig: Record<string, unknown> = {
    systemInstruction,
    responseMimeType: 'application/json',
    responseSchema: advisoryResponseSchema,
  };

  if (model === 'gemini-2.5-flash') {
    baseConfig.thinkingConfig = { thinkingBudget: 0 };
  } else if (model === 'gemini-4-hydrogen') {
    baseConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }
  return baseConfig;
}

async function generateAdvisoryServerSide(
  ai: GoogleGenAI,
  payload: AnalyzeRequestPayload,
): Promise<GeminiAnalysisResult> {
  const systemInstruction = `You are a Principal Data Scientist & Executive Analytics Advisor.
Analyze the compact dataset schema summary and 5 sample rows strictly using actual column names.
CRITICAL SPEED & BREVITY RULES:
- Keep every rationale, justification, preprocessing tip, and business bullet crisp, punchy, and actionable (1–2 short sentences max).
- Include 3 analytical objectives, each with 3 ranked algorithms ordered 1, 2, 3 (rank 1 has isTopPick=true).
- For each algorithm provide 2 concise pros, 2 concise cons, trainingSpeed, idealUseCase, suitabilityScore (1-100), and 2-3 hyperparameterFocus items.
- Provide 4–5 statistical techniques and 3–4 assumptions/risks.`;

  const requestPayloadJson = buildCompactAnalysisPayload(payload);
  const userPrompt = `Analyze this dataset summary and return JSON:\n${requestPayloadJson}`;

  const candidateModels = ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  let lastError: unknown;
  const startTime = performance.now();

  for (const model of candidateModels) {
    for (let attempt = 0; attempt <= 1; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: userPrompt,
          config: buildConfigForModel(model, systemInstruction),
        });

        const rawText = response.text;
        if (!rawText) {
          throw new Error('Model returned an empty response.');
        }

        const advisory = parseGeminiJsonResponse(rawText);
        const latencyMs = Math.round(performance.now() - startTime);

        return {
          advisory,
          trace: {
            modelUsed: model,
            latencyMs,
            fromCache: false,
            completedAt: new Date().toISOString(),
            systemInstruction,
            requestPayloadJson: JSON.stringify(JSON.parse(requestPayloadJson), null, 2),
            rawResponseJson: JSON.stringify(advisory, null, 2),
          },
        };
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);

        const isModelNotFound =
          msg.includes('404') ||
          msg.includes('NOT_FOUND') ||
          msg.includes('no longer available');

        const isTransient =
          msg.includes('429') ||
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('timeout');

        if (isModelNotFound) {
          break;
        }

        if (attempt === 0 && isTransient) {
          await sleep(700);
          continue;
        }

        if (isTransient) {
          break;
        }

        throw err;
      }
    }
  }

  throw lastError;
}

async function generateChatAnswerServerSide(
  ai: GoogleGenAI,
  params: {
    question: string;
    payload: AnalyzeRequestPayload;
    advisory: AIAdvisoryReport | null;
    history: DatasetChatMessage[];
  },
): Promise<{ answer: string; latencyMs: number; modelUsed: string }> {
  const compactSchema = buildCompactAnalysisPayload(params.payload);
  const advisoryContext = params.advisory
    ? JSON.stringify({
        domain: params.advisory.datasetOverview.inferredDomain,
        objectives: params.advisory.analyticalObjectives.map((o) => ({
          title: o.title,
          target: o.targetVariable,
          topModel: o.rankedAlgorithms.find((r) => r.rank === 1)?.algorithmName,
        })),
      })
    : 'Not yet generated';

  const recentHistory = params.history
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'User' : 'Advisor'}: ${m.content}`)
    .join('\n');

  const systemInstruction = `You are an expert Data Science Advisor answering follow-up questions about a specific tabular dataset.
Reference exact column names from the dataset schema. Keep responses crisp, technical, and practical. If asked for Python code, provide clean scikit-learn/pandas starter code using exact column names.`;

  const prompt = `Dataset Schema Summary:\n${compactSchema}\n\nCurrent Advisory Context:\n${advisoryContext}\n\n${
    recentHistory ? `Recent Conversation:\n${recentHistory}\n\n` : ''
  }User Question: ${params.question}`;

  const candidateModels = ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  const startTime = performance.now();
  let lastError: unknown;

  for (const model of candidateModels) {
    try {
      const config: Record<string, unknown> = { systemInstruction };
      if (model === 'gemini-2.5-flash') {
        config.thinkingConfig = { thinkingBudget: 0 };
      } else if (model === 'gemini-4-hydrogen') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config,
      });

      const answer = (response.text || '').trim();
      if (!answer) {
        throw new Error('Empty response received.');
      }

      return {
        answer,
        latencyMs: Math.round(performance.now() - startTime),
        modelUsed: model,
      };
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('404') ||
        msg.includes('NOT_FOUND') ||
        msg.includes('no longer available') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE')
      ) {
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

function sendGeminiError(res: express.Response, err: unknown, fallbackLabel: string) {
  const message = err instanceof Error ? err.message : fallbackLabel;
  console.error('[Gemini API Error]:', message);

  if (
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('403')
  ) {
    res.status(403).json({
      error:
        'Gemini API authentication failed. Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and click Regenerate Analysis.',
    });
    return;
  }
  if (message.includes('503') || message.includes('UNAVAILABLE')) {
    res.status(503).json({
      error:
        'The Gemini AI service is temporarily experiencing high demand. Please click Regenerate Analysis in a few seconds.',
    });
    return;
  }
  res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req, res) => {
    const payload = req.body as AnalyzeRequestPayload | undefined;

    if (
      !payload ||
      typeof payload.fileName !== 'string' ||
      !Array.isArray(payload.columns) ||
      payload.columns.length === 0 ||
      typeof payload.rowCount !== 'number' ||
      payload.rowCount <= 0
    ) {
      res.status(400).json({
        error: 'Invalid dataset profile payload. Please upload a valid non-empty tabular dataset.',
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please check GEMINI_API_KEY in the Settings > Secrets panel.',
      });
      return;
    }

    try {
      const result = await generateAdvisoryServerSide(ai, payload);
      res.json(result);
    } catch (err: unknown) {
      sendGeminiError(res, err, 'Unable to complete Gemini analysis.');
    }
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as
      | {
          question?: string;
          payload?: AnalyzeRequestPayload;
          advisory?: AIAdvisoryReport | null;
          history?: DatasetChatMessage[];
        }
      | undefined;

    if (
      !body ||
      typeof body.question !== 'string' ||
      !body.question.trim() ||
      !body.payload ||
      !Array.isArray(body.payload.columns)
    ) {
      res.status(400).json({ error: 'Invalid chat request payload.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please check GEMINI_API_KEY in the Settings > Secrets panel.',
      });
      return;
    }

    try {
      const result = await generateChatAnswerServerSide(ai, {
        question: body.question.trim(),
        payload: body.payload,
        advisory: body.advisory ?? null,
        history: Array.isArray(body.history) ? body.history : [],
      });
      res.json(result);
    } catch (err: unknown) {
      sendGeminiError(res, err, 'Unable to answer question right now.');
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StrataML Advisor server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { AnalyzeRequestPayload, AIAdvisoryReport } from './shared/types.ts';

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
        inferredDomain: { type: Type.STRING, description: 'Business or scientific domain inferred from columns and sample rows.' },
        executiveSummary: { type: Type.STRING, description: 'Concise 2-3 sentence executive diagnosis of dataset structure, signal quality, and modeling potential.' },
        dataReadinessLevel: {
          type: Type.STRING,
          enum: ['Production-Ready', 'Moderate Cleaning Needed', 'Heavy Preprocessing Required'],
        },
        readinessRationale: { type: Type.STRING, description: 'Specific reasoning referencing missingness, duplicates, data types, and sample size.' },
      },
      required: ['inferredDomain', 'executiveSummary', 'dataReadinessLevel', 'readinessRationale'],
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
                isTopPick: { type: Type.BOOLEAN },
                fitSummary: { type: Type.STRING },
                technicalJustification: { type: Type.STRING },
                hyperparameterFocus: { type: Type.ARRAY, items: { type: Type.STRING } },
                interpretabilityLevel: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
              },
              required: [
                'rank',
                'algorithmName',
                'isTopPick',
                'fitSummary',
                'technicalJustification',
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

function buildAnalysisPrompt(payload: AnalyzeRequestPayload): string {
  const columnDescriptions = payload.columns.map((col) => {
    const base = {
      name: col.name,
      inferredType: col.inferredType,
      missingCount: col.missingCount,
      missingPct: Number(col.missingPct.toFixed(2)),
      uniqueCount: col.uniqueCount,
      nonMissingCount: col.nonMissingCount,
      sampleValues: col.sampleValues,
    };
    if (col.numericStats) {
      return { ...base, numericStats: col.numericStats };
    }
    if (col.dateStats) {
      return { ...base, dateStats: col.dateStats };
    }
    if (col.topValues) {
      return { ...base, topValues: col.topValues };
    }
    return base;
  });

  return JSON.stringify(
    {
      fileName: payload.fileName,
      datasetMetrics: {
        totalRows: payload.rowCount,
        totalColumns: payload.columnCount,
        duplicateRows: payload.duplicateRowCount,
        overallCompletenessPct: Number(payload.overallCompletenessPct.toFixed(2)),
      },
      columnProfiles: columnDescriptions,
      first15SampleRows: payload.sampleRows.slice(0, 15),
    },
    null,
    2,
  );
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateAdvisoryWithRetry(
  ai: GoogleGenAI,
  payload: AnalyzeRequestPayload,
  maxRetries = 2,
): Promise<AIAdvisoryReport> {
  const systemInstruction = `You are a Principal Data Scientist, Machine Learning Architect, and Executive Analytics Advisor.
Analyze the provided tabular dataset metadata summary (exact column schema, types, missingness, cardinality, summary statistics, and first 15 sample rows).
Every single recommendation MUST be strictly grounded in the actual column names, row count, data types, distributions, and domain signals observed in THIS specific dataset.
Do NOT invent column names that do not exist in the dataset.
Do NOT apply a generic boilerplate list of algorithms—choose and rank algorithms dynamically based on dataset size (n=${payload.rowCount}), feature count (p=${payload.columnCount}), mix of numeric/categorical/temporal features, cardinality, class/target characteristics, outliers, missingness, and interpretability needs.

Requirements for each section:
1. datasetOverview: Identify the exact domain, readiness level, and concrete rationale.
2. preprocessingPlan: Specify exact missing-value imputation strategies for columns with missing values (or note zero-missingness columns if none are missing and advise defensive pipeline imputation), outlier handling on specific numeric columns, categorical encoding methods matched to column cardinality (e.g., One-Hot vs Target/Frequency Encoding), scaling/normalization needs, and 3-5 domain-specific feature engineering ideas using actual column names.
3. analyticalObjectives: Identify 3 to 4 distinct, high-value analytical objectives (such as Supervised Classification, Regression, Clustering/Segmentation, Time-Series Forecasting, or Anomaly Detection where applicable). For each objective, explicitly map the exact targetVariable (or "Unsupervised (No Target)"), relevant predictorVariables from the dataset's actual columns, excludedColumns (e.g., IDs or data-leakage risks), evaluationMetrics, and 3-4 rankedAlgorithms ordered 1, 2, 3... where rank 1 has isTopPick=true and others have isTopPick=false. Provide deep technical justifications tied to this dataset's exact shape and features.
4. statisticalTechniques: Recommend 4-6 rigorous statistical tests and diagnostic methods (e.g., VIF multicollinearity, Chi-Square, ANOVA, Spearman/Pearson correlation, Shapiro-Wilk, PCA, seasonal decomposition, etc.) tied to specific columns in this dataset.
5. businessImpactAndRisks: Connect each objective to concrete real-world business applications, strategic decisions, and measurable KPIs, plus 4-5 critical data assumptions, limitations, bias/leakage risks, and mitigations.`;

  const userPrompt = `Analyze the following dataset profile and return a complete structured advisory report:\n\n${buildAnalysisPrompt(payload)}`;

  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  let lastError: unknown;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: advisoryResponseSchema,
          },
        });

        const rawText = response.text;
        if (!rawText) {
          throw new Error('Model returned an empty response.');
        }

        const parsed = JSON.parse(rawText) as AIAdvisoryReport;
        return parsed;
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes('429') ||
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('timeout');

        if (attempt < maxRetries && isTransient) {
          await sleep(800 * Math.pow(2, attempt));
          continue;
        }
        // If 503 UNAVAILABLE persists on primary model, break inner loop to try fallback model
        if (isTransient) {
          break;
        }
        throw err;
      }
    }
  }

  throw lastError;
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
          'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in the Settings > Secrets panel.',
      });
      return;
    }

    try {
      const advisory = await generateAdvisoryWithRetry(ai, payload);
      res.json({ advisory });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to analyze dataset with Gemini.';
      console.error('[POST /api/analyze] Error:', message);

      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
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
      res.status(500).json({
        error: `Analysis failed: ${message}`,
      });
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

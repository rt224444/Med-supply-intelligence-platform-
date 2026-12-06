import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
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

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      message: 'AI Decision Intelligence requires GEMINI_API_KEY to be configured in Settings > Secrets.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API permission denied. Please verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please retry shortly.',
    };
  }
  return {
    status: 500,
    message: raw || 'Failed to generate AI supply intelligence.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const { networkSnapshot } = req.body ?? {};
      if (!networkSnapshot) {
        res.status(400).json({ error: 'Missing networkSnapshot payload.' });
        return;
      }

      const ai = getAiClient();

      const prompt = `Analyze this live multi-facility hospital medicine supply-chain snapshot and produce executive Decision Intelligence.

Live Network Snapshot (JSON):
${JSON.stringify(networkSnapshot, null, 2)}

Requirements:
1. Explain WHY critical shortages are occurring (burn rate trend, active demand surge if >1.0x, isolated stock silos, or cold-chain/lead-time constraints).
2. Identify exactly which facilities and medicines are affected and the clinical/operational consequence.
3. Recommend concrete, prioritized supply-chain actions (specific facility-to-facility redistributions vs vendor purchase orders vs FEFO usage reallocation) citing exact quantities, transit hours, and expiry savings from the snapshot.
4. Keep prose crisp, authoritative, and clinical—no filler.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior hospital pharmacy supply-chain intelligence director. Base every metric, facility name, unit count, and day count strictly on the provided network snapshot.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 sentence summary of network vulnerability and immediate risk posture.',
              },
              networkRiskPosture: {
                type: Type.STRING,
                description: 'Short posture classification, e.g., Elevated Redistribution Priority or Critical Trauma Supply Risk.',
              },
              shortageInsights: {
                type: Type.ARRAY,
                description: 'Top 3 to 4 critical or elevated shortage explanations and action directives.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    medicineName: { type: Type.STRING },
                    facilityName: { type: Type.STRING },
                    severity: {
                      type: Type.STRING,
                      description: 'Must be one of: Critical, Elevated, Preventative',
                    },
                    rootCause: {
                      type: Type.STRING,
                      description: 'Why the shortage is happening (burn rate, surge, siloed inventory, lead time).',
                    },
                    clinicalImpact: {
                      type: Type.STRING,
                      description: 'Clinical risk if unaddressed.',
                    },
                    recommendedAction: {
                      type: Type.STRING,
                      description: 'Specific redistribution or procurement action with units and facility codes.',
                    },
                    expectedOutcome: {
                      type: Type.STRING,
                      description: 'Quantified improvement in days of supply or wastage prevented.',
                    },
                  },
                },
              },
              expiryMitigationSummary: {
                type: Type.STRING,
                description: 'Concrete plan to rescue expiring batches via FEFO or inter-facility transfer.',
              },
              procurementDirective: {
                type: Type.STRING,
                description: 'Summary of vendor POs needed where internal transfers cannot cover lead-time demand.',
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/ask', async (req, res) => {
    try {
      const { question, networkSnapshot, history } = req.body ?? {};
      if (!question || typeof question !== 'string') {
        res.status(400).json({ error: 'Question text is required.' });
        return;
      }

      const ai = getAiClient();
      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'Coordinator' : 'Advisor'}: ${m.content}`)
            .join('\n')
        : '';

      const prompt = `Network Supply Snapshot:
${JSON.stringify(networkSnapshot, null, 2)}

${recentHistory ? `Recent Conversation:\n${recentHistory}\n` : ''}Coordinator Question: ${question}

Answer directly with exact unit numbers, facility codes, days of supply, expiry risks, cold-chain constraints, and concrete next steps.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are MedAxis Decision Intelligence, an expert clinical pharmacy supply-chain advisor. Answer clearly in structured short paragraphs or concise bullet points using exact figures from the live snapshot. Never invent facilities or stock counts not in the snapshot.',
        },
      });

      res.json({
        answer: response.text ?? 'No analysis returned.',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MedAxis server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

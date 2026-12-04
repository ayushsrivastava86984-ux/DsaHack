import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

const HELP_LEVEL_INSTRUCTIONS: Record<number, string> = {
  1: 'HELP LEVEL 1 (Small Hint): Give only a concise conceptual nudge pointing toward the right invariant or bug area. Do NOT provide corrected code.',
  2: 'HELP LEVEL 2 (Explain the Concept): Clearly explain the core programming or DSA concept involved and why the mistake happens conceptually. Do NOT give away the full solution code.',
  3: 'HELP LEVEL 3 (Guide Debugging): Guide the student step-by-step on how to trace their failing code on an edge case or failing test input to spot where variables diverge.',
  4: 'HELP LEVEL 4 (Detailed Explanation): Provide a thorough, beginner-friendly explanation of the exact bug, the corrected logic/code pattern, edge cases, and time/space complexity.',
};

const ALLOWED_MODES = new Set([
  'general_chat',
  'hint',
  'explain_problem',
  'complexity',
  'line_by_line',
  'optimize',
  'generate_practice',
  'mistake_detective',
]);

const ALLOWED_LANGUAGES = new Set(['java', 'python', 'javascript', 'cpp', 'c']);

async function withTransientRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = Number((err as { status?: number })?.status || 0);
      const isTransient = status === 429 || status === 503 || status >= 500;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function mapGeminiHttpError(error: unknown): { status: number; code: string; error: string } {
  const errObj = error as { status?: number; message?: string };
  const rawStatus = Number(errObj?.status || 0);
  const message = error instanceof Error ? error.message : String(error);

  if (rawStatus === 400) {
    return { status: 400, code: 'INVALID_REQUEST', error: `Invalid AI request: ${message}` };
  }
  if (rawStatus === 401 || rawStatus === 403) {
    return {
      status: 403,
      code: 'AI_AUTH_ERROR',
      error: 'Gemini API authentication failed on server. Verify GEMINI_API_KEY configuration.',
    };
  }
  if (rawStatus === 404) {
    return { status: 404, code: 'MODEL_NOT_FOUND', error: `Configured Gemini model was not found: ${message}` };
  }
  if (rawStatus === 429) {
    return { status: 429, code: 'RATE_LIMITED', error: 'AI Mentor rate limit reached. Please try again shortly.' };
  }
  return { status: 502, code: 'GEMINI_ERROR', error: `AI Mentor request failed: ${message}` };
}

app.get('/api/health', (_req: Request, res: Response): void => {
  res.json({
    ok: true,
    aiConfigured: Boolean(createGeminiClient()),
  });
});

// AI DSA Mentor & Mistake Detective Endpoint
app.post('/api/gemini/mentor', async (req: Request, res: Response): Promise<void> => {
  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      success: false,
      code: 'AI_UNAVAILABLE',
      error:
        'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in server environment secrets to activate AI Mentor and Mistake Detective.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const requestedMode = clampString(body.mode, 40).trim() || 'general_chat';
  if (!ALLOWED_MODES.has(requestedMode)) {
    res.status(400).json({
      success: false,
      code: 'INVALID_MODE',
      error: 'Unsupported mentor mode requested.',
    });
    return;
  }

  const prompt = clampString(body.prompt, 4000);
  const problemTitle = clampString(body.problemTitle, 200) || 'Coding Problem';
  const problemTopic = clampString(body.problemTopic, 120);
  const problemDescription = clampString(body.problemDescription, 6000);
  const userCode = clampString(body.userCode, 15000);
  const rawLang = clampString(body.language, 40).toLowerCase().trim();
  const language = ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'python';
  const verdict = clampString(body.verdict, 60);
  const compileOutput = clampString(body.compileOutput, 3000);
  const stderr = clampString(body.stderr, 3000);
  const stdout = clampString(body.stdout, 2000);
  const failedCaseNumber =
    typeof body.failedCaseNumber === 'number' && Number.isFinite(body.failedCaseNumber)
      ? body.failedCaseNumber
      : null;
  const sampleSummary = clampString(body.sampleSummary, 3000);
  const rawLevel = Number(body.helpLevel);
  const helpLevel: 1 | 2 | 3 | 4 =
    rawLevel === 1 || rawLevel === 2 || rawLevel === 3 || rawLevel === 4 ? rawLevel : 1;

  try {
    if (requestedMode === 'mistake_detective') {
      const detectiveSystem = `You are DsaHack Mistake Detective, a precise coding coach analyzing a student's REAL failing code submission.
Ground every insight strictly in the submitted code, problem statement, and execution output provided. Do NOT invent test results that are not in the input.
${HELP_LEVEL_INSTRUCTIONS[helpLevel]}`;

      const detectivePrompt = `Analyze this failing submission:
Problem: ${problemTitle}${problemTopic ? ` (Topic: ${problemTopic})` : ''}
Problem Statement:
${problemDescription || 'Not provided'}

Language: ${language}
Verdict: ${verdict || 'Not yet executed'}
Failed Case #: ${failedCaseNumber ?? 'Not applicable'}
Compile Output:
${compileOutput || '(none)'}
Runtime Stderr:
${stderr || '(none)'}
Program Stdout:
${stdout || '(none)'}
Sample Test Summary:
${sampleSummary || '(none)'}

Student Submitted Code:
\`\`\`${language}
${userCode || '(empty)'}
\`\`\`

Provide structured Mistake Detective guidance tailored to Help Level ${helpLevel}.`;

      const response = await withTransientRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: detectivePrompt,
          config: {
            systemInstruction: detectiveSystem,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                errorExplanation: { type: Type.STRING },
                likelyReason: { type: Type.STRING },
                conceptInvolved: { type: Type.STRING },
                edgeCaseMissed: { type: Type.STRING },
                progressiveHint: { type: Type.STRING },
                recommendedRevision: { type: Type.STRING },
                similarPracticeTopic: { type: Type.STRING },
              },
              required: [
                'errorExplanation',
                'likelyReason',
                'conceptInvolved',
                'edgeCaseMissed',
                'progressiveHint',
                'recommendedRevision',
                'similarPracticeTopic',
              ],
            },
          },
        })
      );

      const rawJson = response.text;
      if (!rawJson) {
        res.status(502).json({
          success: false,
          code: 'EMPTY_AI_RESPONSE',
          error: 'Gemini returned an empty response for Mistake Detective.',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          success: false,
          code: 'MALFORMED_AI_RESPONSE',
          error: 'Gemini returned malformed JSON for Mistake Detective.',
        });
        return;
      }

      res.json({
        success: true,
        analysis: {
          helpLevel,
          ...parsed,
        },
      });
      return;
    }

    const systemInstruction = `You are "DsaHack AI Mentor", a friendly, beginner-accessible programming & DSA coach.
${HELP_LEVEL_INSTRUCTIONS[helpLevel]}
Support Java, Python, JavaScript, C++, and C cleanly.
Format responses with clear markdown headers and concise bullet points.`;

    let userPrompt = prompt || '';
    if (requestedMode === 'hint') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\nCurrent Code (${language}):\n${userCode || 'None'}\n\nProvide Help Level ${helpLevel} guidance for this problem.`;
    } else if (requestedMode === 'explain_problem') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\n\nExplain this problem simply for a beginner, highlight tricky edge cases, and clarify the core invariant.`;
    } else if (requestedMode === 'complexity') {
      userPrompt = `Problem: ${problemTitle}\nCode (${language}):\n${userCode}\n\nAnalyze the exact Time Complexity and Space Complexity of this code in Big-O notation, line by line, and explain if it can be optimized.`;
    } else if (requestedMode === 'line_by_line') {
      userPrompt = `Explain this ${language} code line by line clearly:\n\n${userCode}`;
    } else if (requestedMode === 'optimize') {
      userPrompt = `Here is my current solution in ${language} for ${problemTitle}:\n\n${userCode}\n\nHow can I optimize this solution's runtime and memory?`;
    } else if (requestedMode === 'generate_practice') {
      userPrompt = `Based on topic "${problemTopic || problemTitle}", suggest a targeted follow-up practice problem with Problem Title, Difficulty, Statement, 2 Examples, and Constraints.`;
    }

    if (!userPrompt.trim()) {
      res.status(400).json({
        success: false,
        code: 'INVALID_REQUEST',
        error: 'Prompt cannot be empty.',
      });
      return;
    }

    const response = await withTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
        },
      })
    );

    const reply = response.text;
    if (!reply) {
      res.status(502).json({
        success: false,
        code: 'EMPTY_AI_RESPONSE',
        error: 'Gemini returned an empty response.',
      });
      return;
    }

    res.json({ success: true, text: reply, helpLevel });
  } catch (error: unknown) {
    const mapped = mapGeminiHttpError(error);
    console.error('Gemini API call failed:', mapped.error);
    res.status(mapped.status).json({
      success: false,
      code: mapped.code,
      error: mapped.error,
    });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`DsaHack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

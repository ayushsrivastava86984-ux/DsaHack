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
  const mode = clampString(body.mode, 40) || 'general_chat';
  const prompt = clampString(body.prompt, 4000);
  const problemTitle = clampString(body.problemTitle, 200) || 'Coding Problem';
  const problemTopic = clampString(body.problemTopic, 120);
  const problemDescription = clampString(body.problemDescription, 6000);
  const userCode = clampString(body.userCode, 15000);
  const language = clampString(body.language, 40) || 'python';
  const verdict = clampString(body.verdict, 60);
  const compileOutput = clampString(body.compileOutput, 3000);
  const stderr = clampString(body.stderr, 3000);
  const stdout = clampString(body.stdout, 2000);
  const failedCaseNumber =
    typeof body.failedCaseNumber === 'number' ? body.failedCaseNumber : null;
  const sampleSummary = clampString(body.sampleSummary, 3000);
  const rawLevel = Number(body.helpLevel);
  const helpLevel: 1 | 2 | 3 | 4 =
    rawLevel === 1 || rawLevel === 2 || rawLevel === 3 || rawLevel === 4 ? rawLevel : 1;

  try {
    if (mode === 'mistake_detective') {
      const detectiveSystem = `You are DsaHack Mistake Detective, a precise coding coach analyzing a student's REAL failing code submission.
Ground every insight strictly in the submitted code, problem statement, and execution output provided. Do NOT invent test results that are not in the input.
${HELP_LEVEL_INSTRUCTIONS[helpLevel]}`;

      const detectivePrompt = `Analyze this failing submission:
Problem: ${problemTitle}${problemTopic ? ` (Topic: ${problemTopic})` : ''}
Problem Statement:
${problemDescription || 'Not provided'}

Language: ${language}
Verdict: ${verdict || 'Failed'}
Failed Case #: ${failedCaseNumber ?? 'Unknown'}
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

      const response = await ai.models.generateContent({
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
      });

      const rawJson = response.text;
      if (!rawJson) {
        res.status(502).json({
          success: false,
          code: 'EMPTY_AI_RESPONSE',
          error: 'Gemini returned an empty response for Mistake Detective.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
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
    if (mode === 'hint') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\nCurrent Code (${language}):\n${userCode || 'None'}\n\nProvide Help Level ${helpLevel} guidance for this problem.`;
    } else if (mode === 'explain_problem') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\n\nExplain this problem simply for a beginner, highlight tricky edge cases, and clarify the core invariant.`;
    } else if (mode === 'complexity') {
      userPrompt = `Problem: ${problemTitle}\nCode (${language}):\n${userCode}\n\nAnalyze the exact Time Complexity and Space Complexity of this code in Big-O notation, line by line, and explain if it can be optimized.`;
    } else if (mode === 'line_by_line') {
      userPrompt = `Explain this ${language} code line by line clearly:\n\n${userCode}`;
    } else if (mode === 'optimize') {
      userPrompt = `Here is my current solution in ${language} for ${problemTitle}:\n\n${userCode}\n\nHow can I optimize this solution's runtime and memory?`;
    } else if (mode === 'generate_practice') {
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

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        systemInstruction,
      },
    });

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
    const message = error instanceof Error ? error.message : String(error);
    console.error('Gemini API call failed:', message);
    res.status(502).json({
      success: false,
      code: 'GEMINI_ERROR',
      error: `AI Mentor request failed: ${message}`,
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

import { GoogleGenAI, Type } from '@google/genai';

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

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      success: false,
      code: 'AI_UNAVAILABLE',
      error:
        'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in environment secrets to activate AI Mentor and Mistake Detective.',
    });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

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
      const response = await withTransientRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Analyze this failing submission:
Problem: ${problemTitle}${problemTopic ? ` (Topic: ${problemTopic})` : ''}
Problem Statement: ${problemDescription || 'Not provided'}
Language: ${language}
Verdict: ${verdict || 'Not yet executed'}
Failed Case #: ${failedCaseNumber ?? 'Not applicable'}
Compile Output: ${compileOutput || '(none)'}
Runtime Stderr: ${stderr || '(none)'}
Program Stdout: ${stdout || '(none)'}
Sample Test Summary: ${sampleSummary || '(none)'}
Student Submitted Code:\n\`\`\`${language}\n${userCode || '(empty)'}\n\`\`\``,
          config: {
            systemInstruction: `You are DsaHack Mistake Detective. Analyze the real failing submission honestly. ${HELP_LEVEL_INSTRUCTIONS[helpLevel]}`,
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
        res.status(502).json({ success: false, code: 'EMPTY_AI_RESPONSE', error: 'Empty AI response' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          success: false,
          code: 'MALFORMED_AI_RESPONSE',
          error: 'Malformed AI JSON response',
        });
        return;
      }

      res.status(200).json({
        success: true,
        analysis: { helpLevel, ...parsed },
      });
      return;
    }

    let userPrompt = prompt || '';
    if (requestedMode === 'hint') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\nCode (${language}):\n${userCode || 'None'}\nProvide Help Level ${helpLevel} guidance.`;
    } else if (requestedMode === 'explain_problem') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\nExplain simply and list edge cases.`;
    } else if (requestedMode === 'complexity') {
      userPrompt = `Problem: ${problemTitle}\nCode (${language}):\n${userCode}\nAnalyze Time & Space Complexity.`;
    } else if (requestedMode === 'line_by_line') {
      userPrompt = `Explain this ${language} code line by line:\n\n${userCode}`;
    } else if (requestedMode === 'optimize') {
      userPrompt = `Optimize this ${language} solution for ${problemTitle}:\n\n${userCode}`;
    } else if (requestedMode === 'generate_practice') {
      userPrompt = `Generate a follow-up interview problem for topic "${problemTopic || problemTitle}".`;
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
          systemInstruction: `You are DsaHack AI Mentor. ${HELP_LEVEL_INSTRUCTIONS[helpLevel]}`,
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

    res.status(200).json({ success: true, text: reply, helpLevel });
  } catch (err: unknown) {
    const mapped = mapGeminiHttpError(err);
    res.status(mapped.status).json({
      success: false,
      code: mapped.code,
      error: mapped.error,
    });
  }
}

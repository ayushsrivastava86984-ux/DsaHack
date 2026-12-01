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
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this failing submission:
Problem: ${problemTitle}${problemTopic ? ` (Topic: ${problemTopic})` : ''}
Problem Statement: ${problemDescription || 'Not provided'}
Language: ${language}
Verdict: ${verdict || 'Failed'}
Failed Case #: ${failedCaseNumber ?? 'Unknown'}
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
      });

      const rawJson = response.text;
      if (!rawJson) {
        res.status(502).json({ success: false, error: 'Empty AI response' });
        return;
      }
      res.status(200).json({
        success: true,
        analysis: { helpLevel, ...JSON.parse(rawJson) },
      });
      return;
    }

    let userPrompt = prompt || '';
    if (mode === 'hint') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\nCode (${language}):\n${userCode || 'None'}\nProvide Help Level ${helpLevel} guidance.`;
    } else if (mode === 'explain_problem') {
      userPrompt = `Problem: ${problemTitle}\nDescription: ${problemDescription}\nExplain simply and list edge cases.`;
    } else if (mode === 'complexity') {
      userPrompt = `Problem: ${problemTitle}\nCode (${language}):\n${userCode}\nAnalyze Time & Space Complexity.`;
    } else if (mode === 'line_by_line') {
      userPrompt = `Explain this ${language} code line by line:\n\n${userCode}`;
    } else if (mode === 'optimize') {
      userPrompt = `Optimize this ${language} solution for ${problemTitle}:\n\n${userCode}`;
    } else if (mode === 'generate_practice') {
      userPrompt = `Generate a follow-up interview problem for topic "${problemTopic || problemTitle}".`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        systemInstruction: `You are DsaHack AI Mentor. ${HELP_LEVEL_INSTRUCTIONS[helpLevel]}`,
      },
    });

    res.status(200).json({ success: true, text: response.text || '', helpLevel });
  } catch (err: unknown) {
    res.status(502).json({
      success: false,
      code: 'GEMINI_ERROR',
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

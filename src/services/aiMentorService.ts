import { HelpLevel, Language, MistakeAnalysis, Problem } from '../types';
import { ExecutionResponse } from './executionService';

export interface MistakeDetectiveResponse {
  ok: boolean;
  unavailable?: boolean;
  error?: string;
  analysis?: MistakeAnalysis;
}

export interface MentorChatResponse {
  ok: boolean;
  unavailable?: boolean;
  error?: string;
  text?: string;
}

export async function requestMistakeDetective(params: {
  problem?: Problem;
  userCode: string;
  language: Language;
  executionResult?: ExecutionResponse;
  helpLevel: HelpLevel;
}): Promise<MistakeDetectiveResponse> {
  const { problem, userCode, language, executionResult, helpLevel } = params;
  const sampleSummary = (executionResult?.results || [])
    .slice(0, 3)
    .map(
      (r) =>
        `Case ${r.caseNumber} (${r.status}): input=${r.input} | expected=${r.expectedOutput || ''} | actual=${r.actualOutput}`
    )
    .join('\n');

  try {
    const res = await fetch('/api/gemini/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'mistake_detective',
        helpLevel,
        problemTitle: problem?.title || 'Code Review & Debugging',
        problemTopic: problem?.topic || 'General',
        problemDescription: problem?.description || '',
        userCode,
        language,
        verdict: executionResult?.verdict || 'Wrong Answer',
        compileOutput: executionResult?.compileOutput || '',
        stderr: executionResult?.stderr || '',
        stdout: executionResult?.stdout || '',
        failedCaseNumber: executionResult?.failedCaseNumber ?? null,
        sampleSummary,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        ok: false,
        unavailable: res.status === 503 || data?.code === 'AI_UNAVAILABLE',
        error:
          data?.error ||
          `Mistake Detective service returned HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      analysis: data.analysis as MistakeAnalysis,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      unavailable: true,
      error: `Unable to reach Mistake Detective API: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function requestMentorChat(params: {
  prompt: string;
  mode: string;
  problem?: Problem;
  userCode: string;
  language: Language;
  helpLevel: HelpLevel;
}): Promise<MentorChatResponse> {
  const { prompt, mode, problem, userCode, language, helpLevel } = params;
  try {
    const res = await fetch('/api/gemini/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        mode,
        helpLevel,
        problemTitle: problem?.title || 'General Coding Mentor',
        problemTopic: problem?.topic || 'General',
        problemDescription: problem?.description || '',
        userCode,
        language,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        ok: false,
        unavailable: res.status === 503 || data?.code === 'AI_UNAVAILABLE',
        error:
          data?.error ||
          `AI Mentor server returned HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      text: String(data.text || ''),
    };
  } catch (err: unknown) {
    return {
      ok: false,
      unavailable: true,
      error: `Unable to reach AI Mentor endpoint: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

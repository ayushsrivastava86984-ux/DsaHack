import { supabase } from '../lib/supabase';
import { Language, TestCase } from '../types';

export type ExecutionVerdict =
  | 'Accepted'
  | 'Executed'
  | 'Wrong Answer'
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Service Unavailable';

export interface SampleCaseResult {
  caseNumber: number;
  passed: boolean;
  input: string;
  expectedOutput?: string;
  actualOutput: string;
  stderr?: string;
  compileOutput?: string;
  runtimeMs?: number;
  memoryKb?: number;
  status: string;
}

export interface ExecutionResponse {
  mode: 'run' | 'submit';
  useCustomInput?: boolean;
  verdict: ExecutionVerdict;
  passedCount?: number;
  totalCount?: number;
  failedCaseNumber?: number | null;
  runtimeMs?: number;
  memoryKb?: number;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  results?: SampleCaseResult[];
  errorMessage?: string;
}

export interface ExecuteCodeParams {
  mode: 'run' | 'submit';
  problemId: string;
  language: Language;
  sourceCode: string;
  useCustomInput?: boolean;
  customInput?: string;
  sampleTestCases?: TestCase[];
}

/**
 * Executes code securely through the Supabase Edge Function (`judge0-execute`).
 * - Never calls Judge0 directly from the browser.
 * - Never contains or exposes Judge0 API keys.
 * - Never receives hidden test case inputs, expected outputs, or reference solutions.
 */
export async function executeCodeWithJudge0(
  params: ExecuteCodeParams
): Promise<ExecutionResponse> {
  const {
    mode,
    problemId,
    language,
    sourceCode,
    useCustomInput = false,
    customInput = '',
    sampleTestCases = [],
  } = params;

  if (!sourceCode.trim()) {
    return {
      mode,
      verdict: 'Compilation Error',
      compileOutput: 'Source code cannot be empty.',
      errorMessage: 'Please write code before executing.',
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke('judge0-execute', {
      body: {
        mode,
        problemId,
        language,
        sourceCode,
        useCustomInput: mode === 'run' ? useCustomInput : false,
        customInput: mode === 'run' && useCustomInput ? customInput : undefined,
        sampleTestCases:
          mode === 'run' && !useCustomInput
            ? sampleTestCases.slice(0, 5).map((tc) => ({
                input: tc.input,
                expectedOutput: tc.expectedOutput,
              }))
            : undefined,
      },
    });

    if (error) {
      const msg = error.message || 'Unable to reach Supabase Edge Function judge0-execute.';
      return {
        mode,
        verdict: 'Service Unavailable',
        errorMessage:
          `${msg} Ensure the Supabase Edge Function "judge0-execute" is deployed with JUDGE0_API_URL and JUDGE0_API_KEY configured as Supabase Secrets.`,
      };
    }

    if (data && typeof data === 'object' && 'error' in data && data.error) {
      return {
        mode,
        verdict: 'Service Unavailable',
        errorMessage: String(data.error),
      };
    }

    const payload = data as ExecutionResponse;
    return {
      mode: payload.mode || mode,
      useCustomInput: payload.useCustomInput,
      verdict: payload.verdict || 'Runtime Error',
      passedCount: payload.passedCount,
      totalCount: payload.totalCount,
      failedCaseNumber: payload.failedCaseNumber ?? null,
      runtimeMs: payload.runtimeMs,
      memoryKb: payload.memoryKb,
      stdout: payload.stdout,
      stderr: payload.stderr,
      compileOutput: payload.compileOutput,
      results: payload.results,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      mode,
      verdict: 'Service Unavailable',
      errorMessage: `Execution request failed: ${message}`,
    };
  }
}

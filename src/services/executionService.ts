import { ExecutionMode, Language, TestCase } from '../types';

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
  executionMode?: ExecutionMode;
  functionName?: string;
  useCustomInput?: boolean;
  customInput?: string;
  sampleTestCases?: TestCase[];
}

/**
 * Local execution fallback when no execution backend is connected.
 * Does not call any remote or external code execution APIs, or generate fake outputs.
 */
export async function executeCode(
  params: ExecuteCodeParams
): Promise<ExecutionResponse> {
  return {
    mode: params.mode,
    useCustomInput: params.mode === 'run' ? Boolean(params.useCustomInput) : false,
    verdict: 'Service Unavailable',
    errorMessage: 'Code execution is currently unavailable.',
  };
}

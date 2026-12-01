// Supabase Edge Function: judge0-execute
// Securely executes student code via Judge0 CE without exposing Judge0 API keys,
// hidden test cases, or reference solutions to the frontend client.
//
// Required Supabase Secrets:
//   JUDGE0_API_URL   (e.g. https://judge0-ce.p.rapidapi.com or self-hosted Judge0 URL)
//   JUDGE0_API_KEY   (RapidAPI key or X-Auth-Token for self-hosted Judge0)
//   JUDGE0_API_HOST  (optional, e.g. judge0-ce.p.rapidapi.com for RapidAPI)
//   ALLOWED_ORIGIN   (optional, e.g. https://dsahack.vercel.app)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

type SupportedLanguage = 'java' | 'python' | 'c' | 'cpp' | 'javascript';
type ExecutionMode = 'run' | 'submit';

interface SampleTestCase {
  input: string;
  expectedOutput: string;
}

interface ExecuteRequestBody {
  mode: ExecutionMode;
  problemId: string;
  language: SupportedLanguage;
  sourceCode: string;
  useCustomInput?: boolean;
  customInput?: string;
  sampleTestCases?: SampleTestCase[];
}

interface Judge0SubmissionResponse {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: {
    id: number;
    description: string;
  };
}

const DEFAULT_LANGUAGE_IDS: Record<SupportedLanguage, number> = {
  c: Number(Deno.env.get('JUDGE0_LANG_C') || 50),          // C (GCC 9.2.0)
  cpp: Number(Deno.env.get('JUDGE0_LANG_CPP') || 54),      // C++ (GCC 9.2.0)
  java: Number(Deno.env.get('JUDGE0_LANG_JAVA') || 62),    // Java (OpenJDK 13.0.1)
  javascript: Number(Deno.env.get('JUDGE0_LANG_JS') || 63),// JavaScript (Node.js 12.14.0)
  python: Number(Deno.env.get('JUDGE0_LANG_PY') || 71),    // Python (3.8.1)
};

const MAX_SOURCE_LENGTH = 65536; // 64 KB
const MAX_STDIN_LENGTH = 32768;  // 32 KB

function getCorsHeaders(req: Request): Record<string, string> {
  const allowedRaw = Deno.env.get('ALLOWED_ORIGIN')?.trim() || '';
  const allowedList = allowedRaw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const requestOrigin = req.headers.get('origin') || '';

  let originHeader = allowedList[0] || '';
  if (allowedList.length > 0) {
    if (requestOrigin && allowedList.includes(requestOrigin)) {
      originHeader = requestOrigin;
    }
  } else if (requestOrigin) {
    originHeader = requestOrigin;
  } else {
    originHeader = 'https://localhost';
  }

  return {
    'Access-Control-Allow-Origin': originHeader,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64: string | null | undefined): string {
  if (!b64) return '';
  try {
    const clean = b64.replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return b64;
  }
}

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function parseTestCasesFromRow(raw: unknown): SampleTestCase[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }

  const cases: SampleTestCase[] = [];
  for (const item of list) {
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const input = String(rec.input ?? rec.stdin ?? '').trim();
      const expectedOutput = String(rec.expectedOutput ?? rec.output ?? rec.stdout ?? '').trim();
      if (input || expectedOutput) {
        cases.push({ input, expectedOutput });
      }
    }
  }
  return cases;
}

async function runOnJudge0(
  language: SupportedLanguage,
  sourceCode: string,
  stdin: string
): Promise<{
  statusId: number;
  statusDescription: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  runtimeMs: number;
  memoryKb: number;
}> {
  const judge0Url = (Deno.env.get('JUDGE0_API_URL') || '').replace(/\/+$/, '');
  const judge0Key = Deno.env.get('JUDGE0_API_KEY') || '';
  const judge0Host = Deno.env.get('JUDGE0_API_HOST') || '';

  if (!judge0Url) {
    throw new Error('JUDGE0_API_URL secret is not configured in Supabase Edge Function.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (judge0Key) {
    if (judge0Host || judge0Url.includes('rapidapi.com')) {
      headers['X-RapidAPI-Key'] = judge0Key;
      headers['X-RapidAPI-Host'] = judge0Host || new URL(judge0Url).host;
    } else {
      headers['X-Auth-Token'] = judge0Key;
    }
  }

  const payload = {
    language_id: DEFAULT_LANGUAGE_IDS[language],
    source_code: encodeBase64Utf8(sourceCode),
    stdin: encodeBase64Utf8(stdin),
  };

  const response = await fetch(`${judge0Url}/submissions?base64_encoded=true&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Judge0 API error (${response.status}): ${errText || response.statusText}`);
  }

  const result = (await response.json()) as Judge0SubmissionResponse;

  return {
    statusId: result.status?.id ?? 0,
    statusDescription: result.status?.description ?? 'Unknown',
    stdout: decodeBase64Utf8(result.stdout),
    stderr: decodeBase64Utf8(result.stderr),
    compileOutput: decodeBase64Utf8(result.compile_output) || decodeBase64Utf8(result.message),
    runtimeMs: result.time ? Math.round(parseFloat(result.time) * 1000) : 0,
    memoryKb: result.memory ?? 0,
  };
}

function mapJudge0StatusToVerdict(statusId: number, statusDesc: string): string {
  if (statusId === 3) return 'Accepted';
  if (statusId === 4) return 'Wrong Answer';
  if (statusId === 5) return 'Time Limit Exceeded';
  if (statusId === 6) return 'Compilation Error';
  if (statusId >= 7 && statusId <= 12) return 'Runtime Error';
  return statusDesc || 'Runtime Error';
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = (await req.json()) as ExecuteRequestBody;
    const { mode, problemId, language, sourceCode, useCustomInput, customInput, sampleTestCases } = body;

    if (!mode || (mode !== 'run' && mode !== 'submit')) {
      return new Response(
        JSON.stringify({ error: 'Invalid execution mode. Expected "run" or "submit".' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!language || !(language in DEFAULT_LANGUAGE_IDS)) {
      return new Response(
        JSON.stringify({ error: 'Unsupported programming language.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
      return new Response(
        JSON.stringify({ error: 'Source code cannot be empty.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (sourceCode.length > MAX_SOURCE_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Source code exceeds 64 KB limit.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (customInput && customInput.length > MAX_STDIN_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Custom input exceeds 32 KB limit.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

    const supabaseAdmin = supabaseUrl && serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey)
      : null;

    // Resolve authenticated Supabase user if JWT is sent
    let authenticatedUserId: string | null = null;
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (jwt && jwt !== anonKey && supabaseAdmin) {
      const { data: userData } = await supabaseAdmin.auth.getUser(jwt);
      authenticatedUserId = userData?.user?.id ?? null;
    }

    // MODE 1: RUN (Custom Input or Public Sample Test Cases)
    if (mode === 'run') {
      if (useCustomInput) {
        const res = await runOnJudge0(language, sourceCode, customInput || '');
        const isCompileError = res.statusId === 6;
        const isRuntimeOrTle = res.statusId >= 5 && res.statusId !== 6;
        const verdict = isCompileError
          ? 'Compilation Error'
          : isRuntimeOrTle
          ? mapJudge0StatusToVerdict(res.statusId, res.statusDescription)
          : 'Executed';

        return new Response(
          JSON.stringify({
            mode: 'run',
            useCustomInput: true,
            verdict,
            stdout: res.stdout,
            stderr: res.stderr,
            compileOutput: res.compileOutput,
            runtimeMs: res.runtimeMs,
            memoryKb: res.memoryKb,
            results: [
              {
                caseNumber: 1,
                passed: !isCompileError && !isRuntimeOrTle,
                input: customInput || '',
                actualOutput: res.stdout,
                stderr: res.stderr,
                compileOutput: res.compileOutput,
                runtimeMs: res.runtimeMs,
                memoryKb: res.memoryKb,
                status: verdict,
              },
            ],
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Sample Test Cases (public examples only)
      let casesToRun: SampleTestCase[] = Array.isArray(sampleTestCases) ? sampleTestCases.slice(0, 5) : [];

      if (casesToRun.length === 0 && supabaseAdmin && problemId) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(problemId);
        const query = supabaseAdmin
          .from('problems')
          .select('examples')
          .eq('is_published', true);
        const { data: probRow } = isUuid
          ? await query.eq('id', problemId).maybeSingle()
          : await query.eq('problem_id', problemId).maybeSingle();
        if (probRow?.examples) {
          casesToRun = parseTestCasesFromRow(probRow.examples);
        } else {
          const progQuery = supabaseAdmin
            .from('programming_problems')
            .select('examples')
            .eq('is_published', true);
          const { data: progRow } = isUuid
            ? await progQuery.eq('id', problemId).maybeSingle()
            : await progQuery.eq('problem_id', problemId).maybeSingle();
          if (progRow?.examples) {
            casesToRun = parseTestCasesFromRow(progRow.examples);
          }
        }
      }

      if (casesToRun.length === 0) {
        casesToRun = [{ input: '', expectedOutput: '' }];
      }

      const caseResults = [];
      let totalRuntimeMs = 0;
      let peakMemoryKb = 0;
      let overallVerdict = 'Accepted';
      let passedCount = 0;
      let firstCompileOutput = '';
      let firstStderr = '';

      for (let i = 0; i < casesToRun.length; i++) {
        const tc = casesToRun[i];
        const res = await runOnJudge0(language, sourceCode, tc.input || '');
        totalRuntimeMs += res.runtimeMs;
        if (res.memoryKb > peakMemoryKb) peakMemoryKb = res.memoryKb;

        if (res.statusId === 6) {
          overallVerdict = 'Compilation Error';
          firstCompileOutput = res.compileOutput;
          caseResults.push({
            caseNumber: i + 1,
            passed: false,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            actualOutput: '',
            compileOutput: res.compileOutput,
            stderr: res.stderr,
            runtimeMs: res.runtimeMs,
            memoryKb: res.memoryKb,
            status: 'Compilation Error',
          });
          break;
        }

        if (res.statusId >= 5) {
          const status = mapJudge0StatusToVerdict(res.statusId, res.statusDescription);
          overallVerdict = status;
          if (!firstStderr && res.stderr) firstStderr = res.stderr;
          caseResults.push({
            caseNumber: i + 1,
            passed: false,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            actualOutput: res.stdout,
            stderr: res.stderr,
            runtimeMs: res.runtimeMs,
            memoryKb: res.memoryKb,
            status,
          });
          continue;
        }

        const expectedNorm = normalizeOutput(tc.expectedOutput || '');
        const actualNorm = normalizeOutput(res.stdout || '');
        const passed = expectedNorm === '' ? true : actualNorm === expectedNorm;

        if (passed) {
          passedCount++;
        } else if (overallVerdict === 'Accepted') {
          overallVerdict = 'Wrong Answer';
        }

        caseResults.push({
          caseNumber: i + 1,
          passed,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          actualOutput: res.stdout,
          stderr: res.stderr,
          runtimeMs: res.runtimeMs,
          memoryKb: res.memoryKb,
          status: passed ? 'Accepted' : 'Wrong Answer',
        });
      }

      return new Response(
        JSON.stringify({
          mode: 'run',
          useCustomInput: false,
          verdict: overallVerdict,
          passedCount,
          totalCount: casesToRun.length,
          runtimeMs: Math.round(totalRuntimeMs / Math.max(1, caseResults.length)),
          memoryKb: peakMemoryKb,
          compileOutput: firstCompileOutput,
          stderr: firstStderr,
          results: caseResults,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // MODE 2: SUBMIT (Private Hidden Test Cases — NEVER exposed to client)
    if (!supabaseAdmin) {
      return new Response(
        JSON.stringify({ error: 'Server database connection is not configured for private test evaluation.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(problemId);
    let hiddenCases: SampleTestCase[] = [];

    // 1. Check dedicated private table public.problem_hidden_tests if present
    const { data: hiddenTableRows } = await supabaseAdmin
      .from('problem_hidden_tests')
      .select('input, expected_output')
      .eq('problem_id', problemId);

    if (hiddenTableRows && hiddenTableRows.length > 0) {
      hiddenCases = (hiddenTableRows as Array<{ input?: unknown; expected_output?: unknown }>).map((r) => ({
        input: String(r.input ?? ''),
        expectedOutput: String(r.expected_output ?? ''),
      }));
    } else {
      // 2. Check problems or programming_problems row (hidden_test_cases or fallback to examples on server)
      const query = supabaseAdmin
        .from('problems')
        .select('id, examples')
        .eq('is_published', true);
      const { data: probRow } = isUuid
        ? await query.eq('id', problemId).maybeSingle()
        : await query.eq('problem_id', problemId).maybeSingle();

      // Also safely attempt reading hidden_test_cases column if it exists
      const hiddenColRes = isUuid
        ? await supabaseAdmin.from('problems').select('hidden_test_cases').eq('id', problemId).maybeSingle()
        : await supabaseAdmin.from('problems').select('hidden_test_cases').eq('problem_id', problemId).maybeSingle();

      const rawHidden = (hiddenColRes.data as Record<string, unknown> | null)?.hidden_test_cases;
      if (rawHidden) {
        hiddenCases = parseTestCasesFromRow(rawHidden);
      }

      if (hiddenCases.length === 0 && probRow?.examples) {
        hiddenCases = parseTestCasesFromRow(probRow.examples);
      }

      // 3. Fallback to programming_problems if not found in problems
      if (hiddenCases.length === 0) {
        const progQuery = supabaseAdmin
          .from('programming_problems')
          .select('hidden_test_cases, examples')
          .eq('is_published', true);
        const { data: progRow } = isUuid
          ? await progQuery.eq('id', problemId).maybeSingle()
          : await progQuery.eq('problem_id', problemId).maybeSingle();

        if (progRow?.hidden_test_cases) {
          hiddenCases = parseTestCasesFromRow(progRow.hidden_test_cases);
        }
        if (hiddenCases.length === 0 && progRow?.examples) {
          hiddenCases = parseTestCasesFromRow(progRow.examples);
        }
      }
    }

    if (hiddenCases.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No evaluation test cases found for this problem.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let passedCount = 0;
    let totalRuntimeMs = 0;
    let peakMemoryKb = 0;
    let finalVerdict = 'Accepted';
    let failedCaseNumber: number | null = null;
    let compileOutput = '';
    let stderr = '';

    for (let i = 0; i < hiddenCases.length; i++) {
      const tc = hiddenCases[i];
      const res = await runOnJudge0(language, sourceCode, tc.input || '');
      totalRuntimeMs += res.runtimeMs;
      if (res.memoryKb > peakMemoryKb) peakMemoryKb = res.memoryKb;

      if (res.statusId === 6) {
        finalVerdict = 'Compilation Error';
        failedCaseNumber = i + 1;
        compileOutput = res.compileOutput;
        break;
      }

      if (res.statusId >= 5) {
        finalVerdict = mapJudge0StatusToVerdict(res.statusId, res.statusDescription);
        failedCaseNumber = i + 1;
        stderr = res.stderr;
        break;
      }

      const expectedNorm = normalizeOutput(tc.expectedOutput || '');
      const actualNorm = normalizeOutput(res.stdout || '');
      if (expectedNorm !== '' && actualNorm !== expectedNorm) {
        finalVerdict = 'Wrong Answer';
        failedCaseNumber = i + 1;
        break;
      }

      passedCount++;
    }

    const avgRuntimeMs = Math.round(totalRuntimeMs / Math.max(1, passedCount || 1));

    // Persist submission record server-side if public.submissions table exists & user is authenticated
    if (authenticatedUserId) {
      try {
        await supabaseAdmin.from('submissions').insert([
          {
            user_id: authenticatedUserId,
            problem_id: problemId,
            language,
            code: sourceCode,
            status: finalVerdict,
            runtime_ms: avgRuntimeMs,
            memory_kb: peakMemoryKb,
            passed_count: passedCount,
            total_count: hiddenCases.length,
          },
        ]);
      } catch {
        // Table may not exist yet; ignore gracefully
      }
    }

    // NEVER return hidden test case inputs, expected outputs, or reference solutions!
    return new Response(
      JSON.stringify({
        mode: 'submit',
        verdict: finalVerdict,
        passedCount,
        totalCount: hiddenCases.length,
        failedCaseNumber,
        runtimeMs: avgRuntimeMs,
        memoryKb: peakMemoryKb,
        compileOutput,
        stderr,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Execution service error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

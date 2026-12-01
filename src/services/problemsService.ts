import { supabase } from '../lib/supabase';
import {
  Problem,
  Difficulty,
  Language,
  ContentType,
  ProgrammingLevel,
  ProblemExample,
  TestCase,
} from '../types';
import { inferProgrammingLevel } from '../data/programmingData';

const PUBLIC_PROBLEMS_BASE_SELECT =
  'id, problem_id, title, description, difficulty, topic, constraints, examples, hints, starter_code, is_published, created_at, updated_at';

const PUBLIC_PROBLEMS_EXTENDED_SELECT =
  'id, problem_id, title, description, difficulty, topic, section, language, constraints, examples, hints, starter_code, is_published, created_at, updated_at';

export interface SupabaseProblemRow {
  id: string;
  problem_id: string | number;
  title: string;
  description: string;
  difficulty: string;
  topic: unknown;
  section?: string | null;
  content_type?: string | null;
  language?: string | null;
  level?: string | null;
  input_format?: string | null;
  output_format?: string | null;
  constraints: unknown;
  examples: unknown;
  hints: unknown;
  starter_code: unknown;
  is_published: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export const SUPPORTED_LANGUAGES: Language[] = ['java', 'python', 'javascript', 'cpp', 'c'];

export const OFFICIAL_DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Hashing',
  'Two Pointers',
  'Sliding Window',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Binary Search',
  'Sorting',
  'Recursion',
  'Backtracking',
  'Trees',
  'Binary Search Trees',
  'Heaps',
  'Graphs',
  'Greedy Algorithms',
  'Dynamic Programming',
  'Tries',
  'Bit Manipulation',
] as const;

const DSA_PREFIXES = [
  'ARR-',
  'STR-',
  'LL-',
  'STK-',
  'QUE-',
  'HASH-',
  'BS-',
  'SORT-',
  'REC-',
  'BT-',
  'TREE-',
  'BST-',
  'HEAP-',
  'GRAPH-',
  'GREEDY-',
  'DP-',
  'TRIE-',
  'BIT-',
  'TP-',
  'SW-',
];

export function resolveLanguage(val: unknown): Language | undefined {
  if (!val) return undefined;
  const s = String(val).toLowerCase().trim();
  if (s === 'java') return 'java';
  if (s === 'python' || s === 'py' || s === 'python3') return 'python';
  if (s === 'javascript' || s === 'js' || s === 'node' || s === 'nodejs') return 'javascript';
  if (s === 'c++' || s === 'cpp') return 'cpp';
  if (s === 'c') return 'c';
  return undefined;
}

export function getLanguageQueryVariants(lang: Language): string[] {
  switch (lang) {
    case 'java':
      return ['java', 'Java', 'JAVA'];
    case 'python':
      return ['python', 'Python', 'PYTHON', 'py', 'PY', 'python3'];
    case 'c':
      return ['c', 'C'];
    case 'cpp':
      return ['cpp', 'CPP', 'Cpp', 'c++', 'C++'];
    case 'javascript':
      return ['javascript', 'JavaScript', 'JAVASCRIPT', 'js', 'JS', 'node', 'nodejs'];
  }
}

export function classifyProblemSection(
  row: SupabaseProblemRow,
  parsedTopics?: string[]
): {
  contentType: ContentType;
  language?: Language;
} {
  const safeTopics = Array.isArray(parsedTopics) ? parsedTopics : parseTopics(row.topic);

  // 1. Explicit `section` column on public.problems takes highest precedence
  if (row.section) {
    const rawSection = String(row.section).toLowerCase().trim();
    if (rawSection === 'programming') {
      const resolved =
        resolveLanguage(row.language) ||
        inferProgrammingLanguageFromId(row.problem_id) ||
        safeTopics.map(resolveLanguage).find((l): l is Language => Boolean(l));
      return {
        contentType: 'programming',
        language: resolved || 'java',
      };
    }
    if (rawSection === 'dsa') {
      return { contentType: 'dsa' };
    }
  }

  // 2. Explicit legacy `content_type` column if present
  if (row.content_type) {
    const rawType = String(row.content_type).toLowerCase().trim();
    if (rawType === 'programming' || rawType === 'language' || rawType === 'programming_language') {
      const resolved =
        resolveLanguage(row.language) ||
        inferProgrammingLanguageFromId(row.problem_id) ||
        safeTopics.map(resolveLanguage).find((l): l is Language => Boolean(l));
      return {
        contentType: 'programming',
        language: resolved || 'java',
      };
    }
    if (rawType === 'dsa') {
      return { contentType: 'dsa' };
    }
  }

  // 3. Explicit `language` column on public.problems
  const resolvedFromLangCol = resolveLanguage(row.language);
  if (resolvedFromLangCol) {
    return {
      contentType: 'programming',
      language: resolvedFromLangCol,
    };
  }

  // 4. Explicit Programming problem_id prefix
  const langFromPid = inferProgrammingLanguageFromId(row.problem_id);
  if (langFromPid) {
    return {
      contentType: 'programming',
      language: langFromPid,
    };
  }

  // 5. Explicit DSA problem_id prefixes
  const pid = String(row.problem_id || '').toUpperCase().trim();
  if (DSA_PREFIXES.some((pfx) => pid.startsWith(pfx) || pid.startsWith(pfx.replace(/-$/, '_')))) {
    return { contentType: 'dsa' };
  }

  // 6. Explicit language tag in topic metadata
  for (const t of safeTopics) {
    const lang = resolveLanguage(t);
    if (lang) {
      return {
        contentType: 'programming',
        language: lang,
      };
    }
  }

  return { contentType: 'dsa' };
}

function inferProgrammingLanguageFromId(problemId: string | number): Language | undefined {
  const pid = String(problemId || '').toUpperCase().trim();
  if (pid.startsWith('JAVA-') || pid.startsWith('JAVA_')) return 'java';
  if (pid.startsWith('PY-') || pid.startsWith('PY_') || pid.startsWith('PYTHON-') || pid.startsWith('PYTHON_')) return 'python';
  if (pid.startsWith('JS-') || pid.startsWith('JS_') || pid.startsWith('JAVASCRIPT-') || pid.startsWith('JAVASCRIPT_')) return 'javascript';
  if (pid.startsWith('CPP-') || pid.startsWith('CPP_') || pid.startsWith('CPLUSPLUS-') || pid.startsWith('CPLUSPLUS_')) return 'cpp';
  if ((pid.startsWith('C-') || pid.startsWith('C_')) && !pid.startsWith('CYC-') && !pid.startsWith('CYC_')) return 'c';
  return undefined;
}

export function generateDefaultDsaStarterCode(title: string, slug: string): Record<Language, string> {
  const camelName =
    slug
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
      .replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'solve';

  return {
    python: `# ${title}\nclass Solution:\n    def ${camelName}(self, nums: list[int], target: int = 0) -> list[int]:\n        # Write your code here\n        pass\n`,
    java: `// ${title}\nimport java.util.*;\n\nclass Solution {\n    public int[] ${camelName}(int[] nums, int target) {\n        // Write your code here\n        return new int[]{};\n    }\n}`,
    cpp: `// ${title}\n#include <vector>\n#include <iostream>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> ${camelName}(vector<int>& nums, int target) {\n        // Write your code here\n        return {};\n    }\n};`,
    c: `// ${title}\n#include <stdio.h>\n#include <stdlib.h>\n\nint* ${camelName}(int* nums, int numsSize, int target, int* returnSize) {\n    // Write your code here\n    *returnSize = 0;\n    return NULL;\n}`,
    javascript: `/**\n * ${title}\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar ${camelName} = function(nums, target) {\n    // Write your code here\n};`,
  };
}

export function generateDefaultProgrammingStarter(title: string, lang: Language): string {
  switch (lang) {
    case 'java':
      return `// ${title}\nimport java.util.Scanner;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java solution here\n    }\n}`;
    case 'python':
      return `# ${title}\ndef main():\n    # Write your Python solution here\n    pass\n\nif __name__ == "__main__":\n    main()\n`;
    case 'c':
      return `// ${title}\n#include <stdio.h>\n\nint main() {\n    // Write your C solution here\n    return 0;\n}`;
    case 'cpp':
      return `// ${title}\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ solution here\n    return 0;\n}`;
    case 'javascript':
      return `// ${title}\nconst fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\n// Write your JavaScript solution here\n`;
  }
}

export function parseTopics(raw: unknown): string[] {
  if (!raw) return ['Arrays'];
  let list: unknown[] = [];

  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        // Fall through
      }
    }
    if (list.length === 0 && trimmed) {
      list = trimmed
        .split(/[,;\n]+/)
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    }
  } else if (typeof raw === 'object' && raw !== null) {
    list = Object.values(raw as Record<string, unknown>);
  }

  const result = list
    .map((item) => String(item).trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);

  return result.length > 0 ? result : ['Arrays'];
}

export function cleanTopicName(s: string): string {
  let str = (s || '').toLowerCase().trim();
  if (!str) return '';
  if (str.includes('linked') && str.includes('list')) return 'linkedlist';
  if (str.includes('binary') && str.includes('search') && str.includes('tree')) return 'binarysearchtree';
  if (str === 'bst' || str === 'bsts') return 'binarysearchtree';
  if (str === 'searching' || str === 'binary search' || str === 'binarysearch') return 'binarysearch';
  if (str === 'two pointers' || str === 'twopointers') return 'twopointer';
  if (str === 'sliding window' || str === 'slidingwindow') return 'slidingwindow';
  if (str === 'conditions' || str === 'conditionals' || str === 'conditional statements') return 'condition';
  if (str === 'functions' || str === 'basic functions' || str === 'function' || str === 'methods') return 'function';
  if (str === 'input/output' || str === 'input and output' || str === 'input output' || str === 'io') return 'inputoutput';
  if (str === 'data types' || str === 'variables and data types') return 'datatype';
  if (str === 'pattern printing' || str === 'patterns') return 'pattern';
  if (str.includes('greedy')) return 'greedy';
  if (str === 'dp' || str.includes('dynamic programming')) return 'dynamicprogramming';
  str = str.replace(/s$/, '');
  return str.replace(/[^a-z0-9]/g, '');
}

export function matchesTopic(topics: string[], filterTopic: string): boolean {
  if (!filterTopic || filterTopic === 'All' || filterTopic === 'All Problems') {
    return true;
  }
  const exactFilter = filterTopic.toLowerCase().trim();
  if ((topics || []).some((t) => t.toLowerCase().trim() === exactFilter)) {
    return true;
  }
  const target = cleanTopicName(filterTopic);
  if (!target) return true;
  return (topics || []).some((t) => cleanTopicName(t) === target);
}

export function parseConstraints(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((c) => String(c).trim()).filter(Boolean);
  }
  if (raw && typeof raw === 'object') {
    const entries = Object.entries(raw as Record<string, unknown>);
    const result: string[] = [];
    for (const [key, val] of entries) {
      if (val !== undefined && val !== null && String(val).trim()) {
        const strVal = String(val).trim();
        if (key.toLowerCase() === 'input') result.push(`Input: ${strVal}`);
        else if (key.toLowerCase() === 'output') result.push(`Output: ${strVal}`);
        else result.push(strVal);
      }
    }
    if (result.length > 0) return result;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('{') && trimmed.endsWith('}'))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        return parseConstraints(parsed);
      } catch {
        // fallback
      }
    }
    return trimmed
      .split(/[;\n]+/)
      .map((c) => c.trim())
      .filter(Boolean);
  }
  return [];
}

export function parseExamples(raw: unknown): ProblemExample[] {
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

  const examples: ProblemExample[] = [];
  for (const item of list) {
    if (item && typeof item === 'object') {
      const ex = item as Record<string, unknown>;
      const input = String(ex.input ?? ex.stdin ?? '').trim();
      const output = String(ex.output ?? ex.expectedOutput ?? ex.stdout ?? '').trim();
      if (input || output) {
        examples.push({
          input,
          output,
          explanation: ex.explanation ? String(ex.explanation) : undefined,
        });
      }
    }
  }

  if (examples.length === 0) {
    examples.push({ input: 'Sample input', output: 'Sample output' });
  }
  return examples;
}

export function parseHints(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((h) =>
        typeof h === 'string' ? h : String((h as Record<string, unknown>)?.text || (h as Record<string, unknown>)?.hint || JSON.stringify(h))
      )
      .filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((h) => String(h)).filter(Boolean);
    } catch {
      return [raw.trim()];
    }
  }
  return [];
}

export function mapSupabaseProblemToModel(
  row: SupabaseProblemRow,
  fallbackIndex: number = 0
): Problem {
  const title = (row.title || 'Untitled Problem').trim();
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `problem-${fallbackIndex + 1}`;

  const diffRaw = String(row.difficulty || 'Easy').trim();
  let difficulty: Difficulty = 'Easy';
  if (/^med/i.test(diffRaw)) difficulty = 'Medium';
  else if (/^hard/i.test(diffRaw)) difficulty = 'Hard';

  const topics = parseTopics(row.topic);
  const { contentType, language } = classifyProblemSection(row, topics);

  // Strip raw language name from topics list if it's a programming problem and there's a specific topic
  const cleanedTopics =
    contentType === 'programming'
      ? topics.filter((t) => resolveLanguage(t) === undefined)
      : topics;
  const finalTopics = cleanedTopics.length > 0 ? cleanedTopics : topics;
  const primaryTopic = finalTopics[0] || (contentType === 'programming' ? 'Basics' : 'Arrays');

  const numericId =
    typeof row.problem_id === 'number'
      ? row.problem_id
      : parseInt(String(row.problem_id).replace(/\D+/g, ''), 10);
  const number = !isNaN(numericId) && numericId > 0 ? numericId : fallbackIndex + 1;

  // Build starterCode: programming questions use the target language's starter; DSA uses all 5
  let parsedStarterObj: Partial<Record<Language, string>> | null = null;
  let rawStarterText = '';

  if (typeof row.starter_code === 'string' && row.starter_code.trim()) {
    const trimmedStarter = row.starter_code.trim();
    if (trimmedStarter.startsWith('{') && trimmedStarter.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmedStarter);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          parsedStarterObj = {};
          for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            const normLang = resolveLanguage(k);
            if (normLang && typeof v === 'string' && v.trim()) {
              parsedStarterObj[normLang] = v;
            }
          }
        }
      } catch {
        rawStarterText = row.starter_code;
      }
    } else {
      rawStarterText = row.starter_code;
    }
  } else if (row.starter_code && typeof row.starter_code === 'object' && !Array.isArray(row.starter_code)) {
    parsedStarterObj = {};
    for (const [k, v] of Object.entries(row.starter_code as Record<string, unknown>)) {
      const normLang = resolveLanguage(k);
      if (normLang && typeof v === 'string' && v.trim()) {
        parsedStarterObj[normLang] = v;
      }
    }
  }

  let starterCode: Record<Language, string>;
  if (contentType === 'programming' && language) {
    starterCode = {
      java: '',
      python: '',
      c: '',
      cpp: '',
      javascript: '',
    };
    const langStarter = parsedStarterObj?.[language] || rawStarterText;
    starterCode[language] =
      langStarter && langStarter.trim()
        ? langStarter
        : generateDefaultProgrammingStarter(title, language);
  } else {
    const defaultStarters = generateDefaultDsaStarterCode(title, slug);
    starterCode = { ...defaultStarters };
    if (parsedStarterObj) {
      (['python', 'java', 'cpp', 'c', 'javascript'] as Language[]).forEach((lang) => {
        const codeForLang = parsedStarterObj?.[lang];
        if (codeForLang && codeForLang.trim()) {
          starterCode[lang] = codeForLang;
        }
      });
    } else if (rawStarterText.trim()) {
      starterCode.python = rawStarterText;
    }
  }

  const examples = parseExamples(row.examples);
  const constraints = parseConstraints(row.constraints);
  const hints = parseHints(row.hints);

  const testCases: TestCase[] = examples.map((ex) => ({
    input: ex.input,
    expectedOutput: ex.output,
  }));

  const rawRow = row as unknown as Record<string, unknown>;
  let inputFormat = typeof rawRow.input_format === 'string' ? rawRow.input_format.trim() : '';
  let outputFormat = typeof rawRow.output_format === 'string' ? rawRow.output_format.trim() : '';

  if (row.constraints && typeof row.constraints === 'object' && !Array.isArray(row.constraints)) {
    const cObj = row.constraints as Record<string, unknown>;
    if (!inputFormat && typeof cObj.input === 'string') inputFormat = cObj.input.trim();
    if (!outputFormat && typeof cObj.output === 'string') outputFormat = cObj.output.trim();
  }

  const filteredConstraints = constraints.filter((c) => {
    if (inputFormat && c === `Input: ${inputFormat}`) return false;
    if (outputFormat && c === `Output: ${outputFormat}`) return false;
    return true;
  });

  const levelRaw = String(row.level || '').trim();
  const level: ProgrammingLevel | undefined =
    contentType === 'programming'
      ? levelRaw === 'Basic' || levelRaw === 'Intermediate' || levelRaw === 'Advanced'
        ? levelRaw
        : inferProgrammingLevel(primaryTopic, language)
      : undefined;

  const languageTags: Language[] =
    contentType === 'programming' && language
      ? [language]
      : ['java', 'python', 'c', 'cpp', 'javascript'];

  return {
    id: row.id,
    problemId: String(row.problem_id || row.id),
    contentType,
    language,
    level,
    number,
    title,
    slug,
    difficulty,
    topic: primaryTopic,
    topics: finalTopics,
    languageTags,
    acceptance: '53.8%',
    description: row.description || 'No description provided.',
    inputFormat: inputFormat || undefined,
    outputFormat: outputFormat || undefined,
    examples,
    constraints:
      filteredConstraints.length > 0
        ? filteredConstraints
        : constraints.length > 0
        ? constraints
        : ['No constraints specified.'],
    hints,
    starterCode,
    testCases,
    companyTags:
      contentType === 'programming'
        ? [`${(language || 'core').toUpperCase()} Core`]
        : ['Google', 'Meta', 'Amazon'],
    isPublished: row.is_published === true,
  };
}

function isNetworkFetchError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message?: unknown }).message ?? '')
      : String(err ?? '');
  return /failed to fetch|networkerror|load failed|fetch failed|enotfound/i.test(msg);
}

function isMissingColumnError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code ?? '');
  const msg = String((err as { message?: unknown }).message ?? '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    /column .* does not exist|could not find the .* column/i.test(msg)
  );
}

function sanitizePostgrestValue(val: string): string {
  return val.replace(/[,()*%]/g, ' ').trim();
}

export function buildTopicFilterPatterns(topic: string): string[] {
  const clean = sanitizePostgrestValue(topic);
  if (!clean) return [];
  const patterns = new Set<string>([clean]);
  if (clean.endsWith('s') && clean.length > 3) {
    patterns.add(clean.slice(0, -1));
  }
  const lower = clean.toLowerCase();
  if (lower.includes('greedy')) patterns.add('Greedy');
  if (lower === 'binary search trees' || lower === 'bst') {
    patterns.add('Binary Search Tree');
    patterns.add('BST');
  }
  if (lower === 'dynamic programming') {
    patterns.add('DP');
  }
  return Array.from(patterns).filter(Boolean);
}

function sortProblemsDeterministic(list: Problem[]): Problem[] {
  return list.slice().sort((a, b) => {
    if (a.problemId && b.problemId && a.problemId !== b.problemId) {
      return a.problemId.localeCompare(b.problemId, undefined, { numeric: true, sensitivity: 'base' });
    }
    return a.number - b.number;
  });
}

/**
 * Fetch all published Programming + DSA problems from Supabase `public.problems`.
 * Single source of truth: no local cache, no mock fallback, no duplicate table.
 */
async function fetchAllPagedRows(
  buildPageQuery: (from: number, to: number) => any
): Promise<{ data: SupabaseProblemRow[]; error: any }> {
  const pageSize = 1000;
  const allRows: SupabaseProblemRow[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await buildPageQuery(offset, offset + pageSize - 1);
    if (error) {
      return { data: [], error };
    }
    const batch = Array.isArray(data) ? (data as unknown as SupabaseProblemRow[]) : [];
    allRows.push(...batch);
    if (batch.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return { data: allRows, error: null };
}

export async function fetchPublishedProblems(): Promise<{
  problems: Problem[];
  error: Error | null;
  schemaUpgradeNeeded?: boolean;
}> {
  const runExtended = () =>
    fetchAllPagedRows((from, to) =>
      supabase
        .from('problems')
        .select(PUBLIC_PROBLEMS_EXTENDED_SELECT)
        .eq('is_published', true)
        .order('problem_id', { ascending: true })
        .range(from, to)
    );

  const runBase = () =>
    fetchAllPagedRows((from, to) =>
      supabase
        .from('problems')
        .select(PUBLIC_PROBLEMS_BASE_SELECT)
        .eq('is_published', true)
        .order('problem_id', { ascending: true })
        .range(from, to)
    );

  try {
    let schemaUpgradeNeeded = false;
    let { data, error } = await runExtended();

    if (error && isMissingColumnError(error)) {
      schemaUpgradeNeeded = true;
      const baseRes = await runBase();
      data = baseRes.data;
      error = baseRes.error;
    }

    if (error && isNetworkFetchError(error)) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const retryRes = schemaUpgradeNeeded ? await runBase() : await runExtended();
      data = retryRes.data;
      error = retryRes.error;
    }

    if (error) {
      return {
        problems: [],
        error: new Error(
          isNetworkFetchError(error)
            ? 'Unable to connect to Supabase right now. Please check your internet connection or Supabase project status and click Retry.'
            : error.message || 'Database query error'
        ),
        schemaUpgradeNeeded,
      };
    }

    const mapped = data
      .filter((row) => row.is_published === true)
      .map((row, idx) => mapSupabaseProblemToModel(row, idx));

    return {
      problems: sortProblemsDeterministic(mapped),
      error: null,
      schemaUpgradeNeeded,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      problems: [],
      error: new Error(
        isNetworkFetchError(err)
          ? 'Unable to connect to Supabase right now. Please check your internet connection or Supabase project status and click Retry.'
          : message
      ),
    };
  }
}

/**
 * Fetch published Programming problems directly from `public.problems` filtered by
 * section = 'programming', language, and is_published = true.
 */
export async function fetchProgrammingProblems(options: {
  language: Language;
  topic?: string;
  difficulty?: Difficulty | 'All';
  level?: ProgrammingLevel | 'All';
}): Promise<{
  problems: Problem[];
  error: Error | null;
  schemaUpgradeNeeded?: boolean;
}> {
  const normalizedLang = resolveLanguage(options.language) || options.language;
  const langVariants = getLanguageQueryVariants(normalizedLang);
  const topicFilter = options.topic && options.topic !== 'All' ? options.topic : undefined;
  const diffFilter = options.difficulty && options.difficulty !== 'All' ? options.difficulty : undefined;
  const levelFilter = options.level && options.level !== 'All' ? options.level : undefined;

  const buildQuery = (useExtended: boolean, from: number, to: number) => {
    let q = supabase
      .from('problems')
      .select(useExtended ? PUBLIC_PROBLEMS_EXTENDED_SELECT : PUBLIC_PROBLEMS_BASE_SELECT)
      .eq('is_published', true);

    if (useExtended) {
      q = q.ilike('section', 'programming').in('language', langVariants);
    }

    if (diffFilter) {
      q = q.ilike('difficulty', diffFilter);
    }

    if (topicFilter) {
      const patterns = buildTopicFilterPatterns(topicFilter);
      if (patterns.length > 0) {
        q = q.or(patterns.map((p) => `topic.ilike.%${p}%`).join(','));
      }
    }

    return q.order('problem_id', { ascending: true }).range(from, to);
  };

  try {
    let schemaUpgradeNeeded = false;
    let { data, error } = await fetchAllPagedRows((from, to) => buildQuery(true, from, to));

    if (error && isMissingColumnError(error)) {
      schemaUpgradeNeeded = true;
      const baseRes = await fetchAllPagedRows((from, to) => buildQuery(false, from, to));
      data = baseRes.data;
      error = baseRes.error;
    }

    if (error) {
      return {
        problems: [],
        error: new Error(error.message || 'Failed to fetch Programming problems from Supabase'),
        schemaUpgradeNeeded,
      };
    }

    const mapped = data
      .filter((row) => row.is_published === true)
      .map((row, idx) => mapSupabaseProblemToModel(row, idx))
      .filter((p) => {
        if (p.contentType !== 'programming' || p.language !== normalizedLang) return false;
        if (topicFilter && !matchesTopic(p.topics || [p.topic], topicFilter)) return false;
        if (diffFilter && p.difficulty !== diffFilter) return false;
        if (levelFilter && p.level && p.level !== levelFilter) return false;
        return true;
      });

    return {
      problems: sortProblemsDeterministic(mapped),
      error: null,
      schemaUpgradeNeeded,
    };
  } catch (err) {
    return {
      problems: [],
      error: new Error(err instanceof Error ? err.message : String(err)),
    };
  }
}

/**
 * Fetch published DSA problems directly from `public.problems` filtered by
 * section = 'dsa' AND is_published = true (plus optional topic / difficulty).
 */
export async function fetchDsaProblems(options?: {
  topic?: string;
  difficulty?: Difficulty | 'All';
}): Promise<{
  problems: Problem[];
  error: Error | null;
  schemaUpgradeNeeded?: boolean;
}> {
  const topicFilter =
    options?.topic && options.topic !== 'All' && options.topic !== 'All Problems'
      ? options.topic
      : undefined;
  const diffFilter =
    options?.difficulty && options.difficulty !== 'All' ? options.difficulty : undefined;

  const buildQuery = (useExtended: boolean, from: number, to: number) => {
    let q = supabase
      .from('problems')
      .select(useExtended ? PUBLIC_PROBLEMS_EXTENDED_SELECT : PUBLIC_PROBLEMS_BASE_SELECT)
      .eq('is_published', true);

    if (useExtended) {
      q = q.ilike('section', 'dsa');
    }

    if (diffFilter) {
      q = q.ilike('difficulty', diffFilter);
    }

    if (topicFilter) {
      const patterns = buildTopicFilterPatterns(topicFilter);
      if (patterns.length > 0) {
        q = q.or(patterns.map((p) => `topic.ilike.%${p}%`).join(','));
      }
    }

    return q.order('problem_id', { ascending: true }).range(from, to);
  };

  try {
    let schemaUpgradeNeeded = false;
    let { data, error } = await fetchAllPagedRows((from, to) => buildQuery(true, from, to));

    if (error && isMissingColumnError(error)) {
      schemaUpgradeNeeded = true;
      const baseRes = await fetchAllPagedRows((from, to) => buildQuery(false, from, to));
      data = baseRes.data;
      error = baseRes.error;
    }

    if (error) {
      return {
        problems: [],
        error: new Error(error.message || 'Failed to fetch DSA problems from Supabase'),
        schemaUpgradeNeeded,
      };
    }

    const mapped = data
      .filter((row) => row.is_published === true)
      .map((row, idx) => mapSupabaseProblemToModel(row, idx))
      .filter((p) => {
        if (p.contentType !== 'dsa') return false;
        if (topicFilter && !matchesTopic(p.topics || [p.topic], topicFilter)) return false;
        if (diffFilter && p.difficulty !== diffFilter) return false;
        return true;
      });

    return {
      problems: sortProblemsDeterministic(mapped),
      error: null,
      schemaUpgradeNeeded,
    };
  } catch (err) {
    return {
      problems: [],
      error: new Error(err instanceof Error ? err.message : String(err)),
    };
  }
}

export async function fetchProblemByIdOrSlug(idOrProblemId: string): Promise<{
  problem: Problem | null;
  error: Error | null;
}> {
  const key = idOrProblemId.trim();
  if (!key) return { problem: null, error: null };

  const buildQuery = (useExtended: boolean) => {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    const q = supabase
      .from('problems')
      .select(useExtended ? PUBLIC_PROBLEMS_EXTENDED_SELECT : PUBLIC_PROBLEMS_BASE_SELECT)
      .eq('is_published', true);
    return (isUuid ? q.eq('id', key) : q.eq('problem_id', key)).limit(1);
  };

  try {
    let { data, error } = await buildQuery(true);
    if (error && isMissingColumnError(error)) {
      const baseRes = await buildQuery(false);
      data = baseRes.data as unknown as typeof data;
      error = baseRes.error;
    }

    if (error) {
      return { problem: null, error: new Error(error.message) };
    }
    if (data && data.length > 0) {
      return { problem: mapSupabaseProblemToModel(data[0] as unknown as SupabaseProblemRow), error: null };
    }
    return { problem: null, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { problem: null, error: new Error(message) };
  }
}

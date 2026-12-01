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
import { INITIAL_PROGRAMMING_PROBLEMS, inferProgrammingLevel } from '../data/programmingData';

const CUSTOM_PROBLEMS_STORAGE_KEY = 'dsahack_custom_problems_v1';
const DELETED_PROBLEM_IDS_STORAGE_KEY = 'dsahack_deleted_problem_ids_v1';

const PUBLIC_PROBLEMS_SELECT =
  'id, problem_id, title, description, difficulty, topic, constraints, examples, hints, starter_code, is_published, created_at, updated_at';

const PUBLIC_PROGRAMMING_PROBLEMS_SELECT =
  'id, problem_id, language, topic, level, title, difficulty, description, input_format, output_format, constraints, examples, hints, starter_code, is_published, created_at';

export interface SupabaseProblemRow {
  id: string;
  problem_id: string | number;
  title: string;
  description: string;
  difficulty: string;
  topic: unknown;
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
  'Two Pointers',
  'Sliding Window',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Hashing',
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

export function classifyProblemSection(
  row: SupabaseProblemRow,
  parsedTopics: string[]
): {
  contentType: ContentType;
  language?: Language;
} {
  const pid = String(row.problem_id || '').toUpperCase().trim();

  // 1. Explicit DSA prefixes always stay strictly in DSA
  if (DSA_PREFIXES.some((pfx) => pid.startsWith(pfx))) {
    return { contentType: 'dsa' };
  }

  // 2. Explicit Programming prefixes
  if (pid.startsWith('JAVA-')) return { contentType: 'programming', language: 'java' };
  if (pid.startsWith('PY-') || pid.startsWith('PYTHON-')) {
    return { contentType: 'programming', language: 'python' };
  }
  if (pid.startsWith('JS-') || pid.startsWith('JAVASCRIPT-')) {
    return { contentType: 'programming', language: 'javascript' };
  }
  if (pid.startsWith('CPP-') || pid.startsWith('CPLUSPLUS-')) {
    return { contentType: 'programming', language: 'cpp' };
  }
  if (pid.startsWith('C-') && !pid.startsWith('CYC-')) {
    return { contentType: 'programming', language: 'c' };
  }

  // 3. Explicit content_type column
  if (row.content_type) {
    const rawType = String(row.content_type).toLowerCase().trim();
    if (rawType === 'programming' || rawType === 'language' || rawType === 'programming_language') {
      const resolved =
        resolveLanguage(row.language) ||
        parsedTopics.map(resolveLanguage).find((l): l is Language => Boolean(l));
      return {
        contentType: 'programming',
        language: resolved || 'java',
      };
    }
    if (rawType === 'dsa') {
      return { contentType: 'dsa' };
    }
  }

  // 4. Direct language column
  const resolvedFromLangCol = resolveLanguage(row.language);
  if (resolvedFromLangCol) {
    return {
      contentType: 'programming',
      language: resolvedFromLangCol,
    };
  }

  // 5. Explicit language tag in topics
  for (const t of parsedTopics) {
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

export function parseExamples(raw: unknown, title: string): ProblemExample[] {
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
    if (title.toLowerCase().includes('two sum')) {
      examples.push({
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].',
      });
    } else {
      examples.push({ input: 'Sample input', output: 'Sample output' });
    }
  }
  return examples;
}

export function parseHints(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((h) =>
        typeof h === 'string' ? h : String((h as any)?.text || (h as any)?.hint || JSON.stringify(h))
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
  let starterCode: Record<Language, string>;
  if (contentType === 'programming' && language) {
    starterCode = {
      java: '',
      python: '',
      c: '',
      cpp: '',
      javascript: '',
    };
    if (typeof row.starter_code === 'string' && row.starter_code.trim()) {
      starterCode[language] = row.starter_code;
    } else if (row.starter_code && typeof row.starter_code === 'object') {
      const rawStarters = row.starter_code as Record<string, string>;
      starterCode[language] =
        rawStarters[language] && rawStarters[language].trim()
          ? rawStarters[language]
          : generateDefaultProgrammingStarter(title, language);
    } else {
      starterCode[language] = generateDefaultProgrammingStarter(title, language);
    }
  } else {
    const defaultStarters = generateDefaultDsaStarterCode(title, slug);
    starterCode = { ...defaultStarters };
    if (row.starter_code && typeof row.starter_code === 'object') {
      const rawStarters = row.starter_code as Record<string, string>;
      (['python', 'java', 'cpp', 'c', 'javascript'] as Language[]).forEach((lang) => {
        if (rawStarters[lang] && typeof rawStarters[lang] === 'string' && rawStarters[lang].trim()) {
          starterCode[lang] = rawStarters[lang];
        }
      });
    }
  }

  const examples = parseExamples(row.examples, title);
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
    companyTags: contentType === 'programming' ? [`${(language || 'core').toUpperCase()} Core`] : ['Google', 'Meta', 'Amazon'],
    isPublished: row.is_published !== false,
  };
}

// ==================== LOCAL ADMIN OVERLAY STORE ====================

function readCustomProblemsStore(): Problem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PROBLEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Problem[]) : [];
  } catch {
    return [];
  }
}

function writeCustomProblemsStore(list: Problem[]): void {
  try {
    localStorage.setItem(CUSTOM_PROBLEMS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function readDeletedIds(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_PROBLEM_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function writeDeletedIds(ids: string[]): void {
  try {
    localStorage.setItem(DELETED_PROBLEM_IDS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveProblemToLocalAdminStore(problem: Problem): void {
  const current = readCustomProblemsStore();
  const idx = current.findIndex(
    (p) => p.id === problem.id || (problem.problemId && p.problemId === problem.problemId)
  );
  if (idx >= 0) {
    current[idx] = problem;
  } else {
    current.unshift(problem);
  }
  writeCustomProblemsStore(current);

  const deleted = readDeletedIds().filter((d) => d !== problem.id && d !== problem.problemId);
  writeDeletedIds(deleted);
}

export async function deleteProblemInAdminStore(problem: Problem): Promise<{ supabaseDeleted: boolean }> {
  const current = readCustomProblemsStore().filter(
    (p) => p.id !== problem.id && p.problemId !== problem.problemId
  );
  writeCustomProblemsStore(current);

  const deleted = new Set(readDeletedIds());
  deleted.add(problem.id);
  if (problem.problemId) deleted.add(problem.problemId);
  writeDeletedIds(Array.from(deleted));

  let supabaseDeleted = false;
  try {
    if (problem.contentType === 'programming') {
      const { error } = await supabase.from('programming_problems').delete().eq('id', problem.id);
      if (!error) supabaseDeleted = true;
    } else {
      const { error } = await supabase.from('problems').delete().eq('id', problem.id);
      if (!error) supabaseDeleted = true;
    }
  } catch {
    // Graceful fallback: hidden locally
  }
  return { supabaseDeleted };
}

export interface CreateProblemInput {
  contentType: 'dsa' | 'programming';
  dsaTopic?: string;
  language?: Language;
  programmingTopic?: string;
  level?: ProgrammingLevel;
  problemId: string;
  title: string;
  difficulty: Difficulty;
  description: string;
  inputFormat?: string;
  outputFormat?: string;
  constraints: string[];
  examples: ProblemExample[];
  hiddenTestCases?: TestCase[];
  hints: string[];
  starterCode?: Partial<Record<Language, string>>;
  isPublished?: boolean;
}

export async function insertProblemToSupabase(input: CreateProblemInput): Promise<{
  success: boolean;
  problem?: Problem;
  error?: string;
  sqlSnippet?: string;
  jsonRow?: string;
  rlsBlocked?: boolean;
}> {
  const isProgramming = input.contentType === 'programming';
  const targetLang: Language = input.language || 'java';
  const primaryTopic = isProgramming
    ? input.programmingTopic || 'Basics'
    : input.dsaTopic || 'Arrays';

  const slug =
    input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'custom-problem';

  const starterCode: Record<Language, string> = isProgramming
    ? {
        java: '',
        python: '',
        c: '',
        cpp: '',
        javascript: '',
        [targetLang]:
          input.starterCode?.[targetLang]?.trim() ||
          generateDefaultProgrammingStarter(input.title, targetLang),
      }
    : {
        ...generateDefaultDsaStarterCode(input.title, slug),
        ...(input.starterCode || {}),
      };

  const level: ProgrammingLevel | undefined = isProgramming
    ? input.level || inferProgrammingLevel(primaryTopic, targetLang)
    : undefined;

  const localModel: Problem = {
    id: `local-${isProgramming ? targetLang : 'dsa'}-${Date.now()}`,
    problemId: input.problemId.trim(),
    contentType: isProgramming ? 'programming' : 'dsa',
    language: isProgramming ? targetLang : undefined,
    level,
    number: parseInt(input.problemId.replace(/\D+/g, ''), 10) || 999,
    title: input.title.trim(),
    slug,
    difficulty: input.difficulty,
    topic: primaryTopic,
    topics: [primaryTopic],
    languageTags: isProgramming ? [targetLang] : ['java', 'python', 'c', 'cpp', 'javascript'],
    acceptance: '100%',
    description: input.description.trim(),
    inputFormat: input.inputFormat?.trim() || undefined,
    outputFormat: input.outputFormat?.trim() || undefined,
    examples: input.examples,
    constraints: input.constraints,
    hints: input.hints,
    starterCode,
    testCases: input.examples.map((ex) => ({ input: ex.input, expectedOutput: ex.output })),
    companyTags: isProgramming ? [`${targetLang.toUpperCase()} Core`] : ['DsaHack Community'],
    isPublished: input.isPublished !== false,
  };

  if (isProgramming) {
    const progRow = {
      problem_id: input.problemId.trim(),
      language: targetLang,
      topic: primaryTopic,
      level: level || 'Basic',
      title: input.title.trim(),
      difficulty: input.difficulty,
      description: input.description.trim(),
      input_format: input.inputFormat?.trim() || null,
      output_format: input.outputFormat?.trim() || null,
      constraints: input.constraints,
      examples: input.examples,
      hints: input.hints,
      starter_code: starterCode[targetLang],
      hidden_test_cases: input.hiddenTestCases || [],
      is_published: input.isPublished !== false,
    };

    const sqlInsert = `INSERT INTO public.programming_problems (problem_id, language, topic, level, title, difficulty, description, input_format, output_format, constraints, examples, hints, starter_code, hidden_test_cases, is_published)
VALUES (
  '${progRow.problem_id.replace(/'/g, "''")}',
  '${targetLang}',
  '${primaryTopic.replace(/'/g, "''")}',
  '${progRow.level}',
  '${progRow.title.replace(/'/g, "''")}',
  '${progRow.difficulty}',
  '${progRow.description.replace(/'/g, "''")}',
  ${progRow.input_format ? `'${progRow.input_format.replace(/'/g, "''")}'` : 'NULL'},
  ${progRow.output_format ? `'${progRow.output_format.replace(/'/g, "''")}'` : 'NULL'},
  '${JSON.stringify(progRow.constraints).replace(/'/g, "''")}'::jsonb,
  '${JSON.stringify(progRow.examples).replace(/'/g, "''")}'::jsonb,
  '${JSON.stringify(progRow.hints).replace(/'/g, "''")}'::jsonb,
  '${progRow.starter_code.replace(/'/g, "''")}',
  '${JSON.stringify(progRow.hidden_test_cases).replace(/'/g, "''")}'::jsonb,
  ${progRow.is_published ? 'true' : 'false'}
);`;

    const jsonRow = JSON.stringify(progRow, null, 2);

    try {
      const { data, error } = await supabase
        .from('programming_problems')
        .insert([progRow])
        .select(PUBLIC_PROGRAMMING_PROBLEMS_SELECT);

      if (!error && data && data.length > 0) {
        const mapped = mapSupabaseProblemToModel({
          ...(data[0] as unknown as SupabaseProblemRow),
          content_type: 'programming',
        });
        saveProblemToLocalAdminStore(mapped);
        return { success: true, problem: mapped, sqlSnippet: sqlInsert, jsonRow };
      }

      // Fallback: save locally so admin sees it immediately & offer SQL
      saveProblemToLocalAdminStore(localModel);
      return {
        success: false,
        rlsBlocked: true,
        problem: localModel,
        error: error?.message || 'Saved locally (programming_problems table/RLS pending).',
        sqlSnippet: sqlInsert,
        jsonRow,
      };
    } catch {
      saveProblemToLocalAdminStore(localModel);
      return {
        success: false,
        rlsBlocked: true,
        problem: localModel,
        sqlSnippet: sqlInsert,
        jsonRow,
      };
    }
  }

  // DSA problem insertion into public.problems
  const payload: Record<string, unknown> = {
    problem_id: input.problemId.trim(),
    title: input.title.trim(),
    description: input.description.trim(),
    difficulty: input.difficulty,
    topic: JSON.stringify([primaryTopic]),
    constraints: JSON.stringify(input.constraints),
    examples: input.examples,
    hints: input.hints,
    starter_code: starterCode,
    is_published: input.isPublished !== false,
  };

  const jsonForTableEditor = JSON.stringify(payload, null, 2);
  const sqlInsert = `INSERT INTO public.problems (problem_id, title, description, difficulty, topic, constraints, examples, hints, starter_code, is_published)
VALUES (
  '${input.problemId.replace(/'/g, "''")}',
  '${input.title.replace(/'/g, "''")}',
  '${input.description.replace(/'/g, "''")}',
  '${input.difficulty}',
  '${JSON.stringify([primaryTopic]).replace(/'/g, "''")}',
  '${JSON.stringify(input.constraints).replace(/'/g, "''")}',
  '${JSON.stringify(input.examples).replace(/'/g, "''")}'::jsonb,
  '${JSON.stringify(input.hints).replace(/'/g, "''")}'::jsonb,
  '${JSON.stringify(starterCode).replace(/'/g, "''")}'::jsonb,
  ${input.isPublished !== false ? 'true' : 'false'}
);`;

  try {
    const insertResult = await supabase
      .from('problems')
      .insert([payload])
      .select(PUBLIC_PROBLEMS_SELECT);

    if (insertResult.error) {
      saveProblemToLocalAdminStore(localModel);
      return {
        success: false,
        error: insertResult.error.message,
        rlsBlocked: true,
        problem: localModel,
        sqlSnippet: sqlInsert,
        jsonRow: jsonForTableEditor,
      };
    }

    if (insertResult.data && insertResult.data.length > 0) {
      const created = mapSupabaseProblemToModel(insertResult.data[0] as SupabaseProblemRow);
      if (input.hiddenTestCases && input.hiddenTestCases.length > 0) {
        try {
          await supabase.from('problem_hidden_tests').insert(
            input.hiddenTestCases.map((tc) => ({
              problem_id: created.id,
              input: tc.input,
              expected_output: tc.expectedOutput,
            }))
          );
        } catch {
          // ignore if RLS blocks hidden tests insert
        }
      }
      saveProblemToLocalAdminStore(created);
      return {
        success: true,
        problem: created,
        sqlSnippet: sqlInsert,
        jsonRow: jsonForTableEditor,
      };
    }

    saveProblemToLocalAdminStore(localModel);
    return {
      success: false,
      rlsBlocked: true,
      problem: localModel,
      sqlSnippet: sqlInsert,
      jsonRow: jsonForTableEditor,
    };
  } catch (err) {
    saveProblemToLocalAdminStore(localModel);
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      rlsBlocked: true,
      problem: localModel,
      error: msg,
      sqlSnippet: sqlInsert,
      jsonRow: jsonForTableEditor,
    };
  }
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

export async function fetchPublishedProblems(): Promise<{
  problems: Problem[];
  error: Error | null;
}> {
  const runDsaQuery = () =>
    supabase
      .from('problems')
      .select(PUBLIC_PROBLEMS_SELECT)
      .eq('is_published', true)
      .range(0, 999);

  try {
    let { data, error } = await runDsaQuery();

    if (error && isNetworkFetchError(error)) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const retryRes = await runDsaQuery();
      data = retryRes.data;
      error = retryRes.error;
    }

    if (error) {
      if (isNetworkFetchError(error)) {
        return {
          problems: mergeProblemsWithLocal([]),
          error: new Error(
            'Unable to connect to Supabase right now. Please check your internet connection or Supabase project status and click Retry.'
          ),
        };
      }
      return { problems: mergeProblemsWithLocal([]), error: new Error(error.message || 'Database query error') };
    }

    const dsaMapped = Array.isArray(data)
      ? (data as SupabaseProblemRow[]).map((row, idx) => mapSupabaseProblemToModel(row, idx))
      : [];

    // Best-effort fetch from dedicated programming_problems table if created
    let progMapped: Problem[] = [];
    try {
      const progRes = await supabase
        .from('programming_problems')
        .select(PUBLIC_PROGRAMMING_PROBLEMS_SELECT)
        .eq('is_published', true)
        .range(0, 999);

      if (!progRes.error && Array.isArray(progRes.data)) {
        progMapped = (progRes.data as unknown as SupabaseProblemRow[]).map((row, idx) =>
          mapSupabaseProblemToModel({ ...row, content_type: 'programming' }, idx)
        );
      }
    } catch {
      // Table optional; fallback to INITIAL_PROGRAMMING_PROBLEMS + local admin store
    }

    const merged = mergeProblemsWithLocal([...dsaMapped, ...progMapped]);

    merged.sort((a, b) => {
      if (a.problemId && b.problemId && a.problemId !== b.problemId) {
        return a.problemId.localeCompare(b.problemId, undefined, { numeric: true, sensitivity: 'base' });
      }
      return a.number - b.number;
    });

    return { problems: merged, error: null };
  } catch (err) {
    const fallback = mergeProblemsWithLocal([]);
    if (isNetworkFetchError(err)) {
      return {
        problems: fallback,
        error: new Error(
          'Unable to connect to Supabase right now. Please check your internet connection or Supabase project status and click Retry.'
        ),
      };
    }
    const message = err instanceof Error ? err.message : String(err);
    return { problems: fallback, error: new Error(message) };
  }
}

function mergeProblemsWithLocal(remoteProblems: Problem[]): Problem[] {
  const deletedSet = new Set(readDeletedIds());
  const byKey = new Map<string, Problem>();

  // 1. Seed built-in Programming problems (all 5 languages)
  for (const p of INITIAL_PROGRAMMING_PROBLEMS) {
    const key = p.problemId || p.id;
    if (!deletedSet.has(p.id) && !deletedSet.has(key)) {
      byKey.set(key, p);
    }
  }

  // 2. Overlay remote Supabase problems (DSA + optional programming_problems)
  for (const p of remoteProblems) {
    const key = p.problemId || p.id;
    if (!deletedSet.has(p.id) && !deletedSet.has(key)) {
      byKey.set(key, p);
    }
  }

  // 3. Overlay local admin additions / edits
  for (const p of readCustomProblemsStore()) {
    const key = p.problemId || p.id;
    if (!deletedSet.has(p.id) && !deletedSet.has(key) && p.isPublished !== false) {
      byKey.set(key, p);
    }
  }

  return Array.from(byKey.values());
}

export async function fetchProblemByIdOrSlug(idOrProblemId: string): Promise<{
  problem: Problem | null;
  error: Error | null;
}> {
  const key = idOrProblemId.trim();

  // Check local admin store & INITIAL_PROGRAMMING_PROBLEMS first if it's a programming problem
  const localHit =
    readCustomProblemsStore().find((p) => p.id === key || p.problemId === key || p.slug === key) ||
    INITIAL_PROGRAMMING_PROBLEMS.find((p) => p.id === key || p.problemId === key || p.slug === key);

  if (localHit) {
    return { problem: localHit, error: null };
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    let query = supabase.from('problems').select(PUBLIC_PROBLEMS_SELECT).eq('is_published', true);
    query = isUuid ? query.eq('id', key) : query.eq('problem_id', key);

    const { data, error } = await query.limit(1);
    if (error) {
      return { problem: null, error: new Error(error.message) };
    }
    if (data && data.length > 0) {
      return { problem: mapSupabaseProblemToModel(data[0] as SupabaseProblemRow), error: null };
    }
    return { problem: null, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { problem: null, error: new Error(message) };
  }
}

import { VisualConceptCategory, VisualLabPreset } from '../types';

const CUSTOM_VISUAL_STORAGE_KEY = 'dsahack_admin_visual_examples_v1';

export const VISUAL_CATEGORIES: {
  id: VisualConceptCategory;
  label: string;
  shortDesc: string;
  accent: string;
}[] = [
  { id: 'variables', label: 'Variables & Memory', shortDesc: 'Memory bindings & swaps', accent: '#FFF0B3' },
  { id: 'conditionals', label: 'If-Else Conditions', shortDesc: 'Branch selection flow', accent: '#D8EEDC' },
  { id: 'loops', label: 'For / While Loops', shortDesc: 'Iteration & accumulators', accent: '#F4A6C1' },
  { id: 'arrays', label: 'Arrays & Traversal', shortDesc: 'Index-by-index scanning', accent: '#FFF0B3' },
  { id: 'sorting', label: 'Sorting Algorithms', shortDesc: 'Bubble & Selection swaps', accent: '#F4A6C1' },
  { id: 'searching', label: 'Searching Algorithms', shortDesc: 'Linear & Binary Search', accent: '#D8EEDC' },
  { id: 'recursion', label: 'Recursion & Call Stack', shortDesc: 'Stack frames & returns', accent: '#FFF0B3' },
  { id: 'stack', label: 'Stack (LIFO)', shortDesc: 'Push, Pop & Peek state', accent: '#F4A6C1' },
  { id: 'queue', label: 'Queue (FIFO)', shortDesc: 'Enqueue, Dequeue & Front', accent: '#D8EEDC' },
];

export const DEFAULT_VISUAL_PRESETS: VisualLabPreset[] = [
  {
    id: 'vis-variables-swap',
    category: 'variables',
    title: 'Variable Assignment & Temp Swap',
    subtitle: 'Watch values update inside memory boxes step by step.',
    language: 'python',
    code: `a = 10
b = 25
temp = a
a = b
b = temp
total = a + b
print(a, b, total)`,
    defaultParams: { a: '10', b: '25' },
    paramLabels: { a: 'Initial a', b: 'Initial b' },
    isPublished: true,
  },
  {
    id: 'vis-if-else-grade',
    category: 'conditionals',
    title: 'If-Else Eligibility & Grading',
    subtitle: 'See which branch condition evaluates true and which lines are skipped.',
    language: 'javascript',
    code: `let score = 82;
let grade = "F";
if (score >= 90) {
  grade = "A";
} else if (score >= 75) {
  grade = "B";
} else if (score >= 60) {
  grade = "C";
}
console.log("Score:", score, "Grade:", grade);`,
    defaultParams: { score: '82' },
    paramLabels: { score: 'Test Score (0–100)' },
    isPublished: true,
  },
  {
    id: 'vis-loops-sum',
    category: 'loops',
    title: 'For Loop Running Sum',
    subtitle: 'Observe loop counter updates and cumulative state across iterations.',
    language: 'python',
    code: `n = 5
total = 0
for i in range(1, n + 1):
    total = total + i
    print("i =", i, "total =", total)
print("Final Sum:", total)`,
    defaultParams: { n: '5' },
    paramLabels: { n: 'Upper Bound n (1–10)' },
    isPublished: true,
  },
  {
    id: 'vis-arrays-max',
    category: 'arrays',
    title: 'Array Traversal & Max Scan',
    subtitle: 'Track index pointer i scanning an array to compute the maximum element.',
    language: 'java',
    code: `int[] nums = {12, 45, 7, 63, 29};
int maxVal = nums[0];
for (int i = 1; i < nums.length; i++) {
    if (nums[i] > maxVal) {
        maxVal = nums[i];
    }
}
System.out.println("Max = " + maxVal);`,
    defaultParams: { arr: '12, 45, 7, 63, 29' },
    paramLabels: { arr: 'Array Values (comma separated)' },
    isPublished: true,
  },
  {
    id: 'vis-sorting-bubble',
    category: 'sorting',
    title: 'Bubble Sort Step-by-Step',
    subtitle: 'Compare adjacent pairs and watch swaps settle largest values at the end.',
    language: 'cpp',
    code: `vector<int> arr = {5, 2, 8, 1, 4};
int n = arr.size();
for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - 1 - i; j++) {
        if (arr[j] > arr[j + 1]) {
            swap(arr[j], arr[j + 1]);
        }
    }
}`,
    defaultParams: { arr: '5, 2, 8, 1, 4' },
    paramLabels: { arr: 'Array to Sort (max 8 numbers)' },
    isPublished: true,
  },
  {
    id: 'vis-sorting-selection',
    category: 'sorting',
    title: 'Selection Sort Step-by-Step',
    subtitle: 'Scan the unsorted suffix for minIdx and place it at position i.',
    language: 'python',
    code: `arr = [29, 10, 14, 37, 13]
n = len(arr)
for i in range(n - 1):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    arr[i], arr[min_idx] = arr[min_idx], arr[i]`,
    defaultParams: { arr: '29, 10, 14, 37, 13' },
    paramLabels: { arr: 'Array to Sort (max 8 numbers)' },
    isPublished: true,
  },
  {
    id: 'vis-search-binary',
    category: 'searching',
    title: 'Binary Search (low / mid / high)',
    subtitle: 'Watch the search window halve on every comparison.',
    language: 'python',
    code: `arr = [2, 5, 8, 12, 16, 23, 38]
low, high = 0, len(arr) - 1
found = -1
while low <= high:
    mid = (low + high) // 2
    if arr[mid] == target:
        found = mid
        break
    elif arr[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
print("Index:", found)`,
    defaultParams: { arr: '2, 5, 8, 12, 16, 23, 38', target: '23' },
    paramLabels: { arr: 'Sorted Array', target: 'Target Value' },
    isPublished: true,
  },
  {
    id: 'vis-search-linear',
    category: 'searching',
    title: 'Linear Search Scan',
    subtitle: 'Inspect elements sequentially until target matches or array ends.',
    language: 'c',
    code: `int arr[] = {14, 7, 25, 9, 31};
int found = -1;
for (int i = 0; i < 5; i++) {
    if (arr[i] == target) {
        found = i;
        break;
    }
}
printf("Index: %d\\n", found);`,
    defaultParams: { arr: '14, 7, 25, 9, 31', target: '9' },
    paramLabels: { arr: 'Array Values', target: 'Target Value' },
    isPublished: true,
  },
  {
    id: 'vis-recursion-factorial',
    category: 'recursion',
    title: 'Recursion Call Stack (Factorial)',
    subtitle: 'Watch stack frames push down to base case n <= 1 and unwind with return values.',
    language: 'python',
    code: `def factorial(n):
    if n <= 1:
        return 1
    sub = factorial(n - 1)
    return n * sub

ans = factorial(4)
print("Result:", ans)`,
    defaultParams: { n: '4' },
    paramLabels: { n: 'Input n (1–6)' },
    isPublished: true,
  },
  {
    id: 'vis-stack-lifo',
    category: 'stack',
    title: 'Stack Operations (LIFO)',
    subtitle: 'Simulate push, peek, and pop operations on a Last-In-First-Out stack.',
    language: 'javascript',
    code: `const stack = [];
stack.push(10);
stack.push(20);
stack.push(30);
const topVal = stack[stack.length - 1];
const popped = stack.pop();
stack.push(40);
console.log("Top:", stack[stack.length - 1]);`,
    defaultParams: { ops: 'push 10, push 20, push 30, peek, pop, push 40' },
    paramLabels: { ops: 'Operations (push X, pop, peek)' },
    isPublished: true,
  },
  {
    id: 'vis-queue-fifo',
    category: 'queue',
    title: 'Queue Operations (FIFO)',
    subtitle: 'Simulate enqueue, front, and dequeue operations on a First-In-First-Out queue.',
    language: 'javascript',
    code: `const queue = [];
queue.push(10); // enqueue 10
queue.push(20); // enqueue 20
queue.push(30); // enqueue 30
const first = queue[0];
const removed = queue.shift(); // dequeue
queue.push(40); // enqueue 40
console.log("Front:", queue[0]);`,
    defaultParams: { ops: 'enqueue 10, enqueue 20, enqueue 30, front, dequeue, enqueue 40' },
    paramLabels: { ops: 'Operations (enqueue X, dequeue, front)' },
    isPublished: true,
  },
];

export function getCustomVisualPresets(): VisualLabPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_VISUAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VisualLabPreset[]) : [];
  } catch {
    return [];
  }
}

export function getAllVisualPresets(): VisualLabPreset[] {
  const custom = getCustomVisualPresets();
  const customIds = new Set(custom.map((c) => c.id));
  return [...custom, ...DEFAULT_VISUAL_PRESETS.filter((d) => !customIds.has(d.id))].filter(
    (p) => p.isPublished !== false
  );
}

export function getAllVisualPresetsAdmin(): VisualLabPreset[] {
  const custom = getCustomVisualPresets();
  const customIds = new Set(custom.map((c) => c.id));
  return [...custom, ...DEFAULT_VISUAL_PRESETS.filter((d) => !customIds.has(d.id))];
}

export function saveAdminVisualPreset(preset: VisualLabPreset): VisualLabPreset[] {
  const existing = getCustomVisualPresets();
  const idx = existing.findIndex((p) => p.id === preset.id);
  const next = idx >= 0 ? existing.map((p, i) => (i === idx ? preset : p)) : [preset, ...existing];
  try {
    localStorage.setItem(CUSTOM_VISUAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteAdminVisualPreset(presetId: string): VisualLabPreset[] {
  const next = getCustomVisualPresets().filter((p) => p.id !== presetId);
  try {
    localStorage.setItem(CUSTOM_VISUAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

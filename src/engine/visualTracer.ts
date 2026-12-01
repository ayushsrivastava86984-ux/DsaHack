import { VisualCallFrame, VisualLabPreset, VisualTraceStep } from '../types';

export interface VisualTraceResult {
  supported: boolean;
  unsupportedReason?: string;
  steps: VisualTraceStep[];
  codeLines: string[];
}

function parseNumberList(raw: string, fallback: number[], maxLen = 10): number[] {
  const nums = (raw || '')
    .split(/[\s,]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  if (nums.length === 0) return fallback;
  return nums.slice(0, maxLen);
}

function clampInt(raw: string, fallback: number, min: number, max: number): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function diffVars(prev: Record<string, string>, curr: Record<string, string>): string[] {
  return Object.keys(curr).filter((k) => prev[k] !== curr[k]);
}

class TraceBuilder {
  public steps: VisualTraceStep[] = [];
  private lines: string[];
  private prevVars: Record<string, string> = {};

  constructor(code: string) {
    this.lines = code.split('\n');
  }

  push(params: {
    lineNumber: number;
    explanation: string;
    status: VisualTraceStep['status'];
    variables: Record<string, string>;
    arrayState?: VisualTraceStep['arrayState'];
    stackState?: (number | string)[];
    queueState?: (number | string)[];
    callStack?: VisualCallFrame[];
    stdout: string;
  }) {
    const lineText = this.lines[params.lineNumber - 1] ?? '';
    const changedVars = diffVars(this.prevVars, params.variables);
    this.prevVars = { ...params.variables };

    this.steps.push({
      stepNumber: this.steps.length + 1,
      lineNumber: params.lineNumber,
      lineText,
      explanation: params.explanation,
      status: params.status,
      variables: { ...params.variables },
      changedVars,
      arrayState: params.arrayState
        ? {
            ...params.arrayState,
            values: [...params.arrayState.values],
            activeIndices: [...params.arrayState.activeIndices],
            compareIndices: params.arrayState.compareIndices
              ? [...params.arrayState.compareIndices]
              : undefined,
            swappedIndices: params.arrayState.swappedIndices
              ? [...params.arrayState.swappedIndices]
              : undefined,
            sortedIndices: params.arrayState.sortedIndices
              ? [...params.arrayState.sortedIndices]
              : undefined,
            pointers: params.arrayState.pointers ? { ...params.arrayState.pointers } : undefined,
          }
        : undefined,
      stackState: params.stackState ? [...params.stackState] : undefined,
      queueState: params.queueState ? [...params.queueState] : undefined,
      callStack: params.callStack ? params.callStack.map((f) => ({ ...f, args: { ...f.args } })) : [],
      stdout: params.stdout,
    });
  }
}

export function generatePresetTrace(
  preset: VisualLabPreset,
  params: Record<string, string>
): VisualTraceResult {
  const codeLines = preset.code.split('\n');
  const tb = new TraceBuilder(preset.code);
  let stdout = '';

  if (preset.id === 'vis-variables-swap') {
    const initA = clampInt(params.a ?? '10', 10, -9999, 9999);
    const initB = clampInt(params.b ?? '25', 25, -9999, 9999);
    let a = initA;
    let b = initB;
    tb.push({
      lineNumber: 1,
      explanation: `Bind variable "a" to ${a} in memory.`,
      status: 'Running',
      variables: { a: String(a) },
      stdout,
    });
    tb.push({
      lineNumber: 2,
      explanation: `Bind variable "b" to ${b} in memory.`,
      status: 'Running',
      variables: { a: String(a), b: String(b) },
      stdout,
    });
    const temp = a;
    tb.push({
      lineNumber: 3,
      explanation: `Save a (${a}) into temporary variable "temp" so we don't lose it.`,
      status: 'Running',
      variables: { a: String(a), b: String(b), temp: String(temp) },
      stdout,
    });
    a = b;
    tb.push({
      lineNumber: 4,
      explanation: `Overwrite "a" with "b" (${b}). Notice temp still safely keeps ${temp}.`,
      status: 'Swapping',
      variables: { a: String(a), b: String(b), temp: String(temp) },
      stdout,
    });
    b = temp;
    tb.push({
      lineNumber: 5,
      explanation: `Assign "temp" (${temp}) into "b". Swap complete!`,
      status: 'Swapping',
      variables: { a: String(a), b: String(b), temp: String(temp) },
      stdout,
    });
    const total = a + b;
    tb.push({
      lineNumber: 6,
      explanation: `Compute total = ${a} + ${b} = ${total}.`,
      status: 'Running',
      variables: { a: String(a), b: String(b), temp: String(temp), total: String(total) },
      stdout,
    });
    stdout += `${a} ${b} ${total}\n`;
    tb.push({
      lineNumber: 7,
      explanation: `Print final swapped values and total.`,
      status: 'Complete',
      variables: { a: String(a), b: String(b), temp: String(temp), total: String(total) },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-if-else-grade') {
    const score = clampInt(params.score ?? '82', 82, 0, 100);
    let grade = 'F';
    tb.push({
      lineNumber: 1,
      explanation: `Set score = ${score}.`,
      status: 'Running',
      variables: { score: String(score) },
      stdout,
    });
    tb.push({
      lineNumber: 2,
      explanation: `Initialize default grade = "F".`,
      status: 'Running',
      variables: { score: String(score), grade: `"${grade}"` },
      stdout,
    });
    tb.push({
      lineNumber: 3,
      explanation: `Check condition: score (${score}) >= 90 → ${score >= 90 ? 'TRUE' : 'FALSE'}.`,
      status: 'Comparing',
      variables: { score: String(score), grade: `"${grade}"` },
      stdout,
    });
    if (score >= 90) {
      grade = 'A';
      tb.push({
        lineNumber: 4,
        explanation: `Branch taken! Set grade = "A" and skip remaining else-if blocks.`,
        status: 'Running',
        variables: { score: String(score), grade: `"${grade}"` },
        stdout,
      });
    } else {
      tb.push({
        lineNumber: 5,
        explanation: `Check else-if condition: score (${score}) >= 75 → ${score >= 75 ? 'TRUE' : 'FALSE'}.`,
        status: 'Comparing',
        variables: { score: String(score), grade: `"${grade}"` },
        stdout,
      });
      if (score >= 75) {
        grade = 'B';
        tb.push({
          lineNumber: 6,
          explanation: `Branch taken! Set grade = "B" and skip remaining else-if blocks.`,
          status: 'Running',
          variables: { score: String(score), grade: `"${grade}"` },
          stdout,
        });
      } else {
        tb.push({
          lineNumber: 7,
          explanation: `Check else-if condition: score (${score}) >= 60 → ${score >= 60 ? 'TRUE' : 'FALSE'}.`,
          status: 'Comparing',
          variables: { score: String(score), grade: `"${grade}"` },
          stdout,
        });
        if (score >= 60) {
          grade = 'C';
          tb.push({
            lineNumber: 8,
            explanation: `Branch taken! Set grade = "C".`,
            status: 'Running',
            variables: { score: String(score), grade: `"${grade}"` },
            stdout,
          });
        }
      }
    }
    stdout += `Score: ${score} Grade: ${grade}\n`;
    tb.push({
      lineNumber: 10,
      explanation: `Output final grade result.`,
      status: 'Complete',
      variables: { score: String(score), grade: `"${grade}"` },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-loops-sum') {
    const n = clampInt(params.n ?? '5', 5, 1, 10);
    let total = 0;
    tb.push({
      lineNumber: 1,
      explanation: `Initialize upper limit n = ${n}.`,
      status: 'Running',
      variables: { n: String(n) },
      stdout,
    });
    tb.push({
      lineNumber: 2,
      explanation: `Initialize accumulator total = 0.`,
      status: 'Running',
      variables: { n: String(n), total: '0' },
      stdout,
    });
    for (let i = 1; i <= n; i++) {
      tb.push({
        lineNumber: 3,
        explanation: `Loop iteration begins with i = ${i} (since ${i} <= ${n}).`,
        status: 'Running',
        variables: { n: String(n), i: String(i), total: String(total) },
        stdout,
      });
      total += i;
      tb.push({
        lineNumber: 4,
        explanation: `Add i (${i}) to total → new total = ${total}.`,
        status: 'Running',
        variables: { n: String(n), i: String(i), total: String(total) },
        stdout,
      });
      stdout += `i = ${i} total = ${total}\n`;
      tb.push({
        lineNumber: 5,
        explanation: `Print progress for i = ${i}.`,
        status: 'Running',
        variables: { n: String(n), i: String(i), total: String(total) },
        stdout,
      });
    }
    stdout += `Final Sum: ${total}\n`;
    tb.push({
      lineNumber: 6,
      explanation: `Loop finished after ${n} iterations. Print Final Sum: ${total}.`,
      status: 'Complete',
      variables: { n: String(n), total: String(total) },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-arrays-max') {
    const nums = parseNumberList(params.arr ?? '', [12, 45, 7, 63, 29], 9);
    let maxVal = nums[0];
    tb.push({
      lineNumber: 1,
      explanation: `Allocate array nums with ${nums.length} elements.`,
      status: 'Running',
      variables: { length: String(nums.length) },
      arrayState: { name: 'nums', values: nums, activeIndices: [0] },
      stdout,
    });
    tb.push({
      lineNumber: 2,
      explanation: `Set maxVal = nums[0] (${maxVal}).`,
      status: 'Running',
      variables: { maxVal: String(maxVal), length: String(nums.length) },
      arrayState: { name: 'nums', values: nums, activeIndices: [0], pointers: { max: 0 } },
      stdout,
    });
    let maxIdx = 0;
    for (let i = 1; i < nums.length; i++) {
      tb.push({
        lineNumber: 3,
        explanation: `Advance loop pointer i = ${i}.`,
        status: 'Running',
        variables: { i: String(i), maxVal: String(maxVal), 'nums[i]': String(nums[i]) },
        arrayState: { name: 'nums', values: nums, activeIndices: [i], pointers: { i, max: maxIdx } },
        stdout,
      });
      tb.push({
        lineNumber: 4,
        explanation: `Compare nums[${i}] (${nums[i]}) > maxVal (${maxVal}) → ${nums[i] > maxVal ? 'TRUE' : 'FALSE'}.`,
        status: 'Comparing',
        variables: { i: String(i), maxVal: String(maxVal), 'nums[i]': String(nums[i]) },
        arrayState: {
          name: 'nums',
          values: nums,
          activeIndices: [i],
          compareIndices: [i, maxIdx],
          pointers: { i, max: maxIdx },
        },
        stdout,
      });
      if (nums[i] > maxVal) {
        maxVal = nums[i];
        maxIdx = i;
        tb.push({
          lineNumber: 5,
          explanation: `Update maxVal to ${maxVal} (found at index ${i}).`,
          status: 'Swapping',
          variables: { i: String(i), maxVal: String(maxVal), 'nums[i]': String(nums[i]) },
          arrayState: { name: 'nums', values: nums, activeIndices: [i], pointers: { i, max: maxIdx } },
          stdout,
        });
      }
    }
    stdout += `Max = ${maxVal}\n`;
    tb.push({
      lineNumber: 8,
      explanation: `Traversal complete! Maximum value is ${maxVal}.`,
      status: 'Complete',
      variables: { maxVal: String(maxVal) },
      arrayState: { name: 'nums', values: nums, activeIndices: [maxIdx], sortedIndices: [maxIdx] },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-sorting-bubble') {
    const arr = parseNumberList(params.arr ?? '', [5, 2, 8, 1, 4], 8);
    const n = arr.length;
    const sorted: number[] = [];
    tb.push({
      lineNumber: 1,
      explanation: `Initialize array arr = [${arr.join(', ')}].`,
      status: 'Running',
      variables: { n: String(n) },
      arrayState: { name: 'arr', values: arr, activeIndices: [], sortedIndices: sorted },
      stdout,
    });
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - 1 - i; j++) {
        tb.push({
          lineNumber: 5,
          explanation: `Compare adjacent pair arr[${j}] (${arr[j]}) > arr[${j + 1}] (${arr[j + 1]}).`,
          status: 'Comparing',
          variables: { i: String(i), j: String(j), 'arr[j]': String(arr[j]), 'arr[j+1]': String(arr[j + 1]) },
          arrayState: {
            name: 'arr',
            values: arr,
            activeIndices: [j, j + 1],
            compareIndices: [j, j + 1],
            sortedIndices: sorted,
            pointers: { j },
          },
          stdout,
        });
        if (arr[j] > arr[j + 1]) {
          const tmp = arr[j];
          arr[j] = arr[j + 1];
          arr[j + 1] = tmp;
          tb.push({
            lineNumber: 6,
            explanation: `Swap arr[${j}] and arr[${j + 1}] → [${arr.join(', ')}].`,
            status: 'Swapping',
            variables: { i: String(i), j: String(j), 'arr[j]': String(arr[j]), 'arr[j+1]': String(arr[j + 1]) },
            arrayState: {
              name: 'arr',
              values: arr,
              activeIndices: [j, j + 1],
              swappedIndices: [j, j + 1],
              sortedIndices: sorted,
              pointers: { j },
            },
            stdout,
          });
        }
      }
      sorted.push(n - 1 - i);
    }
    sorted.push(0);
    stdout += `Sorted: [${arr.join(', ')}]\n`;
    tb.push({
      lineNumber: 9,
      explanation: `Bubble Sort finished! Every element is in non-decreasing order.`,
      status: 'Complete',
      variables: { n: String(n), sorted: `[${arr.join(', ')}]` },
      arrayState: { name: 'arr', values: arr, activeIndices: [], sortedIndices: arr.map((_, idx) => idx) },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-sorting-selection') {
    const arr = parseNumberList(params.arr ?? '', [29, 10, 14, 37, 13], 8);
    const n = arr.length;
    const sorted: number[] = [];
    tb.push({
      lineNumber: 1,
      explanation: `Initialize array arr = [${arr.join(', ')}].`,
      status: 'Running',
      variables: { n: String(n) },
      arrayState: { name: 'arr', values: arr, activeIndices: [] },
      stdout,
    });
    for (let i = 0; i < n - 1; i++) {
      let minIdx = i;
      tb.push({
        lineNumber: 4,
        explanation: `Pass i = ${i}: assume min_idx = ${i} (${arr[minIdx]}).`,
        status: 'Running',
        variables: { i: String(i), min_idx: String(minIdx) },
        arrayState: { name: 'arr', values: arr, activeIndices: [i], sortedIndices: sorted, pointers: { i, min: minIdx } },
        stdout,
      });
      for (let j = i + 1; j < n; j++) {
        tb.push({
          lineNumber: 6,
          explanation: `Check arr[${j}] (${arr[j]}) < arr[${minIdx}] (${arr[minIdx]}).`,
          status: 'Comparing',
          variables: { i: String(i), j: String(j), min_idx: String(minIdx) },
          arrayState: {
            name: 'arr',
            values: arr,
            activeIndices: [j],
            compareIndices: [j, minIdx],
            sortedIndices: sorted,
            pointers: { i, j, min: minIdx },
          },
          stdout,
        });
        if (arr[j] < arr[minIdx]) {
          minIdx = j;
          tb.push({
            lineNumber: 7,
            explanation: `New minimum found! Update min_idx = ${minIdx} (${arr[minIdx]}).`,
            status: 'Running',
            variables: { i: String(i), j: String(j), min_idx: String(minIdx) },
            arrayState: { name: 'arr', values: arr, activeIndices: [minIdx], sortedIndices: sorted, pointers: { i, min: minIdx } },
            stdout,
          });
        }
      }
      const tmp = arr[i];
      arr[i] = arr[minIdx];
      arr[minIdx] = tmp;
      sorted.push(i);
      tb.push({
        lineNumber: 8,
        explanation: `Swap arr[${i}] with smallest element arr[${minIdx}] → [${arr.join(', ')}].`,
        status: 'Swapping',
        variables: { i: String(i), min_idx: String(minIdx) },
        arrayState: {
          name: 'arr',
          values: arr,
          activeIndices: [i, minIdx],
          swappedIndices: [i, minIdx],
          sortedIndices: sorted,
        },
        stdout,
      });
    }
    stdout += `Sorted: [${arr.join(', ')}]\n`;
    tb.push({
      lineNumber: 8,
      explanation: `Selection Sort complete!`,
      status: 'Complete',
      variables: { sorted: `[${arr.join(', ')}]` },
      arrayState: { name: 'arr', values: arr, activeIndices: [], sortedIndices: arr.map((_, idx) => idx) },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-search-binary') {
    const arr = parseNumberList(params.arr ?? '', [2, 5, 8, 12, 16, 23, 38], 10).sort((a, b) => a - b);
    const target = clampInt(params.target ?? '23', 23, -99999, 99999);
    let low = 0;
    let high = arr.length - 1;
    let found = -1;
    tb.push({
      lineNumber: 2,
      explanation: `Sorted array ready. Search range low = 0, high = ${high}, target = ${target}.`,
      status: 'Running',
      variables: { low: String(low), high: String(high), target: String(target), found: '-1' },
      arrayState: { name: 'arr', values: arr, activeIndices: [low, high], pointers: { low, high } },
      stdout,
    });
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      tb.push({
        lineNumber: 5,
        explanation: `Compute mid = (${low} + ${high}) // 2 = ${mid}. Value arr[${mid}] = ${arr[mid]}.`,
        status: 'Comparing',
        variables: { low: String(low), mid: String(mid), high: String(high), 'arr[mid]': String(arr[mid]), target: String(target) },
        arrayState: {
          name: 'arr',
          values: arr,
          activeIndices: [mid],
          compareIndices: [mid],
          pointers: { low, mid, high },
        },
        stdout,
      });
      if (arr[mid] === target) {
        found = mid;
        tb.push({
          lineNumber: 7,
          explanation: `Match found! arr[${mid}] == ${target}. Set found = ${mid} and break.`,
          status: 'Complete',
          variables: { low: String(low), mid: String(mid), high: String(high), found: String(found) },
          arrayState: { name: 'arr', values: arr, activeIndices: [mid], sortedIndices: [mid], pointers: { mid } },
          stdout,
        });
        break;
      } else if (arr[mid] < target) {
        low = mid + 1;
        tb.push({
          lineNumber: 10,
          explanation: `${arr[mid]} < ${target}, so discard left half and set low = ${low}.`,
          status: 'Running',
          variables: { low: String(low), mid: String(mid), high: String(high), target: String(target) },
          arrayState: { name: 'arr', values: arr, activeIndices: low <= high ? [low, high] : [], pointers: { low, high } },
          stdout,
        });
      } else {
        high = mid - 1;
        tb.push({
          lineNumber: 12,
          explanation: `${arr[mid]} > ${target}, so discard right half and set high = ${high}.`,
          status: 'Running',
          variables: { low: String(low), mid: String(mid), high: String(high), target: String(target) },
          arrayState: { name: 'arr', values: arr, activeIndices: low <= high ? [low, high] : [], pointers: { low, high } },
          stdout,
        });
      }
    }
    stdout += `Index: ${found}\n`;
    tb.push({
      lineNumber: 13,
      explanation: found >= 0 ? `Binary Search finished: found at index ${found}.` : `Target ${target} not found (-1).`,
      status: 'Complete',
      variables: { found: String(found), target: String(target) },
      arrayState: { name: 'arr', values: arr, activeIndices: found >= 0 ? [found] : [], sortedIndices: found >= 0 ? [found] : [] },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-search-linear') {
    const arr = parseNumberList(params.arr ?? '', [14, 7, 25, 9, 31], 10);
    const target = clampInt(params.target ?? '9', 9, -99999, 99999);
    let found = -1;
    tb.push({
      lineNumber: 2,
      explanation: `Initialize found = -1, target = ${target}.`,
      status: 'Running',
      variables: { target: String(target), found: '-1' },
      arrayState: { name: 'arr', values: arr, activeIndices: [] },
      stdout,
    });
    for (let i = 0; i < arr.length; i++) {
      tb.push({
        lineNumber: 4,
        explanation: `Compare arr[${i}] (${arr[i]}) with target (${target}).`,
        status: 'Comparing',
        variables: { i: String(i), 'arr[i]': String(arr[i]), target: String(target), found: String(found) },
        arrayState: { name: 'arr', values: arr, activeIndices: [i], compareIndices: [i], pointers: { i } },
        stdout,
      });
      if (arr[i] === target) {
        found = i;
        tb.push({
          lineNumber: 5,
          explanation: `Found target ${target} at index ${i}! Break out of loop.`,
          status: 'Complete',
          variables: { i: String(i), found: String(found) },
          arrayState: { name: 'arr', values: arr, activeIndices: [i], sortedIndices: [i], pointers: { i } },
          stdout,
        });
        break;
      }
    }
    stdout += `Index: ${found}\n`;
    tb.push({
      lineNumber: 9,
      explanation: `Linear Search complete. Result index = ${found}.`,
      status: 'Complete',
      variables: { found: String(found) },
      arrayState: { name: 'arr', values: arr, activeIndices: found >= 0 ? [found] : [], sortedIndices: found >= 0 ? [found] : [] },
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-recursion-factorial') {
    const nInput = clampInt(params.n ?? '4', 4, 1, 6);
    const callStack: VisualCallFrame[] = [];

    function traceFact(n: number): number {
      callStack.push({ fnName: `factorial(${n})`, args: { n: String(n) }, depth: callStack.length + 1 });
      tb.push({
        lineNumber: 1,
        explanation: `Push stack frame factorial(${n}). Stack depth is now ${callStack.length}.`,
        status: 'Running',
        variables: { n: String(n), stackDepth: String(callStack.length) },
        callStack,
        stdout,
      });
      tb.push({
        lineNumber: 2,
        explanation: `Check base case: n (${n}) <= 1 → ${n <= 1 ? 'TRUE' : 'FALSE'}.`,
        status: 'Comparing',
        variables: { n: String(n) },
        callStack,
        stdout,
      });
      if (n <= 1) {
        callStack[callStack.length - 1].returnVal = '1';
        tb.push({
          lineNumber: 3,
          explanation: `Base case reached! factorial(1) returns 1.`,
          status: 'Returning',
          variables: { n: '1', returnVal: '1' },
          callStack,
          stdout,
        });
        callStack.pop();
        return 1;
      }
      const sub = traceFact(n - 1);
      const res = n * sub;
      callStack[callStack.length - 1].returnVal = String(res);
      tb.push({
        lineNumber: 5,
        explanation: `Resume factorial(${n}): sub = ${sub}, return ${n} * ${sub} = ${res}.`,
        status: 'Returning',
        variables: { n: String(n), sub: String(sub), returnVal: String(res) },
        callStack,
        stdout,
      });
      callStack.pop();
      return res;
    }

    const ans = traceFact(nInput);
    stdout += `Result: ${ans}\n`;
    tb.push({
      lineNumber: 8,
      explanation: `Call stack emptied. Final result ans = ${ans}.`,
      status: 'Complete',
      variables: { ans: String(ans) },
      callStack: [],
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-stack-lifo') {
    const rawOps = (params.ops ?? 'push 10, push 20, push 30, peek, pop, push 40')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    const stack: number[] = [];
    tb.push({
      lineNumber: 1,
      explanation: `Create empty LIFO stack [].`,
      status: 'Running',
      variables: { size: '0' },
      stackState: stack,
      stdout,
    });
    rawOps.forEach((op, idx) => {
      const lower = op.toLowerCase();
      if (lower.startsWith('push')) {
        const val = clampInt(op.replace(/[^0-9-]/g, ''), (idx + 1) * 10, -999, 999);
        stack.push(val);
        tb.push({
          lineNumber: 2,
          explanation: `push(${val}) places ${val} onto the TOP of the stack.`,
          status: 'Running',
          variables: { operation: `push(${val})`, top: String(val), size: String(stack.length) },
          stackState: stack,
          stdout,
        });
      } else if (lower === 'pop') {
        const removed = stack.pop();
        stdout += `popped: ${removed ?? 'EMPTY'}\n`;
        tb.push({
          lineNumber: 6,
          explanation:
            removed !== undefined
              ? `pop() removes and returns the top item (${removed}).`
              : `pop() called on empty stack! Underflow prevented.`,
          status: 'Swapping',
          variables: {
            operation: 'pop()',
            popped: String(removed ?? 'None'),
            top: stack.length > 0 ? String(stack[stack.length - 1]) : 'Empty',
            size: String(stack.length),
          },
          stackState: stack,
          stdout,
        });
      } else if (lower === 'peek') {
        const top = stack.length > 0 ? stack[stack.length - 1] : 'Empty';
        stdout += `peek: ${top}\n`;
        tb.push({
          lineNumber: 5,
          explanation: `peek() inspects the top element (${top}) without removing it.`,
          status: 'Comparing',
          variables: { operation: 'peek()', top: String(top), size: String(stack.length) },
          stackState: stack,
          stdout,
        });
      }
    });
    tb.push({
      lineNumber: 8,
      explanation: `Stack simulation complete (${stack.length} items remaining).`,
      status: 'Complete',
      variables: { size: String(stack.length), top: stack.length > 0 ? String(stack[stack.length - 1]) : 'Empty' },
      stackState: stack,
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  if (preset.id === 'vis-queue-fifo') {
    const rawOps = (params.ops ?? 'enqueue 10, enqueue 20, enqueue 30, front, dequeue, enqueue 40')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    const queue: number[] = [];
    tb.push({
      lineNumber: 1,
      explanation: `Create empty FIFO queue [].`,
      status: 'Running',
      variables: { size: '0' },
      queueState: queue,
      stdout,
    });
    rawOps.forEach((op, idx) => {
      const lower = op.toLowerCase();
      if (lower.startsWith('enqueue') || lower.startsWith('push')) {
        const val = clampInt(op.replace(/[^0-9-]/g, ''), (idx + 1) * 10, -999, 999);
        queue.push(val);
        tb.push({
          lineNumber: 2,
          explanation: `enqueue(${val}) appends ${val} to the BACK of the queue.`,
          status: 'Running',
          variables: { operation: `enqueue(${val})`, front: String(queue[0]), back: String(val), size: String(queue.length) },
          queueState: queue,
          stdout,
        });
      } else if (lower === 'dequeue' || lower === 'pop') {
        const removed = queue.shift();
        stdout += `dequeued: ${removed ?? 'EMPTY'}\n`;
        tb.push({
          lineNumber: 6,
          explanation:
            removed !== undefined
              ? `dequeue() removes the oldest FRONT item (${removed}).`
              : `dequeue() called on empty queue!`,
          status: 'Swapping',
          variables: {
            operation: 'dequeue()',
            removed: String(removed ?? 'None'),
            front: queue.length > 0 ? String(queue[0]) : 'Empty',
            size: String(queue.length),
          },
          queueState: queue,
          stdout,
        });
      } else if (lower === 'front' || lower === 'peek') {
        const frontVal = queue.length > 0 ? queue[0] : 'Empty';
        stdout += `front: ${frontVal}\n`;
        tb.push({
          lineNumber: 5,
          explanation: `front() inspects the earliest item (${frontVal}) without removing it.`,
          status: 'Comparing',
          variables: { operation: 'front()', front: String(frontVal), size: String(queue.length) },
          queueState: queue,
          stdout,
        });
      }
    });
    tb.push({
      lineNumber: 8,
      explanation: `Queue simulation complete (${queue.length} items remaining).`,
      status: 'Complete',
      variables: { size: String(queue.length), front: queue.length > 0 ? String(queue[0]) : 'Empty' },
      queueState: queue,
      stdout,
    });
    return { supported: true, steps: tb.steps, codeLines };
  }

  return {
    supported: false,
    unsupportedReason:
      'Custom visual tracing only supports deterministic Visual Code Lab programs (variables, if/else, bounded loops, array scans, sorting, searching, recursion, stack, and queue presets).',
    steps: [],
    codeLines,
  };
}

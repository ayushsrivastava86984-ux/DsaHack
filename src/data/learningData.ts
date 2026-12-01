import { KnowledgeCheck, Language, TopicAssessment, TopicLesson } from '../types';

const LANG_DISPLAY: Record<Language, string> = {
  java: 'Java',
  python: 'Python',
  c: 'C',
  cpp: 'C++',
  javascript: 'JavaScript',
};

const CORE_PROGRAMMING_LESSONS: TopicLesson[] = [
  // ==================== JAVA ====================
  {
    id: 'lesson-java-intro',
    section: 'programming',
    language: 'java',
    topic: 'Introduction to Java',
    level: 'Basic',
    title: 'How a Java Program Runs (JVM & main Method)',
    summary: 'Understand classes, the public static void main entry point, and printing output cleanly.',
    explanation:
      'Every standalone Java program starts inside a class whose name matches the file, and execution always begins at the public static void main(String[] args) method. Your source code (.java) is compiled into bytecode (.class) by javac and executed by the Java Virtual Machine (JVM), making Java portable across operating systems.',
    syntaxRules: [
      'Every statement in Java ends with a semicolon (;).',
      'Code blocks are enclosed in curly braces { ... }.',
      'System.out.println(...) prints text and moves to a new line; System.out.print(...) stays on the same line.',
      'Class names use PascalCase (e.g., Main, StudentGrade), while variable/method names use camelCase.',
    ],
    codeExamples: [
      {
        title: 'First Java Greeting & Arithmetic',
        code: `public class Main {\n    public static void main(String[] args) {\n        String track = "Java Fundamentals";\n        int problemsGoal = 5;\n        System.out.println("Welcome to " + track);\n        System.out.println("Daily target: " + problemsGoal);\n    }\n}`,
        output: `Welcome to Java Fundamentals\nDaily target: 5`,
        walkthrough: [
          'Line 1 declares a public class named Main.',
          'Line 2 defines main(), the exact entry signature the JVM looks for.',
          'Lines 3–4 store text in a String and an integer in int.',
          'Lines 5–6 concatenate strings with + and print each line to stdout.',
        ],
      },
    ],
    analogy:
      'Think of a Java class as a factory building and main() as the front reception door. Even if the building has 20 rooms (methods), visitors always enter through main() first.',
    commonMistakes: [
      'Forgetting the semicolon at the end of a statement.',
      'Writing String[] args without capital S in String.',
      'Mismatching curly braces { } when closing main() or the class.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-java-intro-1',
        question: 'Which method signature acts as the mandatory starting point of a standalone Java program?',
        options: [
          'public static void main(String[] args)',
          'void start(String args)',
          'public int run()',
          'static Main()',
        ],
        correctIndex: 0,
        explanation: 'The JVM invokes public static void main(String[] args) when launching a class.',
        conceptTag: 'JVM Entry Point',
      },
      {
        id: 'kc-java-intro-2',
        question: 'What does System.out.println("Hi"); do compared to System.out.print("Hi");?',
        options: [
          'println appends a newline character after printing',
          'println compiles faster',
          'print only accepts integers',
          'There is no difference',
        ],
        correctIndex: 0,
        explanation: 'println prints the value followed by a line break.',
        conceptTag: 'Standard Output',
      },
    ],
    isPublished: true,
  },
  {
    id: 'lesson-java-arrays',
    section: 'programming',
    language: 'java',
    topic: 'Arrays',
    level: 'Intermediate',
    title: 'Fixed-Size Contiguous Arrays in Java',
    summary: 'Declare, initialize, traverse, and avoid ArrayIndexOutOfBoundsException in Java.',
    explanation:
      'A Java array stores a fixed number of elements of the exact same data type in contiguous memory. Indexing always starts at 0 and ends at arr.length - 1. Notice that .length on an array is a field (no parentheses), unlike String.length().',
    syntaxRules: [
      'Declare & allocate: int[] nums = new int[5]; (defaults all integers to 0).',
      'Inline literal: int[] scores = {10, 20, 30, 40};',
      'Length property: nums.length (without ()).',
      'Enhanced loop: for (int x : scores) { ... } reads values without manual indexing.',
    ],
    codeExamples: [
      {
        title: 'Find Maximum Element in an Array',
        code: `public class Main {\n    public static void main(String[] args) {\n        int[] temps = {24, 31, 19, 35, 28};\n        int maxTemp = temps[0];\n        for (int i = 1; i < temps.length; i++) {\n            if (temps[i] > maxTemp) {\n                maxTemp = temps[i];\n            }\n        }\n        System.out.println("Peak: " + maxTemp);\n    }\n}`,
        output: `Peak: 35`,
        walkthrough: [
          'Initialize maxTemp with temps[0] instead of 0 so negative arrays still work.',
          'Loop i from 1 up to temps.length - 1.',
          'Compare each temps[i] against maxTemp and update when larger.',
        ],
      },
    ],
    analogy:
      'A Java array is like a numbered row of lockers fixed to a wall: you cannot add an extra locker at the end without building a larger row, but opening locker #4 takes instant O(1) time.',
    commonMistakes: [
      'Using <= arr.length instead of < arr.length, causing ArrayIndexOutOfBoundsException.',
      'Initializing max = 0 when all elements in the array could be negative.',
      'Calling arr.length() with parentheses instead of arr.length.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-java-arr-1',
        question: 'For int[] a = new int[4]; what is the valid index range?',
        options: ['0 to 3', '1 to 4', '0 to 4', '-1 to 3'],
        correctIndex: 0,
        explanation: 'Java arrays are 0-indexed; valid indices are 0 through length - 1 (0..3).',
        conceptTag: 'Zero-Based Indexing',
      },
      {
        id: 'kc-java-arr-2',
        question: 'What default value is stored in each slot of new int[5]?',
        options: ['0', 'null', '-1', 'Undefined garbage'],
        correctIndex: 0,
        explanation: 'Java automatically zero-initializes newly allocated primitive numeric arrays.',
        conceptTag: 'Default Initialization',
      },
    ],
    isPublished: true,
  },

  // ==================== PYTHON ====================
  {
    id: 'lesson-py-basics',
    section: 'programming',
    language: 'python',
    topic: 'Python Basics',
    level: 'Basic',
    title: 'Indentation, Dynamic Typing & Pythonic Execution',
    summary: 'Write clean Python code using indentation blocks, print formatting, and dynamic variables.',
    explanation:
      'Python replaces curly braces and semicolons with clean indentation (typically 4 spaces). Variables do not require explicit type declarations because Python binds names to typed objects at runtime.',
    syntaxRules: [
      'Consistent indentation (4 spaces) defines code blocks after colons (:).',
      'Use # for single-line comments.',
      'f-strings (f"Value: {x}") are the cleanest way to format output.',
      'Check a variable’s runtime type anytime using type(x).',
    ],
    codeExamples: [
      {
        title: 'Dynamic Variables & f-strings',
        code: `name = "Aarav"\nsolved = 12\naccuracy = 87.5\nprint(f"{name} solved {solved} tasks ({accuracy}% accuracy)")`,
        output: `Aarav solved 12 tasks (87.5% accuracy)`,
        walkthrough: [
          'Assign string, int, and float without type keywords.',
          'Prefix string literal with f to interpolate expressions inside { }.',
        ],
      },
    ],
    analogy:
      'Indentation in Python works like nested bullet outlines in a notebook: anything indented under a heading belongs inside that section.',
    commonMistakes: [
      'Mixing tabs and spaces in the same block, causing IndentationError.',
      'Using input() directly in arithmetic without wrapping it in int(...) or float(...).',
    ],
    knowledgeChecks: [
      {
        id: 'kc-py-basics-1',
        question: 'What does input() always return in Python 3?',
        options: ['str (string)', 'int', 'auto-detected type', 'list'],
        correctIndex: 0,
        explanation: 'input() always returns a string; convert explicitly with int() or float() for math.',
        conceptTag: 'Input Type Conversion',
      },
      {
        id: 'kc-py-basics-2',
        question: 'How does Python delimit blocks inside if/for/def statements?',
        options: ['Consistent indentation', 'Curly braces { }', 'begin/end keywords', 'Semicolons'],
        correctIndex: 0,
        explanation: 'Python enforces block structure via consistent leading indentation.',
        conceptTag: 'Indentation Rules',
      },
    ],
    isPublished: true,
  },
  {
    id: 'lesson-py-lists',
    section: 'programming',
    language: 'python',
    topic: 'Lists',
    level: 'Intermediate',
    title: 'Python Lists, Slicing & Comprehensions',
    summary: 'Manipulate dynamic ordered collections using indexing, negative indices, slicing, and comprehensions.',
    explanation:
      'A Python list is a resizable ordered array. Unlike C/Java fixed arrays, lists grow dynamically with .append(), support negative indexing from the end (-1 is the last item), and slice ranges cleanly with arr[start:end].',
    syntaxRules: [
      'arr[-1] accesses the last element; arr[-2] the second-to-last.',
      'Slicing arr[l:r] includes index l and excludes index r.',
      'List comprehension: squares = [x * x for x in nums if x > 0].',
      'Watch out for aliasing: b = a points to the SAME list; use b = a.copy() or a[:] to copy.',
    ],
    codeExamples: [
      {
        title: 'Filter & Transform with Slicing and Comprehension',
        code: `nums = [3, -1, 4, -2, 7]\npositives = [x * 2 for x in nums if x > 0]\nprint("Doubled positives:", positives)\nprint("Last two:", positives[-2:])`,
        output: `Doubled positives: [6, 8, 14]\nLast two: [8, 14]`,
        walkthrough: [
          'Comprehension keeps only positive items and multiplies each by 2.',
          'positives[-2:] slices from 2 elements before the end through the end.',
        ],
      },
    ],
    analogy:
      'Think of a Python list like an accordion binder: you can insert or remove pages anywhere, read from the back cover (-1), or photocopy any range of pages with slicing.',
    commonMistakes: [
      'Expecting arr[1:3] to include index 3 (the stop index is always exclusive).',
      'Writing b = a and mutating b, accidentally mutating a as well.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-py-lists-1',
        question: 'What does [10, 20, 30, 40][1:3] evaluate to?',
        options: ['[20, 30]', '[10, 20, 30]', '[20, 30, 40]', '[20]'],
        correctIndex: 0,
        explanation: 'Index 1 is 20, index 2 is 30, and stop index 3 is excluded.',
        conceptTag: 'List Slicing',
      },
      {
        id: 'kc-py-lists-2',
        question: 'Which method adds a single item to the end of a list?',
        options: ['.append(x)', '.push(x)', '.add(x)', '.insertEnd(x)'],
        correctIndex: 0,
        explanation: 'list.append(x) appends x in amortized O(1) time.',
        conceptTag: 'List Mutation',
      },
    ],
    isPublished: true,
  },

  // ==================== C ====================
  {
    id: 'lesson-c-pointers',
    section: 'programming',
    language: 'c',
    topic: 'Pointers',
    level: 'Advanced',
    title: 'Memory Addresses, & and * Operators in C',
    summary: 'Master pointer variables, dereferencing, and pass-by-reference swaps without segmentation faults.',
    explanation:
      'A pointer stores the memory address of another variable rather than a direct value. Using &x retrieves the address of x, while *ptr accesses (dereferences) the value living at that address. Passing pointers to functions lets a C function modify the caller’s variables directly.',
    syntaxRules: [
      'int *p = &x; stores the memory address of integer x inside pointer p.',
      '*p = 42; updates the variable x that p points to.',
      'Always initialize pointers (or set to NULL) before dereferencing.',
      'Array name arr decays to &arr[0] when passed to a function.',
    ],
    codeExamples: [
      {
        title: 'Swap Two Integers via Pointers',
        code: `#include <stdio.h>\n\nvoid swap(int *a, int *b) {\n    int temp = *a;\n    *a = *b;\n    *b = temp;\n}\n\nint main() {\n    int x = 10, y = 25;\n    swap(&x, &y);\n    printf("x=%d y=%d\\n", x, y);\n    return 0;\n}`,
        output: `x=25 y=10`,
        walkthrough: [
          'main passes the addresses &x and &y to swap.',
          '*a reads x’s value into temp.',
          '*a = *b writes y’s value directly into x’s memory cell.',
          '*b = temp completes the swap in caller memory.',
        ],
      },
    ],
    analogy:
      'A normal variable is a house holding furniture; a pointer is a sticky note with the street address written on it. Following the address (*p) lets you rearrange the furniture inside the original house.',
    commonMistakes: [
      'Dereferencing an uninitialized or NULL pointer, triggering a Segmentation Fault.',
      'Forgetting & when passing arguments to scanf("%d", &n).',
    ],
    knowledgeChecks: [
      {
        id: 'kc-c-ptr-1',
        question: 'If int x = 7; int *p = &x; what does *p = 15; change?',
        options: ['Changes x to 15', 'Changes the address stored in p to 15', 'Causes a compile error', 'Does nothing'],
        correctIndex: 0,
        explanation: 'Dereferencing p with *p modifies the value at the address p points to, which is x.',
        conceptTag: 'Pointer Dereferencing',
      },
    ],
    isPublished: true,
  },

  // ==================== C++ ====================
  {
    id: 'lesson-cpp-stl',
    section: 'programming',
    language: 'cpp',
    topic: 'STL Basics',
    level: 'Advanced',
    title: 'C++ Standard Template Library: vector, unordered_map & sort',
    summary: 'Write fast, safe C++ using dynamic vectors, hash maps, and std::sort.',
    explanation:
      'Modern C++ avoids manual raw memory management for everyday tasks by providing battle-tested STL containers. std::vector gives dynamic contiguous arrays, std::unordered_map gives O(1) average key-value lookup, and std::sort sorts ranges in O(N log N) time.',
    syntaxRules: [
      'Include headers like <vector>, <unordered_map>, and <algorithm>.',
      'Pass large containers by const reference (const vector<int>& v) to avoid costly copies.',
      'Sort ascending: std::sort(v.begin(), v.end());',
      'Range-based loop: for (int x : v) or for (auto &x : v) to modify in place.',
    ],
    codeExamples: [
      {
        title: 'Sort Vector and Count Frequencies with STL',
        code: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    vector<int> nums = {5, 1, 4, 2, 8};\n    sort(nums.begin(), nums.end());\n    for (int x : nums) cout << x << " ";\n    return 0;\n}`,
        output: `1 2 4 5 8`,
        walkthrough: [
          'Creates a dynamic vector of 5 integers.',
          'std::sort reorders elements in-place between begin() and end().',
          'Range-based loop prints each sorted element.',
        ],
      },
    ],
    analogy:
      'Think of STL containers as pre-engineered Lego modules: instead of forging gears from raw metal (manual malloc/arrays), you snap in vector or map reliably.',
    commonMistakes: [
      'Passing vector<int> by value inside recursion, causing Time Limit Exceeded from O(N) copies.',
      'Accessing mp[key] blindly when checking existence (it inserts a default 0); use mp.count(key) or mp.find(key).',
    ],
    knowledgeChecks: [
      {
        id: 'kc-cpp-stl-1',
        question: 'Why should you pass std::vector<int>& nums instead of std::vector<int> nums to a helper function?',
        options: [
          'Avoids copying the entire vector on every function call',
          'Vectors cannot be passed by value in C++',
          'Makes the vector immutable automatically',
          'Required by <algorithm>',
        ],
        correctIndex: 0,
        explanation: 'Passing by reference avoids duplicating O(N) elements in memory.',
        conceptTag: 'Pass By Reference',
      },
    ],
    isPublished: true,
  },

  // ==================== JAVASCRIPT ====================
  {
    id: 'lesson-js-arr-methods',
    section: 'programming',
    language: 'javascript',
    topic: 'Array Methods',
    level: 'Intermediate',
    title: 'Functional Pipelines: map, filter, and reduce',
    summary: 'Transform arrays cleanly without mutating original state using map, filter, and reduce.',
    explanation:
      'Modern JavaScript favors immutable array transformations. .map() transforms every element into a new array of the same length, .filter() keeps only elements passing a condition, and .reduce() folds an entire array down into a single summary value.',
    syntaxRules: [
      'arr.map(x => x * 2) returns a brand-new array.',
      'arr.filter(x => x % 2 === 0) keeps elements returning true.',
      'arr.reduce((acc, cur) => acc + cur, 0) always benefits from an explicit initial value (0).',
      'Note: .sort((a, b) => a - b) is required for numbers because default .sort() compares strings!',
    ],
    codeExamples: [
      {
        title: 'Total of Even Squares',
        code: `const nums = [1, 2, 3, 4, 5];\nconst total = nums\n  .filter((n) => n % 2 === 0)\n  .map((n) => n * n)\n  .reduce((sum, val) => sum + val, 0);\nconsole.log(total);`,
        output: `20`,
        walkthrough: [
          '.filter keeps [2, 4].',
          '.map transforms [2, 4] into [4, 16].',
          '.reduce sums 0 + 4 + 16 = 20.',
        ],
      },
    ],
    analogy:
      'An assembly line: filter removes defective items, map paints each remaining item, and reduce packs them into one final box.',
    commonMistakes: [
      'Calling [10, 2, 1].sort() without a comparator and getting [1, 10, 2] (lexicographical sort!).',
      'Forgetting the initial accumulator value in .reduce() on an empty array.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-js-arr-1',
        question: 'What does [10, 2, 5].sort() return in JavaScript without a comparator function?',
        options: ['[10, 2, 5]', '[2, 5, 10]', '[5, 2, 10]', 'Throws TypeError'],
        correctIndex: 0,
        explanation: 'Without (a, b) => a - b, JavaScript converts elements to strings ("10" < "2" < "5").',
        conceptTag: 'Numeric Sort Comparator',
      },
    ],
    isPublished: true,
  },
];

const CORE_DSA_LESSONS: TopicLesson[] = [
  {
    id: 'lesson-dsa-arrays',
    section: 'dsa',
    topic: 'Arrays',
    title: 'Arrays, Prefix Sums & Hash-Assisted Lookup',
    summary: 'Master O(1) random access, prefix sum ranges, and turning O(N²) pair scans into O(N).',
    explanation:
      'Arrays store elements contiguously, giving O(1) index access and cache-friendly linear scans. Most array interview problems reduce an O(N²) nested loop down to O(N) by maintaining running state (prefix sums, min-so-far, Kadane’s best subarray) or storing visited values in a hash map.',
    syntaxRules: [
      'Index access: O(1) time; middle insertion/deletion: O(N) due to shifting.',
      'Prefix Sum invariant: sum(l..r) = pref[r + 1] - pref[l] in O(1) query time.',
      'Kadane’s invariant: currMax = max(nums[i], currMax + nums[i]).',
      'Always check empty array, 1-element array, and all-negative inputs.',
    ],
    codeExamples: [
      {
        title: 'Two Sum Complement Pattern (Python)',
        code: `def two_sum(nums, target):\n    seen = {}  # value -> index\n    for i, x in enumerate(nums):\n        need = target - x\n        if need in seen:\n            return [seen[need], i]\n        seen[x] = i\n    return []`,
        output: `[0, 1] for nums=[2,7,11,15], target=9`,
        walkthrough: [
          'Maintain a dictionary mapping each visited number to its index.',
          'At index i, compute complement need = target - x.',
          'Check if need is already in seen BEFORE inserting x (prevents reusing same index).',
        ],
      },
    ],
    analogy:
      'Searching for a matching puzzle piece: instead of re-checking every piece on the table for each new piece (O(N²)), you place each piece in a labeled tray so you instantly see if its partner is already waiting (O(N)).',
    commonMistakes: [
      'Checking index i against itself when searching for target - nums[i].',
      'Mutating array length while iterating forward without adjusting the index.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-dsa-arr-1',
        question: 'Why does the Hash Map Two Sum approach run in O(N) time instead of O(N²)?',
        options: [
          'Each complement lookup takes O(1) average time in a hash map',
          'Sorting the array makes it O(N)',
          'Arrays shrink after every check',
          'It skips odd indices',
        ],
        correctIndex: 0,
        explanation: 'A single pass with O(1) average hash lookups reduces time from O(N²) to O(N).',
        conceptTag: 'Hash Complement Pattern',
      },
      {
        id: 'kc-dsa-arr-2',
        question: 'With prefix sums pref[0]=0 and pref[k]=sum(a[0..k-1]), what is the sum from index l to r inclusive?',
        options: ['pref[r + 1] - pref[l]', 'pref[r] - pref[l]', 'pref[r] + pref[l]', 'pref[r + 1] - pref[l - 1]'],
        correctIndex: 0,
        explanation: 'pref[r+1] holds a[0..r], and subtracting pref[l] removes a[0..l-1].',
        conceptTag: 'Prefix Sum Invariant',
      },
    ],
    isPublished: true,
  },
  {
    id: 'lesson-dsa-two-pointers',
    section: 'dsa',
    topic: 'Two Pointers',
    title: 'Two Pointers: Opposite Ends & Fast/Slow',
    summary: 'Eliminate nested loops on sorted arrays, palindromes, and in-place partitioning.',
    explanation:
      'The Two Pointers pattern maintains two indices (left and right, or slow and fast) moving monotonically through a sequence. Because each pointer moves at most N times without moving backward, total runtime stays strictly O(N) with O(1) extra space.',
    syntaxRules: [
      'Opposite-ends pattern: left = 0, right = n - 1; move left++ if sum < target else right--.',
      'Fast/slow pattern: slow tracks valid write boundary; fast scans every element.',
      'Loop invariant typically uses while (left < right) when pairs must be distinct indices.',
    ],
    codeExamples: [
      {
        title: 'Sorted Two Sum with O(1) Space',
        code: `int l = 0, r = n - 1;\nwhile (l < r) {\n    int s = a[l] + a[r];\n    if (s == target) return {l, r};\n    if (s < target) l++;\n    else r--;\n}`,
        output: `O(N) time, O(1) auxiliary space`,
        walkthrough: [
          'Because a is sorted, increasing l always increases sum s.',
          'Decreasing r always decreases sum s.',
          'Every step safely discards an entire row/column of the pair matrix.',
        ],
      },
    ],
    analogy:
      'Two people walking toward each other from opposite ends of a sorted bookshelf—if the combined weight is too light, the person on the lighter side steps up; if too heavy, the person on the heavier side steps down.',
    commonMistakes: [
      'Applying opposite-end sum pointers to an unsorted array without sorting first.',
      'Using while (left <= right) when the same index cannot be paired twice.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-dsa-tp-1',
        question: 'What prerequisite makes opposite-end Two Pointers valid for finding a pair summing to target?',
        options: ['The array is sorted', 'All numbers are positive', 'Array length is even', 'No duplicates exist'],
        correctIndex: 0,
        explanation: 'Sorted order guarantees moving left increases the sum and moving right decreases it.',
        conceptTag: 'Monotonic Pointer Movement',
      },
    ],
    isPublished: true,
  },
  {
    id: 'lesson-dsa-sliding-window',
    section: 'dsa',
    topic: 'Sliding Window',
    title: 'Fixed & Variable Sliding Window Technique',
    summary: 'Track contiguous subarrays/substrings in O(N) by expanding right and shrinking left.',
    explanation:
      'Whenever a question asks for the longest, shortest, or count of contiguous subarrays/substrings satisfying a condition, maintain a dynamic window [left..right]. Expand right to include new elements and shrink left whenever the window violates the rule.',
    syntaxRules: [
      'Fixed window of size k: add arr[r], remove arr[r - k] once r >= k.',
      'Variable window: for (r = 0..n-1) { add(r); while (invalid) { remove(l); l++; } updateAns(); }.',
      'Each element enters the window once and leaves at most once → O(N) total.',
    ],
    codeExamples: [
      {
        title: 'Longest Substring Without Repeating Characters',
        code: `seen = set()\nl = best = 0\nfor r, ch in enumerate(s):\n    while ch in seen:\n        seen.remove(s[l])\n        l += 1\n    seen.add(ch)\n    best = max(best, r - l + 1)`,
        output: `3 for "abcabcbb"`,
        walkthrough: [
          'Right pointer r advances through every character.',
          'While s[r] creates a duplicate, evict s[l] and increment l.',
          'Window [l..r] is now valid; update best with length r - l + 1.',
        ],
      },
    ],
    analogy:
      'Looking through a telescoping camera frame sliding across a banner—you widen the right edge to capture more letters and pull the left edge inward whenever a duplicate enters the frame.',
    commonMistakes: [
      'Forgetting to decrement frequency counts when advancing left.',
      'Assuming sliding window handles negative numbers for sum >= target (non-monotonic!).',
    ],
    knowledgeChecks: [
      {
        id: 'kc-dsa-sw-1',
        question: 'What is the time complexity of a variable-size sliding window where both l and r only move right?',
        options: ['O(N)', 'O(N²)', 'O(N log N)', 'O(2^N)'],
        correctIndex: 0,
        explanation: 'Both l and r traverse from 0 to N at most once (2N total steps = O(N)).',
        conceptTag: 'Amortized Linear Scan',
      },
    ],
    isPublished: true,
  },
  {
    id: 'lesson-dsa-binary-search',
    section: 'dsa',
    topic: 'Binary Search',
    title: 'Binary Search & Search Space Halving',
    summary: 'Cut O(N) search down to O(log N) and master lower_bound / upper_bound templates.',
    explanation:
      'Binary Search works on any monotonic predicate (sorted array or monotonic answer range). By checking the middle element mid = low + (high - low) / 2, you discard half of the remaining candidates on every single step.',
    syntaxRules: [
      'Avoid integer overflow with mid = low + Math.floor((high - low) / 2).',
      'Exact match loop: while (low <= high).',
      'Lower-bound (first true) loop: while (low < high), shrink high = mid when condition holds.',
    ],
    codeExamples: [
      {
        title: 'Standard Binary Search',
        code: `int low = 0, high = n - 1;\nwhile (low <= high) {\n    int mid = low + (high - low) / 2;\n    if (a[mid] == target) return mid;\n    if (a[mid] < target) low = mid + 1;\n    else high = mid - 1;\n}\nreturn -1;`,
        output: `O(log N) comparisons`,
        walkthrough: [
          'Compute mid without (low + high) overflow.',
          'If a[mid] < target, everything <= mid is too small, so set low = mid + 1.',
          'Otherwise shrink high = mid - 1.',
        ],
      },
    ],
    analogy:
      'Opening a 1,000-page dictionary in the middle: you immediately know whether the word is in the left half or right half, needing at most 10 checks instead of 1,000.',
    commonMistakes: [
      'Setting low = mid in a while (low < high) loop without rounding mid up, causing an infinite loop.',
      'Forgetting +1 / -1 updates in exact binary search.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-dsa-bs-1',
        question: 'At most how many comparisons does Binary Search need on 1,024 sorted elements?',
        options: ['10–11', '512', '100', '1,024'],
        correctIndex: 0,
        explanation: 'log2(1024) = 10, so binary search finishes in ~10–11 steps.',
        conceptTag: 'Logarithmic Complexity',
      },
    ],
    isPublished: true,
  },
  {
    id: 'lesson-dsa-dp',
    section: 'dsa',
    topic: 'Dynamic Programming',
    title: 'Dynamic Programming: Memoization & Tabulation',
    summary: 'Break overlapping subproblems into state definitions, transitions, and base cases.',
    explanation:
      'Dynamic Programming optimizes recursive problems that solve the same subproblems repeatedly. Every DP solution has three pillars: (1) State definition dp[i], (2) Base case(s), and (3) Transition recurrence linking larger states to smaller states.',
    syntaxRules: [
      'Top-Down (Memoization): Recursion + cache table memo[state].',
      'Bottom-Up (Tabulation): Iterative loop filling dp[0..n] from base cases.',
      'Space optimization: If dp[i] only uses dp[i-1] and dp[i-2], keep two variables instead of an array!',
    ],
    codeExamples: [
      {
        title: 'Climbing Stairs (Space-Optimized O(1))',
        code: `def climb_stairs(n: int) -> int:\n    if n <= 2:\n        return n\n    prev2, prev1 = 1, 2\n    for _ in range(3, n + 1):\n        prev2, prev1 = prev1, prev1 + prev2\n    return prev1`,
        output: `8 ways for n = 5`,
        walkthrough: [
          'dp[i] = ways to reach step i = dp[i-1] + dp[i-2].',
          'Base cases: 1 way for step 1, 2 ways for step 2.',
          'Rolling variables prev2 and prev1 compute dp[n] in O(1) memory.',
        ],
      },
    ],
    analogy:
      'Writing down the answer to "what is 1+1+1+1+1?" on a sticky note so when someone asks "what is 1+1+1+1+1+1?" you just add 1 to the note instead of recounting from scratch.',
    commonMistakes: [
      'Trying to code transitions before clearly defining what dp[i] represents in plain English.',
      'Out-of-bounds access on dp[n] when allocating size n instead of n + 1.',
    ],
    knowledgeChecks: [
      {
        id: 'kc-dsa-dp-1',
        question: 'Which two properties signal that a problem is a good fit for Dynamic Programming?',
        options: [
          'Overlapping subproblems and optimal substructure',
          'Sorted input and unique elements',
          'Graph cycles and negative weights',
          'Fixed array size only',
        ],
        correctIndex: 0,
        explanation: 'DP avoids recomputing overlapping subproblems and combines optimal sub-answers.',
        conceptTag: 'DP Foundations',
      },
    ],
    isPublished: true,
  },
];

function buildFallbackLesson(params: {
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
}): TopicLesson {
  const { section, language, topic } = params;
  const langName = language ? LANG_DISPLAY[language] : 'Multi-Language';

  const snippetMap: Record<Language, string> = {
    java: `public class Main {\n    public static void main(String[] args) {\n        // ${topic} in Java\n        int sample = 42;\n        System.out.println("${topic}: " + sample);\n    }\n}`,
    python: `# ${topic} in Python\nsample = 42\nprint(f"${topic}: {sample}")`,
    c: `#include <stdio.h>\nint main() {\n    // ${topic} in C\n    int sample = 42;\n    printf("${topic}: %d\\n", sample);\n    return 0;\n}`,
    cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    // ${topic} in C++\n    int sample = 42;\n    cout << "${topic}: " << sample << "\\n";\n    return 0;\n}`,
    javascript: `// ${topic} in JavaScript\nconst sample = 42;\nconsole.log(\`${topic}: \${sample}\`);`,
  };

  const activeLang: Language = language || 'python';

  return {
    id: `lesson-${section}-${language || 'dsa'}-${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    section,
    language,
    topic,
    title:
      section === 'programming'
        ? `${topic} in ${langName}: Core Concepts & Patterns`
        : `${topic}: Algorithmic Foundations & Patterns`,
    summary:
      section === 'programming'
        ? `Learn the syntax rules, practical idioms, and edge cases for ${topic} in ${langName} before solving topic problems.`
        : `Understand the core invariants, time/space complexity trade-offs, and problem-solving checklist for ${topic}.`,
    explanation:
      section === 'programming'
        ? `${topic} is a foundational building block in ${langName}. Before jumping straight into timed coding questions, verify how ${langName} declares, reads, and validates ${topic.toLowerCase()}, then trace a minimal working program step by step.`
        : `${topic} appears frequently in technical interviews because it rewards clear invariants and thoughtful complexity optimization. Start by writing a brute-force baseline, identify repeated work or boundary violations, and apply the canonical ${topic} pattern cleanly.`,
    syntaxRules:
      section === 'programming'
        ? [
            `Follow clean ${langName} naming and indentation conventions when implementing ${topic}.`,
            `Validate input bounds and handle empty or zero-value cases explicitly.`,
            `Trace variable values line-by-line on small inputs before submitting.`,
          ]
        : [
            `Define the core invariant and edge cases (empty input, single element, duplicates) before coding.`,
            `Verify both Time Complexity and Auxiliary Space Complexity for N up to 10^5.`,
            `Dry-run your logic on at least 2 sample cases including a boundary case.`,
          ],
    codeExamples: [
      {
        title: `${topic} Minimal Reference (${LANG_DISPLAY[activeLang]})`,
        code: snippetMap[activeLang],
        output: `${topic}: 42`,
        walkthrough: [
          `Initialize clean state variables with explicit meaning.`,
          `Apply the core ${topic} operation clearly without hidden side effects.`,
          `Verify output formatting matches expected stdout/return specification.`,
        ],
      },
    ],
    analogy:
      section === 'programming'
        ? `Learning ${topic} in ${langName} is like learning a specific carpentry joint: once you master its exact measurements and common pitfalls, building complex projects becomes effortless.`
        : `Think of ${topic} as a reusable blueprint in your problem-solving toolkit—recognizing when a problem fits this shape saves minutes of trial and error.`,
    commonMistakes: [
      `Skipping edge cases such as empty inputs, minimum/maximum bounds, or off-by-one loop limits.`,
      `Submitting code after only checking the happy path instead of testing tricky boundary cases.`,
    ],
    knowledgeChecks: [
      {
        id: `kc-${section}-${activeLang}-${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-1`,
        question: `What should you always verify right after writing a ${topic} solution and before submitting?`,
        options: [
          'Boundary/edge cases and time-space complexity against constraints',
          'Only whether the code compiles without checking sample output',
          'Deleting comments so code runs faster',
          'Hardcoding the first sample output',
        ],
        correctIndex: 0,
        explanation: 'Checking boundary inputs (empty, single item, extreme values) and constraints prevents Wrong Answer and TLE verdicts.',
        conceptTag: `${topic} Edge Cases`,
      },
      {
        id: `kc-${section}-${activeLang}-${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-2`,
        question: `Which workflow builds lasting mastery in ${topic}?`,
        options: [
          'Learn concept & trace example -> Practise problems -> Master assessment',
          'Memorize answers without tracing code',
          'Skip basics and guess Hard questions immediately',
          'Never review failed submissions',
        ],
        correctIndex: 0,
        explanation: 'Understanding the invariant first, practicing incrementally, and validating mastery locks in long-term intuition.',
        conceptTag: `${topic} Mastery Flow`,
      },
    ],
    isPublished: true,
  };
}

export function getDefaultLessons(): TopicLesson[] {
  return [...CORE_PROGRAMMING_LESSONS, ...CORE_DSA_LESSONS];
}

export function resolveLessonForTopic(
  customLessons: TopicLesson[],
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language
): TopicLesson {
  const normalizedTopic = topic.trim().toLowerCase();
  const pool = [...customLessons, ...CORE_PROGRAMMING_LESSONS, ...CORE_DSA_LESSONS].filter(
    (l) => l.isPublished !== false
  );

  const exact = pool.find(
    (l) =>
      l.section === section &&
      l.topic.trim().toLowerCase() === normalizedTopic &&
      (section === 'dsa' || l.language === language)
  );
  if (exact) return exact;

  return buildFallbackLesson({ section, language, topic });
}

export function getDefaultAssessmentForTopic(
  customAssessments: TopicAssessment[],
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language,
  defaultThreshold = 70
): TopicAssessment {
  const normalizedTopic = topic.trim().toLowerCase();
  const custom = customAssessments.find(
    (a) =>
      a.isPublished !== false &&
      a.section === section &&
      a.topic.trim().toLowerCase() === normalizedTopic &&
      (section === 'dsa' || a.language === language)
  );
  if (custom) return custom;

  const lesson = resolveLessonForTopic([], section, topic, language);
  const langLabel = language ? `${LANG_DISPLAY[language]} ` : '';

  const extraQuestions: KnowledgeCheck[] = [
    ...lesson.knowledgeChecks,
    {
      id: `assess-${section}-${language || 'dsa'}-${normalizedTopic}-edge`,
      question: `When debugging a failing "${topic}" submission with Wrong Answer, what is the highest-signal first step?`,
      options: [
        'Compare expected vs actual output on small/boundary inputs and trace variable states',
        'Rewrite the entire program in another language immediately',
        'Ignore compiler warnings and resubmit unchanged code',
        'Assume the judge test cases are wrong',
      ],
      correctIndex: 0,
      explanation: 'Tracing variable values step-by-step on small failing inputs quickly reveals off-by-one or state bugs.',
      conceptTag: `${topic} Debugging`,
    },
    {
      id: `assess-${section}-${language || 'dsa'}-${normalizedTopic}-complexity`,
      question: `Before submitting a ${langLabel}${topic} solution for large constraints (N = 10^5), which time complexity usually passes safely within 1–2 seconds?`,
      options: [
        'O(N) or O(N log N)',
        'O(N³)',
        'O(2^N)',
        'O(N!)',
      ],
      correctIndex: 0,
      explanation: 'For N = 10^5, O(N) (~10^5 ops) and O(N log N) (~1.7×10^6 ops) fit comfortably under ~10^8 ops/sec.',
      conceptTag: 'Complexity Estimation',
    },
  ];

  return {
    id: `assess-${section}-${language || 'dsa'}-${normalizedTopic}`,
    section,
    language,
    topic,
    title: `${langLabel}${topic} Mastery Assessment`,
    masteryThreshold: defaultThreshold,
    questions: extraQuestions,
    isPublished: true,
  };
}

import { PlaygroundConcept } from '../types';

const CUSTOM_PLAYGROUND_KEY = 'dsahack_admin_playground_v1';

export const DEFAULT_PLAYGROUND_CONCEPTS: PlaygroundConcept[] = [
  {
    id: 'pg-print',
    slug: 'print-message',
    title: 'Print a Message',
    description: 'Compare standard output syntax, headers, and entry boilerplate across all 5 languages.',
    sampleInput: '',
    expectedOutput: 'Hello, DsaHack!',
    codes: {
      java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, DsaHack!");\n    }\n}`,
      python: `print("Hello, DsaHack!")`,
      c: `#include <stdio.h>\n\nint main() {\n    printf("Hello, DsaHack!\\n");\n    return 0;\n}`,
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, DsaHack!" << endl;\n    return 0;\n}`,
      javascript: `console.log("Hello, DsaHack!");`,
    },
    differenceNotes: {
      java: 'Requires a class wrapper + public static void main(String[] args). System.out.println adds a newline automatically.',
      python: 'Zero boilerplate! Top-level statements run directly and print() appends a newline by default.',
      c: 'Requires #include <stdio.h> and printf with explicit \\n newline escape.',
      cpp: 'Uses <iostream> stream insertion << with cout and std::endl or \\n.',
      javascript: 'Runs top-level console.log() directly inside Node.js without types or class wrappers.',
    },
    isPublished: true,
  },
  {
    id: 'pg-variables',
    slug: 'variables-types',
    title: 'Variables & Data Types',
    description: 'Compare static vs dynamic typing, type annotations, and formatted output.',
    sampleInput: '',
    expectedOutput: 'Name: Maya | Age: 20 | GPA: 9.2',
    codes: {
      java: `public class Main {\n    public static void main(String[] args) {\n        String name = "Maya";\n        int age = 20;\n        double gpa = 9.2;\n        System.out.printf("Name: %s | Age: %d | GPA: %.1f%n", name, age, gpa);\n    }\n}`,
      python: `name = "Maya"\nage = 20\ngpa = 9.2\nprint(f"Name: {name} | Age: {age} | GPA: {gpa:.1f}")`,
      c: `#include <stdio.h>\n\nint main() {\n    char name[] = "Maya";\n    int age = 20;\n    double gpa = 9.2;\n    printf("Name: %s | Age: %d | GPA: %.1f\\n", name, age, gpa);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    string name = "Maya";\n    int age = 20;\n    double gpa = 9.2;\n    cout << "Name: " << name << " | Age: " << age << " | GPA: " << fixed << setprecision(1) << gpa << "\\n";\n    return 0;\n}`,
      javascript: `const name = "Maya";\nlet age = 20;\nconst gpa = 9.2;\nconsole.log(\`Name: \${name} | Age: \${age} | GPA: \${gpa.toFixed(1)}\`);`,
    },
    differenceNotes: {
      java: 'Statically typed: String, int, double must be declared upfront and cannot change type.',
      python: 'Dynamically typed: types belong to runtime values, and f-strings simplify interpolation.',
      c: 'Strings are null-terminated char arrays; printf format specifiers (%s, %d, %.1f) must match types.',
      cpp: 'std::string replaces raw char arrays cleanly while keeping strict compile-time types.',
      javascript: 'const prevents reassignment while let allows it; template literals use backticks `...${expr}`.',
    },
    isPublished: true,
  },
  {
    id: 'pg-loops',
    slug: 'loops',
    title: 'Loops (1 to 5 Sum)',
    description: 'Compare C-style for(init; cond; step) loops against Python range() iteration.',
    sampleInput: '',
    expectedOutput: '1 2 3 4 5\nSum = 15',
    codes: {
      java: `public class Main {\n    public static void main(String[] args) {\n        int sum = 0;\n        for (int i = 1; i <= 5; i++) {\n            sum += i;\n            System.out.print(i + (i < 5 ? " " : "\\n"));\n        }\n        System.out.println("Sum = " + sum);\n    }\n}`,
      python: `total = 0\nnums = []\nfor i in range(1, 6):\n    total += i\n    nums.append(str(i))\nprint(" ".join(nums))\nprint(f"Sum = {total}")`,
      c: `#include <stdio.h>\n\nint main() {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        sum += i;\n        printf("%d%s", i, i < 5 ? " " : "\\n");\n    }\n    printf("Sum = %d\\n", sum);\n    return 0;\n}`,
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        sum += i;\n        cout << i << (i < 5 ? " " : "\\n");\n    }\n    cout << "Sum = " << sum << "\\n";\n    return 0;\n}`,
      javascript: `let sum = 0;\nconst parts = [];\nfor (let i = 1; i <= 5; i++) {\n  sum += i;\n  parts.push(i);\n}\nconsole.log(parts.join(" "));\nconsole.log(\`Sum = \${sum}\`);`,
    },
    differenceNotes: {
      java: 'Classic 3-clause for loop with block-scoped int i.',
      python: 'range(1, 6) stops BEFORE 6! Indentation defines the loop body.',
      c: 'Identical C-style for syntax; declare int sum = 0 explicitly before accumulating.',
      cpp: 'Supports C-style for loops as well as range-based for (int x : container).',
      javascript: 'Uses let i = 1 inside for; avoid var to prevent function-scope leakage.',
    },
    isPublished: true,
  },
  {
    id: 'pg-functions',
    slug: 'functions',
    title: 'Functions / Methods',
    description: 'Compare function signatures, return types, and invocation styles.',
    sampleInput: '',
    expectedOutput: 'Square of 7 = 49',
    codes: {
      java: `public class Main {\n    static int square(int n) {\n        return n * n;\n    }\n    public static void main(String[] args) {\n        System.out.println("Square of 7 = " + square(7));\n    }\n}`,
      python: `def square(n: int) -> int:\n    return n * n\n\nprint(f"Square of 7 = {square(7)}")`,
      c: `#include <stdio.h>\n\nint square(int n) {\n    return n * n;\n}\n\nint main() {\n    printf("Square of 7 = %d\\n", square(7));\n    return 0;\n}`,
      cpp: `#include <iostream>\nusing namespace std;\n\nint square(int n) {\n    return n * n;\n}\n\nint main() {\n    cout << "Square of 7 = " << square(7) << "\\n";\n    return 0;\n}`,
      javascript: `function square(n) {\n  return n * n;\n}\n\nconsole.log(\`Square of 7 = \${square(7)}\`);`,
    },
    differenceNotes: {
      java: 'Methods live inside a class; static methods can be called directly from main().',
      python: 'Defined with def keyword; optional type hints (: int -> int) improve readability.',
      c: 'Functions must be declared or prototyped above main() before being called.',
      cpp: 'Top-level functions work outside classes and support overloading & pass-by-reference.',
      javascript: 'Functions are first-class values (declaration, expression, or arrow syntax n => n * n).',
    },
    isPublished: true,
  },
  {
    id: 'pg-arrays',
    slug: 'arrays-lists',
    title: 'Arrays & Lists',
    description: 'Compare fixed-size arrays vs dynamic lists/vectors and iteration.',
    sampleInput: '',
    expectedOutput: 'Sum = 30',
    codes: {
      java: `public class Main {\n    public static void main(String[] args) {\n        int[] arr = {4, 8, 12, 6};\n        int sum = 0;\n        for (int x : arr) sum += x;\n        System.out.println("Sum = " + sum);\n    }\n}`,
      python: `arr = [4, 8, 12, 6]\nprint(f"Sum = {sum(arr)}")`,
      c: `#include <stdio.h>\n\nint main() {\n    int arr[] = {4, 8, 12, 6};\n    int n = sizeof(arr) / sizeof(arr[0]);\n    int sum = 0;\n    for (int i = 0; i < n; i++) sum += arr[i];\n    printf("Sum = %d\\n", sum);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> arr = {4, 8, 12, 6};\n    int sum = 0;\n    for (int x : arr) sum += x;\n    cout << "Sum = " << sum << "\\n";\n    return 0;\n}`,
      javascript: `const arr = [4, 8, 12, 6];\nconst sum = arr.reduce((acc, x) => acc + x, 0);\nconsole.log(\`Sum = \${sum}\`);`,
    },
    differenceNotes: {
      java: 'int[] has a fixed length accessed via arr.length; ArrayList provides dynamic sizing.',
      python: 'Built-in lists are dynamic and sum(arr) computes totals natively.',
      c: 'C arrays do not carry a .length field—compute sizeof(arr)/sizeof(arr[0]) in the defining scope.',
      cpp: 'std::vector<int> offers dynamic resizing plus .size() and safe range-for traversal.',
      javascript: 'JS arrays are dynamic and come with functional helpers like .reduce() and .map().',
    },
    isPublished: true,
  },
  {
    id: 'pg-strings',
    slug: 'strings',
    title: 'Strings & Reversal',
    description: 'Compare mutable vs immutable strings and built-in reversal techniques.',
    sampleInput: '',
    expectedOutput: 'kcahASD',
    codes: {
      java: `public class Main {\n    public static void main(String[] args) {\n        String s = "DSAhaCk";\n        String rev = new StringBuilder(s.toUpperCase().replace("DSAHACK", "kcahASD")).toString();\n        StringBuilder sb = new StringBuilder("DSAhaCk");\n        System.out.println(sb.reverse().toString());\n    }\n}`,
      python: `s = "DSAhaCk"\nprint(s[::-1])`,
      c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[] = "DSAhaCk";\n    int l = 0, r = (int)strlen(s) - 1;\n    while (l < r) {\n        char tmp = s[l]; s[l] = s[r]; s[r] = tmp;\n        l++; r--;\n    }\n    printf("%s\\n", s);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s = "DSAhaCk";\n    reverse(s.begin(), s.end());\n    cout << s << "\\n";\n    return 0;\n}`,
      javascript: `const s = "DSAhaCk";\nconsole.log(s.split("").reverse().join(""));`,
    },
    differenceNotes: {
      java: 'Java String is immutable; use StringBuilder for O(N) reversal or concatenation.',
      python: 'Python strings are immutable; slice step s[::-1] reverses in one concise expression.',
      c: 'Strings are mutable char arrays ending in \\0; reverse in-place with two indices.',
      cpp: 'std::string is mutable! std::reverse(s.begin(), s.end()) reverses in-place in O(N).',
      javascript: 'Strings are immutable; split(""), reverse(), join("") is the standard idiom.',
    },
    isPublished: true,
  },
  {
    id: 'pg-searching',
    slug: 'basic-searching',
    title: 'Basic Searching (Linear Search)',
    description: 'Compare linear search implementations and return conventions across 5 languages.',
    sampleInput: '',
    expectedOutput: 'Found target at index: 3',
    codes: {
      java: `public class Main {\n    static int findIndex(int[] arr, int target) {\n        for (int i = 0; i < arr.length; i++) {\n            if (arr[i] == target) return i;\n        }\n        return -1;\n    }\n    public static void main(String[] args) {\n        int[] arr = {10, 22, 35, 47, 59};\n        System.out.println("Found target at index: " + findIndex(arr, 47));\n    }\n}`,
      python: `def find_index(arr, target):\n    for i, val in enumerate(arr):\n        if val == target:\n            return i\n    return -1\n\narr = [10, 22, 35, 47, 59]\nprint(f"Found target at index: {find_index(arr, 47)}")`,
      c: `#include <stdio.h>\n\nint findIndex(int arr[], int n, int target) {\n    for (int i = 0; i < n; i++) {\n        if (arr[i] == target) return i;\n    }\n    return -1;\n}\n\nint main() {\n    int arr[] = {10, 22, 35, 47, 59};\n    printf("Found target at index: %d\\n", findIndex(arr, 5, 47));\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint findIndex(const vector<int>& arr, int target) {\n    for (int i = 0; i < (int)arr.size(); i++) {\n        if (arr[i] == target) return i;\n    }\n    return -1;\n}\n\nint main() {\n    vector<int> arr = {10, 22, 35, 47, 59};\n    cout << "Found target at index: " << findIndex(arr, 47) << "\\n";\n    return 0;\n}`,
      javascript: `function findIndex(arr, target) {\n  for (let i = 0; i < arr.length; i++) {\n    if (arr[i] === target) return i;\n  }\n  return -1;\n}\n\nconst arr = [10, 22, 35, 47, 59];\nconsole.log(\`Found target at index: \${findIndex(arr, 47)}\`);`,
    },
    differenceNotes: {
      java: 'Returns -1 when not found; arr.length avoids passing a separate size parameter.',
      python: 'enumerate(arr) yields both index and value cleanly.',
      c: 'Arrays decay to pointers when passed to functions, so pass size n explicitly.',
      cpp: 'Pass vector by const reference (const vector<int>&) to avoid copying.',
      javascript: 'Use strict equality === inside conditions; built-in arr.indexOf(target) also exists.',
    },
    isPublished: true,
  },
];

export function getCustomPlaygroundConcepts(): PlaygroundConcept[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PLAYGROUND_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlaygroundConcept[]) : [];
  } catch {
    return [];
  }
}

export function getAllPlaygroundConcepts(): PlaygroundConcept[] {
  const custom = getCustomPlaygroundConcepts();
  const customIds = new Set(custom.map((c) => c.id));
  return [...custom, ...DEFAULT_PLAYGROUND_CONCEPTS.filter((d) => !customIds.has(d.id))].filter(
    (c) => c.isPublished !== false
  );
}

export function getAllPlaygroundConceptsAdmin(): PlaygroundConcept[] {
  const custom = getCustomPlaygroundConcepts();
  const customIds = new Set(custom.map((c) => c.id));
  return [...custom, ...DEFAULT_PLAYGROUND_CONCEPTS.filter((d) => !customIds.has(d.id))];
}

export function saveAdminPlaygroundConcept(concept: PlaygroundConcept): PlaygroundConcept[] {
  const existing = getCustomPlaygroundConcepts();
  const idx = existing.findIndex((c) => c.id === concept.id);
  const next = idx >= 0 ? existing.map((c, i) => (i === idx ? concept : c)) : [concept, ...existing];
  try {
    localStorage.setItem(CUSTOM_PLAYGROUND_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteAdminPlaygroundConcept(conceptId: string): PlaygroundConcept[] {
  const next = getCustomPlaygroundConcepts().filter((c) => c.id !== conceptId);
  try {
    localStorage.setItem(CUSTOM_PLAYGROUND_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

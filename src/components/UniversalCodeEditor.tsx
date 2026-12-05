import React, {
  Suspense,
  lazy,
  useRef,
  useImperativeHandle,
  forwardRef,
  Component,
  useEffect,
} from 'react';
import type { BeforeMount, OnMount } from '@monaco-editor/react';
import { Language } from '../types';
import { Loader2 } from 'lucide-react';

const LazyMonacoEditor = lazy(() => import('@monaco-editor/react'));

export type EditorThemeMode = 'dsahack-dark' | 'vs-dark' | 'light';

export interface UniversalCodeEditorHandle {
  focus: () => void;
  openFind: () => void;
  formatCode: () => void;
}

interface UniversalCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: Language;
  fontSize?: number;
  readOnly?: boolean;
  theme?: EditorThemeMode;
  wordWrap?: boolean;
  minimap?: boolean;
  onRunShortcut?: () => void;
  onSubmitShortcut?: () => void;
}

const MONACO_LANGUAGE_MAP: Record<Language, string> = {
  java: 'java',
  python: 'python',
  c: 'c',
  cpp: 'cpp',
  javascript: 'javascript',
};

let monacoConfigured = false;

function registerDsaHackThemeAndCompletions(monaco: Parameters<BeforeMount>[0]) {
  if (monacoConfigured) return;
  monacoConfigured = true;

  monaco.editor.defineTheme('dsahack-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '737373', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'F4A6C1', fontStyle: 'bold' },
      { token: 'type', foreground: 'FFF0B3' },
      { token: 'type.identifier', foreground: 'FFF0B3' },
      { token: 'string', foreground: 'D8EEDC' },
      { token: 'number', foreground: 'FCD34D' },
      { token: 'delimiter', foreground: 'D4D4D4' },
    ],
    colors: {
      'editor.background': '#171717',
      'editor.foreground': '#F5F5F5',
      'editor.lineHighlightBackground': '#212121',
      'editor.lineHighlightBorder': '#2a2a2a',
      'editorLineNumber.foreground': '#666666',
      'editorLineNumber.activeForeground': '#F4A6C1',
      'editorCursor.foreground': '#F4A6C1',
      'editor.selectionBackground': '#F4A6C138',
      'editor.inactiveSelectionBackground': '#F4A6C120',
      'editorGutter.background': '#1a1a1a',
      'editorBracketMatch.background': '#F4A6C126',
      'editorBracketMatch.border': '#F4A6C1',
      'editorWidget.background': '#212121',
      'editorWidget.border': '#383838',
      'editorSuggestWidget.background': '#1e1e1e',
      'editorSuggestWidget.border': '#383838',
      'editorSuggestWidget.selectedBackground': '#2f2f2f',
    },
  });

  const registerSnippets = (
    lang: string,
    items: Array<{ label: string; insertText: string; detail: string; isSnippet?: boolean }>
  ) => {
    monaco.languages.registerCompletionItemProvider(lang, {
      provideCompletionItems: (
        model: { getWordUntilPosition: (pos: { lineNumber: number; column: number }) => { startColumn: number; endColumn: number } },
        position: { lineNumber: number; column: number }
      ) => {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };
        return {
          suggestions: items.map((item) => ({
            label: item.label,
            kind: item.isSnippet
              ? monaco.languages.CompletionItemKind.Snippet
              : monaco.languages.CompletionItemKind.Keyword,
            insertText: item.insertText,
            insertTextRules: item.isSnippet
              ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
              : undefined,
            detail: item.detail,
            range,
          })),
        };
      },
    });
  };

  registerSnippets('java', [
    { label: 'sout', insertText: 'System.out.println($1);', detail: 'Print line to stdout', isSnippet: true },
    { label: 'Scanner', insertText: 'Scanner sc = new Scanner(System.in);', detail: 'Standard input scanner' },
    { label: 'HashMap', insertText: 'Map<Integer, Integer> map = new HashMap<>();', detail: 'HashMap<K, V>' },
    { label: 'ArrayList', insertText: 'List<Integer> list = new ArrayList<>();', detail: 'ArrayList<T>' },
    { label: 'fori', insertText: 'for (int i = 0; i < ${1:n}; i++) {\n    $0\n}', detail: 'Indexed for loop', isSnippet: true },
  ]);

  registerSnippets('python', [
    { label: 'def', insertText: 'def ${1:name}(${2:args}):\n    $0', detail: 'Function definition', isSnippet: true },
    { label: 'fori', insertText: 'for ${1:i} in range(${2:n}):\n    $0', detail: 'Range loop', isSnippet: true },
    { label: 'enumerate', insertText: 'for idx, val in enumerate(${1:nums}):\n    $0', detail: 'Enumerate sequence', isSnippet: true },
    { label: 'defaultdict', insertText: 'from collections import defaultdict', detail: 'collections.defaultdict' },
    { label: 'deque', insertText: 'from collections import deque', detail: 'collections.deque' },
  ]);

  registerSnippets('cpp', [
    { label: 'vector', insertText: 'vector<int> ${1:v};', detail: 'std::vector<int>', isSnippet: true },
    { label: 'unordered_map', insertText: 'unordered_map<int, int> ${1:mp};', detail: 'std::unordered_map', isSnippet: true },
    { label: 'fori', insertText: 'for (int i = 0; i < ${1:n}; ++i) {\n  $0\n}', detail: 'Indexed for loop', isSnippet: true },
    { label: 'sort', insertText: 'sort(${1:v}.begin(), ${1:v}.end());', detail: 'Sort container', isSnippet: true },
  ]);

  registerSnippets('c', [
    { label: 'printf', insertText: 'printf("${1:%d}\\n", ${2:val});', detail: 'Print formatted output', isSnippet: true },
    { label: 'scanf', insertText: 'scanf("${1:%d}", &${2:val});', detail: 'Read formatted input', isSnippet: true },
    { label: 'fori', insertText: 'for (int i = 0; i < ${1:n}; i++) {\n  $0\n}', detail: 'Indexed for loop', isSnippet: true },
  ]);
}

function simpleBraceIndentFormat(code: string, indentUnit: string): string {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  let level = 0;
  const out: string[] = [];
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    if (trimmed.startsWith('}') || trimmed.startsWith(']')) {
      level = Math.max(0, level - 1);
    }
    out.push(indentUnit.repeat(level) + trimmed);
    const openCount = (trimmed.match(/\{/g) || []).length;
    const closeCount = (trimmed.match(/\}/g) || []).length;
    const net = openCount - closeCount + (trimmed.startsWith('}') ? 1 : 0);
    if (net > 0) {
      level += net;
    } else if (net < 0 && !trimmed.startsWith('}')) {
      level = Math.max(0, level + net);
    }
  }
  return out.join('\n');
}

function formatPythonWhitespace(code: string): string {
  return code
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '    ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n');
}

class MonacoErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const FallbackTextareaEditor: React.FC<UniversalCodeEditorProps> = ({
  value,
  onChange,
  language,
  fontSize = 13,
  readOnly = false,
  theme = 'dsahack-dark',
  wordWrap = false,
}) => {
  const isDark = theme !== 'light';
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      readOnly={readOnly}
      spellCheck={false}
      aria-label={`${language} code editor`}
      className={`w-full h-full p-3 font-mono resize-none focus:outline-none ${
        isDark ? 'bg-[#171717] text-gray-100' : 'bg-white text-[#171717]'
      } ${wordWrap ? 'whitespace-pre-wrap' : 'whitespace-pre overflow-x-auto'}`}
      style={{ fontSize: `${fontSize}px`, lineHeight: '22px', tabSize: 4 }}
    />
  );
};

export const UniversalCodeEditor = forwardRef<UniversalCodeEditorHandle, UniversalCodeEditorProps>(
  (
    {
      value,
      onChange,
      language,
      fontSize = 13,
      readOnly = false,
      theme = 'dsahack-dark',
      wordWrap = false,
      minimap = false,
      onRunShortcut,
      onSubmitShortcut,
    },
    ref
  ) => {
    const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
    const runShortcutRef = useRef(onRunShortcut);
    const submitShortcutRef = useRef(onSubmitShortcut);

    useEffect(() => {
      runShortcutRef.current = onRunShortcut;
    }, [onRunShortcut]);

    useEffect(() => {
      submitShortcutRef.current = onSubmitShortcut;
    }, [onSubmitShortcut]);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => {
          editorRef.current?.focus();
        },
        openFind: () => {
          const ed = editorRef.current;
          if (!ed) return;
          ed.focus();
          ed.getAction('editor.action.startFindReplaceAction')?.run() ||
            ed.getAction('actions.find')?.run();
        },
        formatCode: () => {
          const ed = editorRef.current;
          if (!ed) return;
          const formatAction = ed.getAction('editor.action.formatDocument');
          if (language === 'javascript' && formatAction) {
            formatAction.run();
            return;
          }
          if (language === 'java' || language === 'c' || language === 'cpp') {
            const current = ed.getValue();
            const formatted = simpleBraceIndentFormat(current, language === 'java' ? '    ' : '  ');
            if (formatted !== current) {
              ed.setValue(formatted);
            }
            return;
          }
          if (language === 'python') {
            const current = ed.getValue();
            const formatted = formatPythonWhitespace(current);
            if (formatted !== current) {
              ed.setValue(formatted);
            }
            return;
          }
          formatAction?.run();
        },
      }),
      [language]
    );

    const handleBeforeMount: BeforeMount = (monaco) => {
      registerDsaHackThemeAndCompletions(monaco);
    };

    const handleMount: OnMount = (editor, monaco) => {
      editorRef.current = editor;

      // Ctrl/Cmd + Enter -> Run Code
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        runShortcutRef.current?.();
      });

      // Ctrl/Cmd + Shift + Enter -> Submit Code
      editor.addCommand(
        monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
        () => {
          submitShortcutRef.current?.();
        }
      );

      const monacoLang = MONACO_LANGUAGE_MAP[language];
      if (monacoLang === 'python' || monacoLang === 'java') {
        editor.updateOptions({ tabSize: 4, insertSpaces: true });
      } else {
        editor.updateOptions({ tabSize: 2, insertSpaces: true });
      }
    };

    const resolvedTheme = theme === 'light' ? 'light' : 'dsahack-dark';
    const isDark = resolvedTheme !== 'light';
    const tabSize = language === 'python' || language === 'java' ? 4 : 2;

    return (
      <div
        className={`flex-1 relative w-full h-full min-h-0 min-w-0 overflow-hidden ${
          isDark ? 'bg-[#171717]' : 'bg-white'
        }`}
      >
        <MonacoErrorBoundary
          fallback={
            <FallbackTextareaEditor
              value={value}
              onChange={onChange}
              language={language}
              fontSize={fontSize}
              readOnly={readOnly}
              theme={resolvedTheme}
              wordWrap={wordWrap}
            />
          }
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className={`w-full h-full flex items-center justify-center gap-2 text-xs font-mono ${
                  isDark ? 'bg-[#171717] text-gray-400' : 'bg-white text-gray-600'
                }`}
              >
                <Loader2 className="w-4 h-4 animate-spin text-[#F4A6C1]" aria-hidden="true" />
                <span>Loading VS Code Monaco Editor...</span>
              </div>
            }
          >
            <LazyMonacoEditor
              height="100%"
              width="100%"
              language={MONACO_LANGUAGE_MAP[language]}
              theme={resolvedTheme}
              value={value}
              beforeMount={handleBeforeMount}
              onChange={(val) => onChange(val ?? '')}
              onMount={handleMount}
              loading={
                <div
                  role="status"
                  aria-live="polite"
                  className={`w-full h-full flex items-center justify-center gap-2 text-xs font-mono ${
                    isDark ? 'bg-[#171717] text-gray-400' : 'bg-white text-gray-600'
                  }`}
                >
                  <Loader2 className="w-4 h-4 animate-spin text-[#F4A6C1]" aria-hidden="true" />
                  <span>Initializing Monaco Editor...</span>
                </div>
              }
              options={{
                readOnly,
                fontSize,
                fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
                fontLigatures: true,
                lineNumbers: 'on',
                minimap: { enabled: minimap },
                wordWrap: wordWrap ? 'on' : 'off',
                autoIndent: 'full',
                autoClosingBrackets: 'always',
                autoClosingQuotes: 'always',
                autoSurround: 'languageDefined',
                matchBrackets: 'always',
                folding: true,
                foldingHighlight: true,
                quickSuggestions: { other: true, comments: false, strings: false },
                suggestOnTriggerCharacters: true,
                acceptSuggestionOnEnter: 'on',
                tabSize,
                insertSpaces: true,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                renderWhitespace: 'selection',
                bracketPairColorization: { enabled: true },
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                padding: { top: 12, bottom: 12 },
                find: {
                  addExtraSpaceOnTop: false,
                  autoFindInSelection: 'never',
                  seedSearchStringFromSelection: 'always',
                },
              }}
            />
          </Suspense>
        </MonacoErrorBoundary>
      </div>
    );
  }
);

UniversalCodeEditor.displayName = 'UniversalCodeEditor';

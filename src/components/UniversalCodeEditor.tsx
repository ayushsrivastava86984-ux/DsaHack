import React, { useRef, useState, useMemo, useCallback } from 'react';
import { Language } from '../types';

interface UniversalCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: Language;
  fontSize?: number;
  readOnly?: boolean;
}

type TokenType =
  | 'comment'
  | 'string'
  | 'directive'
  | 'keyword'
  | 'type'
  | 'number'
  | 'function'
  | 'plain';

interface Token {
  type: TokenType;
  text: string;
}

const LANGUAGE_KEYWORDS: Record<Language, Set<string>> = {
  python: new Set([
    'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
    'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from',
    'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not',
    'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
  ]),
  java: new Set([
    'abstract', 'assert', 'break', 'case', 'catch', 'class', 'const',
    'continue', 'default', 'do', 'else', 'enum', 'extends', 'final',
    'finally', 'for', 'goto', 'if', 'implements', 'import', 'instanceof',
    'interface', 'native', 'new', 'package', 'private', 'protected',
    'public', 'return', 'static', 'strictfp', 'super', 'switch',
    'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'while',
  ]),
  c: new Set([
    'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else',
    'enum', 'extern', 'for', 'goto', 'if', 'inline', 'register', 'restrict',
    'return', 'sizeof', 'static', 'struct', 'switch', 'typedef', 'union',
    'volatile', 'while',
  ]),
  cpp: new Set([
    'alignas', 'alignof', 'and', 'asm', 'auto', 'break', 'case', 'catch',
    'class', 'concept', 'const', 'constexpr', 'consteval', 'continue',
    'co_await', 'co_return', 'co_yield', 'decltype', 'default', 'delete',
    'do', 'else', 'enum', 'explicit', 'export', 'extern', 'for', 'friend',
    'goto', 'if', 'inline', 'mutable', 'namespace', 'new', 'noexcept',
    'operator', 'or', 'private', 'protected', 'public', 'register',
    'requires', 'return', 'sizeof', 'static', 'static_cast', 'struct',
    'switch', 'template', 'this', 'throw', 'try', 'typedef', 'typename',
    'union', 'using', 'virtual', 'volatile', 'while',
  ]),
  javascript: new Set([
    'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
    'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends',
    'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'let',
    'new', 'of', 'return', 'static', 'super', 'switch', 'this', 'throw',
    'try', 'typeof', 'var', 'void', 'while', 'with', 'yield',
  ]),
};

const LANGUAGE_TYPES: Record<Language, Set<string>> = {
  python: new Set([
    'True', 'False', 'None', 'self', 'cls', 'int', 'float', 'str', 'bool',
    'list', 'dict', 'set', 'tuple', 'len', 'range', 'enumerate', 'zip',
    'print', 'input', 'map', 'filter', 'sorted', 'min', 'max', 'sum', 'abs',
  ]),
  java: new Set([
    'boolean', 'byte', 'char', 'double', 'float', 'int', 'long', 'short',
    'void', 'String', 'Integer', 'Long', 'Double', 'Boolean', 'Character',
    'List', 'ArrayList', 'LinkedList', 'Map', 'HashMap', 'Set', 'HashSet',
    'Queue', 'Stack', 'Deque', 'ArrayDeque', 'PriorityQueue', 'Arrays',
    'Collections', 'Math', 'System', 'Scanner', 'true', 'false', 'null',
  ]),
  c: new Set([
    'char', 'double', 'float', 'int', 'long', 'short', 'signed', 'unsigned',
    'void', 'bool', 'size_t', 'NULL', 'true', 'false', 'printf', 'scanf',
    'malloc', 'calloc', 'realloc', 'free', 'strlen', 'strcmp', 'memcpy',
  ]),
  cpp: new Set([
    'bool', 'char', 'char16_t', 'char32_t', 'double', 'float', 'int', 'long',
    'short', 'signed', 'unsigned', 'void', 'wchar_t', 'size_t', 'string',
    'vector', 'map', 'unordered_map', 'set', 'unordered_set', 'pair', 'queue',
    'stack', 'deque', 'priority_queue', 'algorithm', 'cin', 'cout', 'endl',
    'std', 'nullptr', 'true', 'false', 'min', 'max', 'sort',
  ]),
  javascript: new Set([
    'true', 'false', 'null', 'undefined', 'NaN', 'Infinity', 'Array', 'Object',
    'String', 'Number', 'Boolean', 'Map', 'Set', 'Math', 'JSON', 'Promise',
    'console', 'parseInt', 'parseFloat', 'isNaN',
  ]),
};

function tokenizeLine(line: string, language: Language, inBlockComment: boolean): {
  tokens: Token[];
  endsInBlockComment: boolean;
} {
  const tokens: Token[] = [];
  const keywords = LANGUAGE_KEYWORDS[language];
  const types = LANGUAGE_TYPES[language];
  let i = 0;
  let blockComment = inBlockComment;

  const pushPlain = (text: string) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === 'plain') {
      prev.text += text;
    } else {
      tokens.push({ type: 'plain', text });
    }
  };

  while (i < line.length) {
    if (blockComment) {
      const endIdx = line.indexOf('*/', i);
      if (endIdx === -1) {
        tokens.push({ type: 'comment', text: line.slice(i) });
        i = line.length;
        break;
      } else {
        tokens.push({ type: 'comment', text: line.slice(i, endIdx + 2) });
        i = endIdx + 2;
        blockComment = false;
        continue;
      }
    }

    // Python line comment
    if (language === 'python' && line[i] === '#') {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }

    // C / C++ preprocessor directive
    if ((language === 'c' || language === 'cpp') && i === 0 && line.trimStart().startsWith('#')) {
      tokens.push({ type: 'directive', text: line });
      break;
    }

    // C-family line comment
    if (language !== 'python' && line[i] === '/' && line[i + 1] === '/') {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }

    // C-family block comment start
    if (language !== 'python' && line[i] === '/' && line[i + 1] === '*') {
      const endIdx = line.indexOf('*/', i + 2);
      if (endIdx === -1) {
        tokens.push({ type: 'comment', text: line.slice(i) });
        blockComment = true;
        break;
      } else {
        tokens.push({ type: 'comment', text: line.slice(i, endIdx + 2) });
        i = endIdx + 2;
        continue;
      }
    }

    // Java annotation
    if (language === 'java' && line[i] === '@') {
      const match = line.slice(i).match(/^@[A-Za-z_][A-Za-z0-9_]*/);
      if (match) {
        tokens.push({ type: 'directive', text: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // Strings ("...", '...', `...`)
    const ch = line[i];
    if (ch === '"' || ch === "'" || (language === 'javascript' && ch === '`')) {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      const match = line.slice(i).match(/^(0x[0-9a-fA-F]+|\d+(\.\d+)?([eE][+-]?\d+)?[uUlLfF]*)/);
      if (match) {
        tokens.push({ type: 'number', text: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // Identifiers, keywords, types, functions
    if (/[A-Za-z_]/.test(ch)) {
      const match = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (match) {
        const word = match[0];
        const nextChar = line[i + word.length];
        if (keywords.has(word)) {
          tokens.push({ type: 'keyword', text: word });
        } else if (types.has(word)) {
          tokens.push({ type: 'type', text: word });
        } else if (nextChar === '(') {
          tokens.push({ type: 'function', text: word });
        } else {
          pushPlain(word);
        }
        i += word.length;
        continue;
      }
    }

    pushPlain(ch);
    i++;
  }

  return { tokens, endsInBlockComment: blockComment };
}

const TOKEN_CLASSES: Record<TokenType, string> = {
  comment: 'text-gray-500 italic',
  string: 'text-[#D8EEDC]',
  directive: 'text-[#F4A6C1] font-semibold',
  keyword: 'text-[#F4A6C1] font-semibold',
  type: 'text-[#FFF0B3]',
  number: 'text-amber-300',
  function: 'text-sky-300',
  plain: 'text-gray-200',
};

export const UniversalCodeEditor: React.FC<UniversalCodeEditorProps> = ({
  value,
  onChange,
  language,
  fontSize = 13,
  readOnly = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightLayerRef = useRef<HTMLPreElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const [activeLine, setActiveLine] = useState<number>(1);

  const lines = useMemo(() => (value || '').split('\n'), [value]);

  const highlightedLines = useMemo(() => {
    let inBlockComment = false;
    return lines.map((line) => {
      const { tokens, endsInBlockComment } = tokenizeLine(line, language, inBlockComment);
      inBlockComment = endsInBlockComment;
      return tokens;
    });
  }, [lines, language]);

  const syncScroll = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = ta.scrollTop;
    }
    if (highlightLayerRef.current) {
      highlightLayerRef.current.style.transform = `translate(${-ta.scrollLeft}px, ${-ta.scrollTop}px)`;
    }
  }, []);

  const updateCursorLine = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart || 0;
    const lineNum = ta.value.slice(0, pos).split('\n').length;
    setActiveLine(lineNum);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;
    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    if (e.key === 'Tab') {
      e.preventDefault();
      const indent = language === 'python' || language === 'java' ? '    ' : '  ';
      const nextVal = value.slice(0, start) + indent + value.slice(end);
      onChange(nextVal);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + indent.length;
          updateCursorLine();
        }
      });
      return;
    }

    if (e.key === 'Enter') {
      const before = value.slice(0, start);
      const lastLine = before.split('\n').pop() || '';
      const leadingMatch = lastLine.match(/^[ \t]*/);
      let indent = leadingMatch ? leadingMatch[0] : '';
      const trimmedEnd = lastLine.trimEnd();
      if (trimmedEnd.endsWith('{') || trimmedEnd.endsWith(':')) {
        indent += language === 'python' || language === 'java' ? '    ' : '  ';
      }
      if (indent) {
        e.preventDefault();
        const nextVal = before + '\n' + indent + value.slice(end);
        onChange(nextVal);
        requestAnimationFrame(() => {
          if (textareaRef.current) {
            const newPos = start + 1 + indent.length;
            textareaRef.current.selectionStart = textareaRef.current.selectionEnd = newPos;
            updateCursorLine();
            syncScroll();
          }
        });
      }
    }
  };

  return (
    <div className="flex-1 relative overflow-hidden bg-[#171717] flex min-h-0">
      {/* Dynamic Line Numbers Gutter */}
      <div
        ref={lineNumbersRef}
        aria-hidden="true"
        className="w-10 sm:w-12 py-3 bg-[#1e1e1e] text-right pr-2.5 sm:pr-3 font-mono text-xs text-gray-500 select-none border-r border-[#2d2d2d] shrink-0 overflow-hidden"
        style={{ fontSize: `${Math.max(11, fontSize - 1)}px`, lineHeight: '24px' }}
      >
        {lines.map((_, idx) => {
          const lineNumber = idx + 1;
          const isCurrent = lineNumber === activeLine;
          return (
            <div
              key={lineNumber}
              className={`h-6 leading-6 transition-colors ${
                isCurrent ? 'text-[#F4A6C1] font-bold' : 'text-gray-600'
              }`}
            >
              {lineNumber}
            </div>
          );
        })}
      </div>

      {/* Synchronized Highlighting + Editable Textarea Layer */}
      <div className="relative flex-1 overflow-hidden bg-[#171717] min-w-0">
        {/* Syntax Highlighted Visual Layer */}
        <pre
          ref={highlightLayerRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 m-0 p-3 font-mono whitespace-pre select-none"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: '24px',
            tabSize: 4,
            minWidth: '100%',
          }}
        >
          {highlightedLines.map((tokens, lineIdx) => (
            <div
              key={lineIdx}
              className={`h-6 leading-6 ${
                lineIdx + 1 === activeLine ? 'bg-white/[0.03]' : ''
              }`}
            >
              {tokens.length === 0 ? (
                <span>{' '}</span>
              ) : (
                tokens.map((tok, tokIdx) => (
                  <span key={tokIdx} className={TOKEN_CLASSES[tok.type]}>
                    {tok.text}
                  </span>
                ))
              )}
            </div>
          ))}
        </pre>

        {/* Transparent Editable Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            updateCursorLine();
          }}
          onScroll={syncScroll}
          onClick={updateCursorLine}
          onKeyUp={updateCursorLine}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={`${language} code editor`}
          className="relative z-10 w-full h-full p-3 bg-transparent font-mono text-transparent caret-white resize-none focus:outline-none selection:bg-[#F4A6C1]/30 overflow-auto whitespace-pre"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: '24px',
            tabSize: 4,
          }}
        />
      </div>
    </div>
  );
};

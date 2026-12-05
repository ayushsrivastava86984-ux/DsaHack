import React, { useEffect, useMemo, useState } from 'react';
import { Language, PlaygroundConcept, ScreenId } from '../types';
import { getAllPlaygroundConcepts } from '../data/playgroundData';
import { LANGUAGE_METADATA } from '../data/programmingData';
import { UniversalCodeEditor } from '../components/UniversalCodeEditor';
import { executeCode, ExecutionResponse } from '../services/executionService';
import {
  AlertCircle,
  ArrowLeft,
  Code2,
  GitCompare,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';

interface MultiLanguagePlaygroundPageProps {
  onNavigate: (screen: ScreenId) => void;
  isAdmin?: boolean;
  onOpenContentStudio?: () => void;
}

const LANGUAGES: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export const MultiLanguagePlaygroundPage: React.FC<MultiLanguagePlaygroundPageProps> = ({
  onNavigate,
  isAdmin = false,
  onOpenContentStudio,
}) => {
  const concepts = useMemo(() => getAllPlaygroundConcepts(), []);
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    () => concepts[0]?.id || ''
  );

  const activeConcept: PlaygroundConcept = useMemo(
    () => concepts.find((c) => c.id === selectedConceptId) || concepts[0],
    [concepts, selectedConceptId]
  );

  const [primaryLang, setPrimaryLang] = useState<Language>('python');
  const [compareLang, setCompareLang] = useState<Language>('java');
  const [codeDrafts, setCodeDrafts] = useState<Record<Language, string>>(() => ({
    ...activeConcept.codes,
  }));
  const [customInput, setCustomInput] = useState<string>(activeConcept.sampleInput || '');
  const [runningLang, setRunningLang] = useState<Language | 'all' | null>(null);
  const [resultsByLang, setResultsByLang] = useState<Partial<Record<Language, ExecutionResponse>>>({});

  useEffect(() => {
    setCodeDrafts({ ...activeConcept.codes });
    setCustomInput(activeConcept.sampleInput || '');
    setResultsByLang({});
  }, [activeConcept]);

  const handleRunSingle = async (lang: Language) => {
    setRunningLang(lang);
    const res = await executeCode({
      mode: 'run',
      problemId: activeConcept.slug,
      language: lang,
      sourceCode: codeDrafts[lang],
      useCustomInput: true,
      customInput,
    });
    setResultsByLang((prev) => ({ ...prev, [lang]: res }));
    setRunningLang(null);
  };

  const handleRunCompareBoth = async () => {
    setRunningLang('all');
    const targets = primaryLang === compareLang ? [primaryLang] : [primaryLang, compareLang];
    const responses = await Promise.all(
      targets.map(async (lang) => {
        const res = await executeCode({
          mode: 'run',
          problemId: activeConcept.slug,
          language: lang,
          sourceCode: codeDrafts[lang],
          useCustomInput: true,
          customInput,
        });
        return [lang, res] as const;
      })
    );
    setResultsByLang((prev) => {
      const next = { ...prev };
      responses.forEach(([l, r]) => {
        next[l] = r;
      });
      return next;
    });
    setRunningLang(null);
  };

  const handleResetConcept = () => {
    setCodeDrafts({ ...activeConcept.codes });
    setResultsByLang({});
  };

  const renderPane = (lang: Language, roleLabel: string, onSelectLang: (l: Language) => void) => {
    const meta = LANGUAGE_METADATA[lang];
    const exec = resultsByLang[lang];
    const isBusy = runningLang === lang || runningLang === 'all';

    return (
      <div className="rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow overflow-hidden flex flex-col min-w-0">
        {/* Pane Header */}
        <div className="p-3 sm:p-4 bg-[#FFF4E6] dark:bg-[#1a1a1a] border-b-2 border-[#171717] dark:border-[#383838] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-white dark:bg-[#242424] neo-border-sm shrink-0">
              {roleLabel}
            </span>
            <select
              value={lang}
              onChange={(e) => onSelectLang(e.target.value as Language)}
              aria-label={`${roleLabel} language`}
              className="px-2.5 py-1 rounded-lg neo-border-sm bg-white dark:bg-[#242424] text-xs font-extrabold text-[#171717] dark:text-white max-w-full min-w-0"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_METADATA[l].name} ({LANGUAGE_METADATA[l].badge})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleRunSingle(lang)}
            className="px-3 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-extrabold flex items-center gap-1.5 neo-btn disabled:opacity-50 shrink-0"
          >
            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />}
            <span>Run {meta.name}</span>
          </button>
        </div>

        {/* Difference Note */}
        <div className="px-4 py-2.5 bg-[#FFF0B3]/50 dark:bg-[#262626] border-b border-gray-200 dark:border-gray-800 text-[11px] font-medium text-[#171717] dark:text-gray-200">
          <strong>{meta.name} Syntax Note:</strong> {activeConcept.differenceNotes[lang]}
        </div>

        {/* Reused UniversalCodeEditor */}
        <div className="h-64 flex min-h-0">
          <UniversalCodeEditor
            value={codeDrafts[lang] || ''}
            onChange={(next) => setCodeDrafts((prev) => ({ ...prev, [lang]: next }))}
            language={lang}
            fontSize={13}
          />
        </div>

        {/* Real Output Pane */}
        <div className="p-3 bg-[#141414] text-gray-200 border-t border-[#2d2d2d] font-mono text-xs space-y-1.5 min-h-[100px]" aria-live="polite">
          <div className="flex items-center justify-between text-[10px] text-gray-400">
            <span className="flex items-center gap-1 uppercase font-bold">
              <Terminal className="w-3 h-3 text-[#D8EEDC]" aria-hidden="true" />
              <span>{meta.name} Output</span>
            </span>
            {exec && (
              <span
                className={`px-2 py-0.5 rounded font-extrabold ${
                  exec.verdict === 'Executed' || exec.verdict === 'Accepted'
                    ? 'bg-[#D8EEDC] text-[#171717]'
                    : 'bg-rose-900 text-rose-100'
                }`}
              >
                {exec.verdict}
                {typeof exec.runtimeMs === 'number' ? ` · ${exec.runtimeMs}ms` : ''}
              </span>
            )}
          </div>

          {!exec ? (
            <p className="text-gray-400 text-[11px]">
              Click Run {meta.name} or Run Side-by-Side to test execution.
            </p>
          ) : exec.errorMessage ? (
            <div role="alert" className="text-rose-300 flex items-start gap-1.5 text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{exec.errorMessage}</span>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap break-words overflow-x-auto text-emerald-300 text-[11px]">
              {exec.compileOutput || exec.stderr || exec.stdout || '(empty output)'}
            </pre>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('languages')}
            aria-label="Back to Programming Tracks"
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-[#171717] dark:text-white shrink-0"
            title="Back to Programming Tracks"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F4A6C1] text-[#171717] neo-border-sm text-[11px] font-extrabold">
                <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Multi-Language Playground</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-emerald-950">
                Java · Python · C · C++ · JS
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
              Compare One Concept Across All 5 Languages
            </h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
              See syntax differences side-by-side and edit code across all 5 languages in our Universal Code Editor.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && onOpenContentStudio && (
            <button
              type="button"
              onClick={onOpenContentStudio}
              className="px-3.5 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
            >
              Manage Playground Concepts
            </button>
          )}
          <button
            type="button"
            onClick={handleResetConcept}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Code</span>
          </button>
          <button
            type="button"
            disabled={runningLang !== null}
            onClick={handleRunCompareBoth}
            className="px-4 py-2 rounded-xl bg-[#171717] text-white neo-border-sm text-xs font-extrabold flex items-center gap-1.5 neo-btn disabled:opacity-50"
          >
            {runningLang === 'all' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Code2 className="w-3.5 h-3.5 text-[#F4A6C1]" aria-hidden="true" />
            )}
            <span>Run Both &amp; Compare Output</span>
          </button>
        </div>
      </div>

      {/* Concept Selector Strip */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
        <div role="group" aria-label="Playground concepts" className="flex flex-wrap items-center gap-2">
          {concepts.map((c) => {
            const active = c.id === activeConcept.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedConceptId(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold neo-border-sm transition-all ${
                  active
                    ? 'bg-[#F4A6C1] text-[#171717] shadow-[1.5px_1.5px_0px_0px_#171717]'
                    : 'bg-[#FFF4E6]/60 dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#FFF0B3]/50'
                }`}
              >
                {c.title}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
          <p className="text-gray-600 dark:text-gray-300 min-w-0">{activeConcept.description}</p>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto shrink-0">
            <label htmlFor="playground-custom-stdin" className="font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">
              Custom stdin:
            </label>
            <input
              id="playground-custom-stdin"
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="(optional stdin)"
              className="px-2.5 py-1 rounded-lg neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] font-mono text-xs w-full sm:w-44 min-w-0"
            />
          </div>
        </div>
      </div>

      {/* Side-by-Side Language Comparison Editors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {renderPane(primaryLang, 'Language A', setPrimaryLang)}
        {renderPane(compareLang, 'Language B', setCompareLang)}
      </div>
    </div>
  );
};

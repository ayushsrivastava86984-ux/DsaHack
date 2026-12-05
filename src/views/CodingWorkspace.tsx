import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Problem, Language, ScreenId, Submission, HelpLevel, MistakeAnalysis } from '../types';
import {
  UniversalCodeEditor,
  UniversalCodeEditorHandle,
  EditorThemeMode,
} from '../components/UniversalCodeEditor';
import { getSavedCodeDraft, saveCodeDraft, clearCodeDraft } from '../services/draftsService';
import { getSavedEditorFontSize, saveEditorFontSize } from '../utils/userData';
import { executeCode, ExecutionResponse } from '../services/executionService';
import { requestMistakeDetective } from '../services/aiMentorService';
import {
  ExtendedSubmission,
  getSubmissionsForProblem,
  recordSubmission,
} from '../services/submissionsService';
import {
  Play,
  Send,
  RotateCcw,
  Bookmark,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowLeft,
  Terminal,
  Code2,
  FileText,
  AlertCircle,
  Loader2,
  Clock,
  Cpu,
  Maximize2,
  Minimize2,
  WrapText,
  Map as MapIcon,
  Search,
  Wand2,
  Sun,
  Moon,
} from 'lucide-react';

interface CodingWorkspaceProps {
  problem: Problem;
  workspaceMode?: 'programming' | 'dsa';
  userId?: string;
  initialLanguage?: Language;
  onLanguageChange?: (lang: Language) => void;
  onNavigate: (screen: ScreenId) => void;
  backScreen?: ScreenId;
  isBookmarked: boolean;
  isSolved: boolean;
  onToggleBookmark: (id: string) => void;
  onProblemSolved: (id: string) => void;
  onSubmissionRecorded?: (submission: ExtendedSubmission) => void;
  onOpenAiMentorWithContext?: (
    problem: Problem,
    code: string,
    lang: Language,
    verdict?: string,
    errorOutput?: string
  ) => void;
}

type ConsoleTabId = 'sample_input' | 'custom_input' | 'expected_output' | 'actual_output' | 'test_results';

const LANGUAGE_OPTIONS: { id: Language; label: string }[] = [
  { id: 'java', label: 'Java (OpenJDK)' },
  { id: 'python', label: 'Python 3' },
  { id: 'c', label: 'C (GCC)' },
  { id: 'cpp', label: 'C++ (GCC)' },
  { id: 'javascript', label: 'JavaScript (Node.js)' },
];

export const CodingWorkspace: React.FC<CodingWorkspaceProps> = ({
  problem,
  workspaceMode,
  userId = 'guest',
  initialLanguage = 'python',
  onLanguageChange,
  onNavigate,
  backScreen = 'dsa_questions',
  isBookmarked,
  isSolved,
  onToggleBookmark,
  onProblemSolved,
  onSubmissionRecorded,
  onOpenAiMentorWithContext,
}) => {
  const problemKey = problem.problemId || problem.id || problem.slug;
  const draftId = problem.id || problemKey;
  const getEmptyStarterComment = (lang: Language) =>
    lang === 'python' ? '# Write your solution here\n' : '// Write your solution here\n';

  const resolvedMode: 'programming' | 'dsa' =
    workspaceMode || (problem.contentType === 'programming' ? 'programming' : 'dsa');
  const isLanguageLocked = resolvedMode === 'programming';
  const effectiveInitialLang: Language = isLanguageLocked
    ? problem.language || initialLanguage
    : initialLanguage;

  const editorHandleRef = useRef<UniversalCodeEditorHandle>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);

  const [selectedLanguage, setSelectedLanguage] = useState<Language>(effectiveInitialLang);
  const [code, setCode] = useState<string>(() => {
    const draft = getSavedCodeDraft(userId, draftId, effectiveInitialLang, problem.title);
    return (
      draft !== null
        ? draft
        : problem.starterCode[effectiveInitialLang] || getEmptyStarterComment(effectiveInitialLang)
    );
  });
  const [draftStatus, setDraftStatus] = useState<'starter' | 'saved'>(() =>
    getSavedCodeDraft(userId, draftId, effectiveInitialLang, problem.title) !== null
      ? 'saved'
      : 'starter'
  );

  // Left panel tabs
  const [activeTab, setActiveTab] = useState<'description' | 'hints' | 'submissions'>('description');
  const [revealedHintIndex, setRevealedHintIndex] = useState<number>(-1);

  // Bottom VS Code console tabs: Sample Input | Custom Input | Expected Output | Actual Output | Test Results
  const sampleExamples = problem.examples || [];
  const [consoleView, setConsoleView] = useState<ConsoleTabId>('sample_input');
  const [activeTestCaseIndex, setActiveTestCaseIndex] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(sampleExamples[0]?.input || '');

  // Monaco Editor preferences
  const [fontSize, setFontSizeState] = useState<number>(() => getSavedEditorFontSize());
  const setFontSize = useCallback((updater: React.SetStateAction<number>) => {
    setFontSizeState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveEditorFontSize(next);
      return next;
    });
  }, []);
  const [editorTheme, setEditorTheme] = useState<EditorThemeMode>('dsahack-dark');
  const [wordWrap, setWordWrap] = useState<boolean>(false);
  const [minimapEnabled, setMinimapEnabled] = useState<boolean>(false);
  const [isFullscreenEditor, setIsFullscreenEditor] = useState<boolean>(false);

  // Resizable panel state (Desktop)
  const [leftPanePct, setLeftPanePct] = useState<number>(42);
  const [consoleHeightPx, setConsoleHeightPx] = useState<number>(250);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Mobile responsive view switcher: Problem statement vs Code Editor vs Test Console
  const [mobileView, setMobileView] = useState<'problem' | 'editor' | 'console'>('problem');

  // Execution & Submission state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<ExecutionResponse | null>(null);
  const [detectiveLevel, setDetectiveLevel] = useState<HelpLevel>(1);
  const [detectiveLoading, setDetectiveLoading] = useState<boolean>(false);
  const [detectiveAnalysis, setDetectiveAnalysis] = useState<MistakeAnalysis | null>(null);
  const [detectiveError, setDetectiveError] = useState<string | null>(null);
  const [submissionHistory, setSubmissionHistory] = useState<ExtendedSubmission[]>(() =>
    getSubmissionsForProblem(userId, problem.id, problemKey)
  );

  const executionMode = problem.executionMode || (resolvedMode === 'programming' ? 'stdin' : 'function');

  // Track desktop breakpoint for split sizing
  useEffect(() => {
    const onResize = () => {
      setIsDesktopViewport(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Allow Escape key to exit fullscreen editor
  useEffect(() => {
    if (!isFullscreenEditor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreenEditor(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenEditor]);

  // Sync language: locked for Programming questions, follows initialLanguage for DSA
  useEffect(() => {
    if (isLanguageLocked && problem.language) {
      setSelectedLanguage(problem.language);
    } else {
      setSelectedLanguage(initialLanguage);
    }
  }, [initialLanguage, isLanguageLocked, problem.language]);

  // Load preserved draft (or language starter code) when problem, user, or language changes
  useEffect(() => {
    const savedDraft = getSavedCodeDraft(userId, draftId, selectedLanguage, problem.title);
    if (savedDraft !== null) {
      setCode(savedDraft);
      setDraftStatus('saved');
    } else {
      setCode(problem.starterCode[selectedLanguage] || getEmptyStarterComment(selectedLanguage));
      setDraftStatus('starter');
    }
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
  }, [userId, draftId, selectedLanguage, problem]);

  // Reset problem-specific UI state when navigating to a different problem
  useEffect(() => {
    setRevealedHintIndex(-1);
    setActiveTestCaseIndex(0);
    setCustomInput((problem.examples || [])[0]?.input || '');
    setConsoleView('sample_input');
    setSubmissionHistory(getSubmissionsForProblem(userId, problem.id, problemKey));
  }, [problem.id, problemKey, userId]);

  // Horizontal splitter drag handler (Desktop)
  const startHorizontalResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const container = splitContainerRef.current;
    if (!container) return;

    const onMouseMove = (moveEv: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const nextPct = ((moveEv.clientX - rect.left) / rect.width) * 100;
      setLeftPanePct(Math.min(65, Math.max(25, nextPct)));
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  const handleHorizontalKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLeftPanePct((prev) => Math.max(25, prev - 2));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLeftPanePct((prev) => Math.min(65, prev + 2));
    }
  }, []);

  // Vertical splitter drag handler (Desktop editor vs console)
  const startVerticalResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const col = rightColumnRef.current;
    if (!col) return;

    const onMouseMove = (moveEv: MouseEvent) => {
      const rect = col.getBoundingClientRect();
      const nextHeight = rect.bottom - moveEv.clientY;
      setConsoleHeightPx(Math.min(Math.max(150, nextHeight), Math.max(220, rect.height - 160)));
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  const handleVerticalKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setConsoleHeightPx((prev) => Math.min(480, prev + 16));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setConsoleHeightPx((prev) => Math.max(150, prev - 16));
    }
  }, []);

  const handleLanguageSelect = (lang: Language) => {
    saveCodeDraft(userId, draftId, selectedLanguage, code, problem.title);
    setSelectedLanguage(lang);
    if (onLanguageChange) {
      onLanguageChange(lang);
    }
  };

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setCode(nextCode);
      saveCodeDraft(userId, draftId, selectedLanguage, nextCode, problem.title);
      setDraftStatus('saved');
    },
    [userId, draftId, problem.title, selectedLanguage]
  );

  const handleResetCode = () => {
    clearCodeDraft(userId, draftId, selectedLanguage);
    const starter = problem.starterCode[selectedLanguage] || getEmptyStarterComment(selectedLanguage);
    setCode(starter);
    setDraftStatus('starter');
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
  };

  const handleRunMistakeDetective = async (overrideLevel?: HelpLevel) => {
    if (!executionResult) return;
    const lvl = overrideLevel ?? detectiveLevel;
    if (overrideLevel) setDetectiveLevel(overrideLevel);
    setDetectiveLoading(true);
    setDetectiveError(null);
    const res = await requestMistakeDetective({
      problem,
      userCode: code,
      language: selectedLanguage,
      executionResult,
      helpLevel: lvl,
    });
    setDetectiveLoading(false);
    if (!res.ok || !res.analysis) {
      setDetectiveAnalysis(null);
      setDetectiveError(
        res.error || 'Mistake Detective is unavailable until GEMINI_API_KEY is configured.'
      );
      return;
    }
    setDetectiveAnalysis(res.analysis);
  };

  const handleRunCode = useCallback(async () => {
    if (isRunning || isSubmitting) return;
    saveCodeDraft(userId, draftId, selectedLanguage, code, problem.title);
    setIsRunning(true);
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
    const useCustomOrNoSample = consoleView === 'custom_input' || sampleExamples.length === 0;
    setConsoleView(useCustomOrNoSample ? 'actual_output' : 'test_results');
    setMobileView('console');

    const result = await executeCode({
      mode: 'run',
      problemId: problem.id || problemKey,
      language: selectedLanguage,
      sourceCode: code,
      executionMode,
      functionName: problem.functionName,
      useCustomInput: useCustomOrNoSample,
      customInput: useCustomOrNoSample ? customInput : undefined,
      sampleTestCases: useCustomOrNoSample
        ? undefined
        : sampleExamples.map((ex) => ({
            input: ex.input,
            expectedOutput: ex.output,
          })),
    });

    setIsRunning(false);
    setExecutionResult(result);
    if (result.verdict === 'Compilation Error' || result.verdict === 'Runtime Error' || result.useCustomInput) {
      setConsoleView('actual_output');
    } else {
      setConsoleView('test_results');
    }
  }, [
    isRunning,
    isSubmitting,
    userId,
    draftId,
    selectedLanguage,
    code,
    problem.title,
    problem.id,
    problem.functionName,
    problemKey,
    executionMode,
    consoleView,
    sampleExamples,
    customInput,
  ]);

  const handleSubmitCode = useCallback(async () => {
    if (isRunning || isSubmitting) return;
    saveCodeDraft(userId, draftId, selectedLanguage, code, problem.title);
    setIsSubmitting(true);
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
    setConsoleView('test_results');
    setMobileView('console');

    const result = await executeCode({
      mode: 'submit',
      problemId: problem.id || problemKey,
      language: selectedLanguage,
      sourceCode: code,
      executionMode,
      functionName: problem.functionName,
    });

    setIsSubmitting(false);
    setExecutionResult(result);

    if (result.verdict !== 'Service Unavailable') {
      const hasValidatedCases = (result.totalCount ?? 0) > 0;
      const mappedStatus: Submission['status'] =
        result.verdict === 'Accepted' && hasValidatedCases
          ? 'Accepted'
          : result.verdict === 'Time Limit Exceeded'
          ? 'Time Limit Exceeded'
          : result.verdict === 'Wrong Answer'
          ? 'Wrong Answer'
          : 'Runtime Error';

      const recorded = await recordSubmission({
        userId,
        problemId: problem.id,
        problemKey,
        problemTitle: problem.title,
        language: selectedLanguage,
        status: mappedStatus,
        runtimeMs: result.runtimeMs,
        memoryKb: result.memoryKb,
        passedCount: result.passedCount,
        totalCount: result.totalCount,
        code,
      });

      setSubmissionHistory(getSubmissionsForProblem(userId, problem.id, problemKey));
      if (onSubmissionRecorded) {
        onSubmissionRecorded(recorded);
      }

      if (result.verdict === 'Accepted' && hasValidatedCases) {
        onProblemSolved(problem.id);
      }
    }
  }, [
    isRunning,
    isSubmitting,
    userId,
    draftId,
    selectedLanguage,
    code,
    problem.title,
    problem.id,
    problem.functionName,
    problemKey,
    executionMode,
    onSubmissionRecorded,
    onProblemSolved,
  ]);

  const getVerdictBadgeClasses = (verdict: ExecutionResponse['verdict']) => {
    if (verdict === 'Accepted' || verdict === 'Executed') {
      return 'bg-[#D8EEDC] text-emerald-950';
    }
    if (verdict === 'Wrong Answer' || verdict === 'Time Limit Exceeded') {
      return 'bg-[#FFF0B3] text-amber-950';
    }
    return 'bg-[#F4A6C1] text-rose-950';
  };

  const safeCaseIdx = sampleExamples.length > 0 ? Math.min(activeTestCaseIndex, sampleExamples.length - 1) : 0;
  const activeExample = sampleExamples[safeCaseIdx];

  return (
    <div
      className={
        isFullscreenEditor
          ? 'fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#171717] overflow-hidden'
          : 'flex flex-col h-[calc(100dvh-4rem)] min-h-[480px] bg-white dark:bg-[#171717] overflow-hidden'
      }
    >
      {/* Top Workspace Header Bar */}
      <div className="h-14 px-2 sm:px-4 bg-[#FFF4E6] dark:bg-[#1e1e1e] border-b-2 border-[#171717] dark:border-[#383838] flex items-center justify-between shrink-0 gap-2">
        {/* Left: Problem Quick Title & Difficulty */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (isFullscreenEditor) {
                setIsFullscreenEditor(false);
              } else {
                onNavigate(backScreen);
              }
            }}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#171717] dark:text-white shrink-0"
            aria-label={
              isFullscreenEditor
                ? 'Exit Fullscreen'
                : backScreen === 'languages' || backScreen === 'programming' || backScreen === 'language_practice'
                ? 'Return to Language Practice'
                : 'Return to DSA Problem Library'
            }
            title={
              isFullscreenEditor
                ? 'Exit Fullscreen'
                : backScreen === 'languages' || backScreen === 'programming' || backScreen === 'language_practice'
                ? 'Return to Language Practice'
                : 'Return to DSA Problem Library'
            }
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            {problem.problemId && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FFF4E6] dark:bg-[#2a2a2a] neo-border-sm text-gray-700 dark:text-gray-300 shrink-0">
                {problem.problemId}
              </span>
            )}
            <h1 className="text-xs sm:text-sm font-extrabold text-[#171717] dark:text-white truncate">
              {problem.title}
            </h1>

            <span
              className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                problem.difficulty === 'Easy'
                  ? 'bg-[#D8EEDC] text-emerald-900'
                  : problem.difficulty === 'Medium'
                  ? 'bg-[#FFF0B3] text-amber-900'
                  : 'bg-[#F4A6C1] text-rose-950'
              }`}
            >
              {problem.difficulty}
            </span>

            {isSolved && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Solved</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (onOpenAiMentorWithContext) {
                onOpenAiMentorWithContext(
                  problem,
                  code,
                  selectedLanguage,
                  executionResult?.verdict,
                  executionResult?.stderr || executionResult?.compileOutput
                );
              }
              onNavigate('ai_mentor');
            }}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm neo-btn text-xs font-bold flex items-center gap-1 sm:gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717]"
            title="Ask AI Mentor for a progressive hint or complexity review"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xs:inline">AI Hint</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(problem.id)}
            className="p-1.5 rounded-lg neo-border-sm bg-white dark:bg-[#2a2a2a] text-[#171717] dark:text-white hover:bg-gray-100"
            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
            aria-label={isBookmarked ? `Remove bookmark for ${problem.title}` : `Bookmark ${problem.title}`}
            aria-pressed={isBookmarked}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'text-amber-500 fill-amber-500' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* MOBILE SEGMENTED VIEW SWITCHER (< lg screens) */}
      {!isFullscreenEditor && (
        <div
          role="tablist"
          aria-label="Workspace sections"
          className="lg:hidden h-10 px-2 bg-[#252525] border-b border-[#383838] flex items-center justify-around shrink-0 text-xs font-bold text-gray-300"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'problem'}
            onClick={() => setMobileView('problem')}
            className={`flex-1 py-1.5 px-2 text-center rounded-md transition-colors flex items-center justify-center gap-1.5 ${
              mobileView === 'problem'
                ? 'bg-[#171717] text-white neo-border-sm font-extrabold'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Description</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'editor'}
            onClick={() => setMobileView('editor')}
            className={`flex-1 py-1.5 px-2 text-center rounded-md transition-colors flex items-center justify-center gap-1.5 ${
              mobileView === 'editor'
                ? 'bg-[#171717] text-white neo-border-sm font-extrabold text-[#F4A6C1]'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Code</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'console'}
            onClick={() => setMobileView('console')}
            className={`flex-1 py-1.5 px-2 text-center rounded-md transition-colors flex items-center justify-center gap-1.5 ${
              mobileView === 'console'
                ? 'bg-[#171717] text-white neo-border-sm font-extrabold'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Console</span>
          </button>
        </div>
      )}

      {/* Main Split Body: Left Description Panel | Resizable Splitter | Right VS Code Workspace */}
      <div ref={splitContainerRef} className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* LEFT PANEL: Problem Details, Progressive Hints & Submissions */}
        {!isFullscreenEditor && (
          <div
            style={isDesktopViewport ? { width: `${leftPanePct}%` } : undefined}
            className={`border-b lg:border-b-0 lg:border-r-2 border-[#171717] dark:border-[#383838] flex flex-col h-full bg-white dark:bg-[#1a1a1a] overflow-hidden shrink-0 ${
              mobileView === 'problem' ? 'flex w-full' : 'hidden lg:flex'
            }`}
          >
            {/* Subheader tabs */}
            <div
              role="tablist"
              aria-label="Problem details tabs"
              className="flex items-center border-b border-gray-200 dark:border-gray-800 px-3 sm:px-4 bg-gray-50/50 dark:bg-[#202020] text-xs font-bold text-gray-600 dark:text-gray-400"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'description'}
                onClick={() => setActiveTab('description')}
                className={`py-3 px-3 border-b-2 transition-colors ${
                  activeTab === 'description'
                    ? 'border-[#F4A6C1] text-[#171717] dark:text-white font-extrabold'
                    : 'border-transparent hover:text-black dark:hover:text-white'
                }`}
              >
                Description
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'hints'}
                onClick={() => setActiveTab('hints')}
                className={`py-3 px-3 border-b-2 transition-colors flex items-center gap-1 ${
                  activeTab === 'hints'
                    ? 'border-[#F4A6C1] text-[#171717] dark:text-white font-extrabold'
                    : 'border-transparent hover:text-black dark:hover:text-white'
                }`}
              >
                <span>Hints ({problem.hints.length})</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#F4A6C1]" aria-hidden="true"></span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'submissions'}
                onClick={() => setActiveTab('submissions')}
                className={`py-3 px-3 border-b-2 transition-colors ${
                  activeTab === 'submissions'
                    ? 'border-[#F4A6C1] text-[#171717] dark:text-white font-extrabold'
                    : 'border-transparent hover:text-black dark:hover:text-white'
                }`}
              >
                Submissions ({submissionHistory.length})
              </button>
            </div>

            {/* Left panel scrollable content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-sm text-[#171717] dark:text-gray-200 leading-relaxed">
              {activeTab === 'description' && (
                <>
                  {/* Problem Header Info */}
                  <div className="space-y-2 pb-4 border-b border-gray-200 dark:border-gray-800">
                    <div className="flex flex-wrap items-center gap-2">
                      {problem.problemId && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-extrabold bg-[#FFF4E6] dark:bg-[#202020] neo-border-sm text-[#171717] dark:text-gray-200">
                          {problem.problemId}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-extrabold ${
                          problem.difficulty === 'Easy'
                            ? 'bg-[#D8EEDC] text-emerald-900'
                            : problem.difficulty === 'Medium'
                            ? 'bg-[#FFF0B3] text-amber-900'
                            : 'bg-[#F4A6C1] text-rose-950'
                        }`}
                      >
                        {problem.difficulty}
                      </span>
                      {(problem.topics && problem.topics.length > 0 ? problem.topics : [problem.topic]).map((t, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-[11px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                        >
                          {t}
                        </span>
                      ))}
                      {problem.level && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#FFF4E6] dark:bg-[#2a2a2a] text-[#171717] dark:text-gray-200">
                          {problem.level}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-[#171717] dark:text-white">
                      {problem.title}
                    </h2>
                  </div>

                  {/* Problem Statement */}
                  <div className="space-y-4">
                    <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm">
                      {problem.description.split('\n\n').map((paragraph, idx) => (
                        <p key={idx} className="whitespace-pre-wrap">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Input Format & Output Format */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#242424] neo-border-sm space-y-1 text-xs">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                        Input Format
                      </h3>
                      <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">
                        {problem.inputFormat ||
                          (executionMode === 'function'
                            ? 'Arguments passed automatically to your solution function matching the examples below.'
                            : 'Standard input (stdin) matching the sample cases below.')}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#242424] neo-border-sm space-y-1 text-xs">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                        Output Format
                      </h3>
                      <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">
                        {problem.outputFormat ||
                          (executionMode === 'function'
                            ? 'Return the computed value directly from your function.'
                            : 'Print the expected output to standard output (stdout).')}
                      </p>
                    </div>
                  </div>

                  {/* Examples */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                      Examples
                    </h3>
                    {sampleExamples.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#242424] neo-border-sm text-xs text-gray-600 dark:text-gray-400">
                        No sample test cases available yet.
                      </div>
                    ) : (
                      sampleExamples.map((ex, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#242424] neo-border-sm space-y-2 text-xs"
                        >
                          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                            Example {idx + 1}
                          </div>
                          <div className="font-mono whitespace-pre-wrap break-words">
                            <strong className="text-gray-700 dark:text-gray-300">Input: </strong>
                            <span>{ex.input !== '' ? ex.input : '(empty)'}</span>
                          </div>
                          <div className="font-mono whitespace-pre-wrap break-words">
                            <strong className="text-gray-700 dark:text-gray-300">Output: </strong>
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                              {ex.output !== '' ? ex.output : '(empty)'}
                            </span>
                          </div>
                          {ex.explanation && (
                            <div className="text-gray-600 dark:text-gray-400 text-[11px] pt-1 border-t border-gray-200 dark:border-gray-700">
                              <strong>Explanation: </strong> {ex.explanation}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Constraints */}
                  <div className="space-y-2 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                      Constraints
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-xs font-mono text-gray-600 dark:text-gray-400">
                      {problem.constraints.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Mobile direct button to code */}
                  <div className="lg:hidden pt-4">
                    <button
                      type="button"
                      onClick={() => setMobileView('editor')}
                      className="w-full py-3 rounded-xl bg-[#F4A6C1] text-[#171717] font-extrabold text-xs neo-border-sm flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_#171717]"
                    >
                      <Code2 className="w-4 h-4" aria-hidden="true" />
                      <span>Open Code Editor</span>
                    </button>
                  </div>
                </>
              )}

              {/* HINTS TAB */}
              {activeTab === 'hints' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-[#FFF0B3] text-[#171717] text-xs font-medium neo-border-sm flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      Progressive hints reveal logic step-by-step without giving away the full answer.
                    </p>
                  </div>

                  {problem.hints.length === 0 ? (
                    <p className="text-xs text-gray-600 dark:text-gray-400">No hints provided for this problem yet.</p>
                  ) : (
                    problem.hints.map((hint, idx) => {
                      const isRevealed = revealedHintIndex >= idx;
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
                        >
                          <div className="p-3 bg-gray-50 dark:bg-[#282828] flex items-center justify-between text-xs font-bold">
                            <span>Hint {idx + 1}</span>
                            {isRevealed ? (
                              <span className="text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">Revealed</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setRevealedHintIndex(Math.max(revealedHintIndex, idx))}
                                className="px-2.5 py-1 rounded bg-[#F4A6C1] text-[#171717] neo-border-sm text-[11px] font-bold neo-btn"
                              >
                                Reveal Hint {idx + 1}
                              </button>
                            )}
                          </div>

                          {isRevealed && (
                            <div className="p-3.5 text-xs text-gray-700 dark:text-gray-200 leading-relaxed border-t border-gray-200 dark:border-gray-700">
                              {hint}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenAiMentorWithContext) {
                        onOpenAiMentorWithContext(problem, code, selectedLanguage);
                      }
                      onNavigate('ai_mentor');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-bold neo-btn text-center"
                  >
                    Still stuck? Ask AI Mentor for tailored intuition
                  </button>
                </div>
              )}

              {/* SUBMISSIONS TAB */}
              {activeTab === 'submissions' && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    History of your submissions for <strong>{problem.title}</strong>:
                  </p>

                  {submissionHistory.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#242424] neo-border-sm text-xs text-gray-600 dark:text-gray-400">
                      No submissions yet. Write your solution in any of the 5 supported languages and click <strong>Submit</strong> to evaluate against hidden tests.
                    </div>
                  ) : (
                    submissionHistory.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-3 rounded-xl bg-gray-50 dark:bg-[#242424] neo-border-sm space-y-2 text-xs"
                      >
                        <div className="flex justify-between items-center font-bold">
                          <span
                            className={`font-extrabold ${
                              sub.status === 'Accepted'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : sub.status === 'Wrong Answer' || sub.status === 'Time Limit Exceeded'
                                ? 'text-amber-800 dark:text-amber-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {sub.status}
                            {typeof sub.passedCount === 'number' && typeof sub.totalCount === 'number'
                              ? ` (${sub.passedCount}/${sub.totalCount})`
                              : ''}
                          </span>
                          <span className="text-gray-600 dark:text-gray-400 font-mono text-[11px]">{sub.timestamp}</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-mono text-gray-600 dark:text-gray-400 text-[11px]">
                            <span className="uppercase font-bold text-[#171717] dark:text-gray-200">
                              {sub.language === 'cpp' ? 'C++' : sub.language}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Runtime: {sub.runtime}</span>
                            <span aria-hidden="true">·</span>
                            <span>Memory: {sub.memory}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              handleLanguageSelect(sub.language);
                              handleCodeChange(sub.code);
                              setMobileView('editor');
                            }}
                            className="text-[11px] font-bold text-[#171717] dark:text-[#F4A6C1] hover:underline"
                          >
                            Load into Editor
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* DESKTOP HORIZONTAL RESIZE SPLITTER */}
        {!isFullscreenEditor && (
          <div
            onMouseDown={startHorizontalResize}
            onKeyDown={handleHorizontalKeyDown}
            tabIndex={0}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize problem description and code editor panels"
            aria-valuenow={Math.round(leftPanePct)}
            aria-valuemin={25}
            aria-valuemax={65}
            title="Drag or use Left/Right arrow keys to resize problem and editor panels"
            className="hidden lg:flex w-1.5 bg-[#2a2a2a] hover:bg-[#F4A6C1] cursor-col-resize transition-colors shrink-0 items-center justify-center"
          >
            <div className="w-0.5 h-8 rounded bg-gray-500/60" />
          </div>
        )}

        {/* RIGHT PANEL: VS Code-Style Monaco Editor & Console */}
        <div
          ref={rightColumnRef}
          className={`flex-1 flex flex-col h-full min-w-0 bg-[#171717] text-gray-100 overflow-hidden ${
            isFullscreenEditor || mobileView !== 'problem' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* VS Code Style Editor Toolbar */}
          <div className="px-2 sm:px-3 py-1.5 bg-[#212121] border-b border-[#333333] flex flex-wrap items-center justify-between shrink-0 text-xs gap-1.5 sm:gap-2">
            {/* Left: Language Selector + Mode & Draft Status */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
              <Code2 className="w-4 h-4 text-[#F4A6C1] shrink-0" aria-hidden="true" />
              {isLanguageLocked ? (
                <span className="px-2 sm:px-2.5 py-1 rounded bg-[#171717] text-[#F4A6C1] border border-[#404040] text-xs font-extrabold truncate">
                  {LANGUAGE_OPTIONS.find((opt) => opt.id === selectedLanguage)?.label ||
                    selectedLanguage.toUpperCase()}
                </span>
              ) : (
                <select
                  aria-label="Select programming language"
                  value={selectedLanguage}
                  onChange={(e) => handleLanguageSelect(e.target.value as Language)}
                  className="bg-[#171717] text-white border border-[#404040] rounded px-2 py-1 text-xs font-bold focus:border-[#F4A6C1] max-w-[155px] xs:max-w-none"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              <span
                className="hidden md:inline px-1.5 py-0.5 rounded bg-[#171717] border border-[#383838] text-[10px] font-mono text-gray-300"
                title={
                  executionMode === 'function'
                    ? 'Platform supplies test cases and invokes your solution function'
                    : 'Program reads from stdin and prints to stdout'
                }
              >
                {executionMode === 'function' ? 'Function Mode' : 'Stdin/Stdout'}
              </span>

              <span className="hidden xl:inline text-[10px] font-mono text-gray-400 truncate">
                {draftStatus === 'saved' ? '● Saved' : 'Starter'}
              </span>
            </div>

            {/* Right: VS Code Controls + Reset + Run + Submit */}
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0 max-w-full">
              {/* Theme Switcher */}
              <button
                type="button"
                onClick={() => setEditorTheme((t) => (t === 'light' ? 'dsahack-dark' : 'light'))}
                className="p-1.5 rounded bg-[#171717] border border-[#383838] hover:border-[#F4A6C1] text-gray-300 hover:text-white transition-colors"
                title={`Switch Editor Theme (Current: ${editorTheme === 'light' ? 'VS Light' : 'DsaHack Dark'})`}
                aria-label="Toggle editor theme"
                aria-pressed={editorTheme === 'light'}
              >
                {editorTheme === 'light' ? <Moon className="w-3.5 h-3.5" aria-hidden="true" /> : <Sun className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>

              {/* Font Size Controls */}
              <div className="flex items-center gap-0.5 px-1 rounded bg-[#171717] border border-[#383838] text-[11px] text-gray-300">
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                  className="px-1.5 py-0.5 rounded hover:bg-[#333333]"
                  title="Decrease font size"
                  aria-label="Decrease editor font size"
                >
                  A-
                </button>
                <span className="font-mono text-[10px] px-0.5">{fontSize}px</span>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                  className="px-1.5 py-0.5 rounded hover:bg-[#333333]"
                  title="Increase font size"
                  aria-label="Increase editor font size"
                >
                  A+
                </button>
              </div>

              {/* Word Wrap Toggle */}
              <button
                type="button"
                onClick={() => setWordWrap((w) => !w)}
                className={`p-1.5 rounded border transition-colors ${
                  wordWrap
                    ? 'bg-[#F4A6C1] text-[#171717] border-[#F4A6C1]'
                    : 'bg-[#171717] text-gray-300 border-[#383838] hover:border-[#F4A6C1]'
                }`}
                title="Toggle Word Wrap"
                aria-label="Toggle Word Wrap"
                aria-pressed={wordWrap}
              >
                <WrapText className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {/* Minimap Toggle */}
              <button
                type="button"
                onClick={() => setMinimapEnabled((m) => !m)}
                className={`hidden sm:inline-flex p-1.5 rounded border transition-colors ${
                  minimapEnabled
                    ? 'bg-[#F4A6C1] text-[#171717] border-[#F4A6C1]'
                    : 'bg-[#171717] text-gray-300 border-[#383838] hover:border-[#F4A6C1]'
                }`}
                title="Toggle Minimap"
                aria-label="Toggle Minimap"
                aria-pressed={minimapEnabled}
              >
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {/* Find & Replace */}
              <button
                type="button"
                onClick={() => editorHandleRef.current?.openFind()}
                className="inline-flex p-1.5 rounded bg-[#171717] border border-[#383838] hover:border-[#F4A6C1] text-gray-300 hover:text-white transition-colors"
                title="Find & Replace (Ctrl/Cmd + F)"
                aria-label="Find and Replace"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {/* Format Code */}
              <button
                type="button"
                onClick={() => editorHandleRef.current?.formatCode()}
                className="inline-flex p-1.5 rounded bg-[#171717] border border-[#383838] hover:border-[#F4A6C1] text-gray-300 hover:text-white transition-colors"
                title="Format Code"
                aria-label="Format Code"
              >
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {/* Reset Starter Code */}
              <button
                type="button"
                onClick={handleResetCode}
                className="px-2 py-1 rounded bg-[#171717] border border-[#383838] hover:border-[#F4A6C1] text-gray-300 hover:text-white transition-colors flex items-center gap-1 text-[11px] font-bold"
                title={`Reset ${selectedLanguage} code to starter template`}
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden md:inline">Reset</span>
              </button>

              {/* Fullscreen Toggle */}
              <button
                type="button"
                onClick={() => setIsFullscreenEditor((fs) => !fs)}
                className="inline-flex p-1.5 rounded bg-[#171717] border border-[#383838] hover:border-[#F4A6C1] text-gray-300 hover:text-white transition-colors"
                title={isFullscreenEditor ? 'Exit Fullscreen' : 'Fullscreen Editor'}
                aria-label="Toggle Fullscreen Editor"
                aria-pressed={isFullscreenEditor}
              >
                {isFullscreenEditor ? <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" /> : <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>

              {/* Toolbar Run & Submit */}
              <button
                type="button"
                onClick={handleRunCode}
                disabled={isRunning || isSubmitting}
                title="Run Code (Ctrl/Cmd + Enter)"
                className="px-2.5 py-1 rounded bg-[#333333] hover:bg-[#444444] text-white font-bold text-xs border border-[#4a4a4a] flex items-center gap-1.5 disabled:opacity-50"
              >
                {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isRunning ? 'Running' : 'Run'}</span>
              </button>

              <button
                type="button"
                onClick={handleSubmitCode}
                disabled={isRunning || isSubmitting}
                title="Submit Code (Ctrl/Cmd + Shift + Enter)"
                className="px-3 py-1 rounded bg-[#F4A6C1] hover:bg-[#f293b2] text-[#171717] font-extrabold text-xs neo-border-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{isSubmitting ? 'Evaluating' : 'Submit'}</span>
              </button>
            </div>
          </div>

          {/* VS Code Monaco Editor Body */}
          <div
            className={`flex-1 flex min-h-0 overflow-hidden ${
              mobileView === 'console' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <UniversalCodeEditor
              ref={editorHandleRef}
              value={code}
              onChange={handleCodeChange}
              language={selectedLanguage}
              fontSize={fontSize}
              theme={editorTheme}
              wordWrap={wordWrap}
              minimap={minimapEnabled}
              onRunShortcut={handleRunCode}
              onSubmitShortcut={handleSubmitCode}
            />
          </div>

          {/* DESKTOP VERTICAL RESIZE SPLITTER */}
          <div
            onMouseDown={startVerticalResize}
            onKeyDown={handleVerticalKeyDown}
            tabIndex={0}
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize code editor and output console panels"
            aria-valuenow={Math.round(consoleHeightPx)}
            aria-valuemin={150}
            aria-valuemax={480}
            title="Drag or use Up/Down arrow keys to resize editor and output console"
            className="hidden lg:flex h-1.5 bg-[#2a2a2a] hover:bg-[#F4A6C1] cursor-row-resize transition-colors shrink-0 items-center justify-center"
          >
            <div className="h-0.5 w-10 rounded bg-gray-500/60" />
          </div>

          {/* BOTTOM VS CODE CONSOLE PANEL: 5 Dedicated Tabs */}
          <div
            style={isDesktopViewport ? { height: `${consoleHeightPx}px` } : undefined}
            className={`bg-[#1e1e1e] border-t border-[#383838] flex-col shrink-0 min-w-0 ${
              mobileView === 'console' ? 'flex flex-1 h-auto min-h-0' : 'hidden lg:flex lg:h-auto'
            }`}
          >
            {/* 5 Console Tabs + Case Selector */}
            <div className="px-3 py-1.5 bg-[#252525] border-b border-[#383838] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div role="tablist" aria-label="Console views" className="flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    { id: 'sample_input', label: 'Sample Input' },
                    { id: 'custom_input', label: 'Custom Input' },
                    { id: 'expected_output', label: 'Expected Output' },
                    { id: 'actual_output', label: 'Actual Output' },
                    { id: 'test_results', label: 'Test Results' },
                  ] as { id: ConsoleTabId; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`console-tab-${tab.id}`}
                    aria-selected={consoleView === tab.id}
                    aria-controls="workspace-console-panel"
                    onClick={() => setConsoleView(tab.id)}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap ${
                      consoleView === tab.id
                        ? tab.id === 'custom_input'
                          ? 'bg-[#171717] text-[#FFF0B3] border border-[#4a4a4a]'
                          : tab.id === 'test_results'
                          ? 'bg-[#171717] text-[#F4A6C1] border border-[#4a4a4a]'
                          : 'bg-[#171717] text-white border border-[#4a4a4a]'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Case Switcher for Sample Input / Expected Output */}
              {(consoleView === 'sample_input' || consoleView === 'expected_output') &&
                sampleExamples.length > 0 && (
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {sampleExamples.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-pressed={safeCaseIdx === idx}
                        onClick={() => setActiveTestCaseIndex(idx)}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors whitespace-nowrap ${
                          safeCaseIdx === idx
                            ? 'bg-[#F4A6C1] text-[#171717]'
                            : 'bg-[#171717] text-gray-300 border border-[#383838] hover:border-[#F4A6C1]'
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                  </div>
                )}
            </div>

            {/* Console Content Body */}
            <div
              id="workspace-console-panel"
              role="tabpanel"
              aria-labelledby={`console-tab-${consoleView}`}
              className="flex-1 p-3 sm:p-4 overflow-y-auto font-mono text-xs space-y-2.5"
            >
              {/* TAB 1: SAMPLE INPUT */}
              {consoleView === 'sample_input' && (
                sampleExamples.length === 0 ? (
                  <div className="p-3 rounded bg-[#141414] text-gray-400 border border-[#2d2d2d]">
                    No sample test cases available yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Sample Input (Case {safeCaseIdx + 1})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomInput(activeExample?.input || '');
                          setConsoleView('custom_input');
                        }}
                        className="text-[10px] font-bold text-[#F4A6C1] hover:underline"
                      >
                        Copy to Custom Input
                      </button>
                    </div>
                    <pre className="p-2.5 rounded bg-[#141414] text-gray-200 border border-[#2d2d2d] whitespace-pre-wrap break-all">
                      {activeExample && activeExample.input !== '' ? activeExample.input : '(empty)'}
                    </pre>
                  </div>
                )
              )}

              {/* TAB 2: CUSTOM INPUT */}
              {consoleView === 'custom_input' && (
                <div className="space-y-2 h-full flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="custom-stdin-input"
                      className="text-[10px] font-bold uppercase tracking-wider text-gray-400"
                    >
                      {executionMode === 'function'
                        ? 'Custom Test Arguments (e.g., nums = [2,7,11,15], target = 9)'
                        : 'Custom Standard Input (stdin) — Click Run to test'}
                    </label>
                    {sampleExamples.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCustomInput(sampleExamples[safeCaseIdx]?.input || '')}
                        className="text-[10px] font-bold text-[#F4A6C1] hover:underline"
                      >
                        Load Case {safeCaseIdx + 1}
                      </button>
                    )}
                  </div>
                  <textarea
                    id="custom-stdin-input"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder={
                      executionMode === 'function'
                        ? 'Enter arguments like: nums = [2,7,11,15], target = 9'
                        : 'Enter custom stdin input here...'
                    }
                    rows={4}
                    className="flex-1 w-full p-2.5 rounded bg-[#141414] text-gray-200 border border-[#2d2d2d] focus:border-[#F4A6C1] resize-none"
                  />
                </div>
              )}

              {/* TAB 3: EXPECTED OUTPUT */}
              {consoleView === 'expected_output' && (
                sampleExamples.length === 0 ? (
                  <div className="p-3 rounded bg-[#141414] text-gray-400 border border-[#2d2d2d]">
                    No sample test cases available yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                        Expected Output (Case {safeCaseIdx + 1})
                      </span>
                      <pre className="p-2.5 rounded bg-[#141414] text-emerald-400 border border-[#2d2d2d] whitespace-pre-wrap break-all">
                        {activeExample && activeExample.output !== '' ? activeExample.output : '(empty)'}
                      </pre>
                    </div>
                    {activeExample?.explanation && (
                      <div className="p-2.5 rounded bg-[#141414] text-gray-300 border border-[#2d2d2d] font-sans text-xs">
                        <strong className="text-gray-400">Explanation: </strong>
                        {activeExample.explanation}
                      </div>
                    )}
                  </div>
                )
              )}

              {/* TAB 4: ACTUAL OUTPUT */}
              {consoleView === 'actual_output' && (
                <div className="space-y-2.5" role="status" aria-live="polite">
                  {isRunning || isSubmitting ? (
                    <div className="flex items-center gap-2.5 text-gray-300 py-4">
                      <Loader2 className="w-4 h-4 animate-spin text-[#F4A6C1]" aria-hidden="true" />
                      <span>Executing code...</span>
                    </div>
                  ) : !executionResult ? (
                    <div className="text-gray-400 py-3">
                      Click <strong className="text-white">Run</strong> to execute your code and inspect actual stdout / errors here.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${getVerdictBadgeClasses(
                            executionResult.verdict
                          )}`}
                        >
                          {executionResult.verdict}
                        </span>
                        {typeof executionResult.runtimeMs === 'number' && (
                          <span className="inline-flex items-center gap-1 text-gray-400 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {executionResult.runtimeMs} ms
                          </span>
                        )}
                        {typeof executionResult.memoryKb === 'number' && executionResult.memoryKb > 0 && (
                          <span className="inline-flex items-center gap-1 text-gray-400 tabular-nums">
                            <Cpu className="w-3 h-3" />
                            {(executionResult.memoryKb / 1024).toFixed(1)} MB
                          </span>
                        )}
                      </div>

                      {executionResult.errorMessage && (
                        <div className="p-3 rounded-lg bg-[#141414] border border-rose-500/40 text-rose-300 flex items-start gap-2 whitespace-pre-wrap break-words">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span className="min-w-0 break-words">{executionResult.errorMessage}</span>
                        </div>
                      )}

                      {executionResult.compileOutput && (
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400 mb-1">
                            Compilation Error
                          </div>
                          <pre className="p-3 rounded-lg bg-[#141414] text-rose-300 border border-[#2d2d2d] whitespace-pre-wrap break-words overflow-x-auto leading-relaxed text-xs">
                            {executionResult.compileOutput}
                          </pre>
                        </div>
                      )}

                      {executionResult.stderr && (
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-1">
                            Runtime Error / Stderr
                          </div>
                          <pre className="p-3 rounded-lg bg-[#141414] text-amber-300 border border-[#2d2d2d] whitespace-pre-wrap break-words overflow-x-auto leading-relaxed text-xs">
                            {executionResult.stderr}
                          </pre>
                        </div>
                      )}

                      {!executionResult.errorMessage && !executionResult.compileOutput && (
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                            Program Output (stdout)
                          </div>
                          <pre className="p-3 rounded-lg bg-[#141414] text-emerald-400 border border-[#2d2d2d] whitespace-pre-wrap break-words overflow-x-auto leading-relaxed text-xs">
                            {executionResult.stdout ||
                              executionResult.results?.[0]?.actualOutput ||
                              '(empty output)'}
                          </pre>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 5: TEST RESULTS */}
              {consoleView === 'test_results' && (
                <div className="space-y-3" role="status" aria-live="polite">
                  {isRunning || isSubmitting ? (
                    <div className="flex items-center gap-2.5 text-gray-300 py-4">
                      <Loader2 className="w-4 h-4 animate-spin text-[#F4A6C1]" aria-hidden="true" />
                      <span>
                        {isSubmitting
                          ? 'Evaluating against test cases...'
                          : 'Running sample test cases...'}
                      </span>
                    </div>
                  ) : !executionResult ? (
                    <div className="text-gray-400 py-3">
                      Click <strong className="text-white">Run</strong> to test sample cases or{' '}
                      <strong className="text-[#F4A6C1]">Submit</strong> to evaluate your solution.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {/* Status & Metrics Row */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${getVerdictBadgeClasses(
                            executionResult.verdict
                          )}`}
                        >
                          {executionResult.verdict}
                        </span>

                        {typeof executionResult.passedCount === 'number' &&
                          typeof executionResult.totalCount === 'number' && (
                            <span className="text-gray-300 font-bold">
                              {executionResult.passedCount} / {executionResult.totalCount} Tests Passed
                            </span>
                          )}

                        {typeof executionResult.runtimeMs === 'number' && (
                          <span className="inline-flex items-center gap-1 text-gray-400 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {executionResult.runtimeMs} ms
                          </span>
                        )}

                        {typeof executionResult.memoryKb === 'number' && executionResult.memoryKb > 0 && (
                          <span className="inline-flex items-center gap-1 text-gray-400 tabular-nums">
                            <Cpu className="w-3 h-3" />
                            {(executionResult.memoryKb / 1024).toFixed(1)} MB
                          </span>
                        )}
                      </div>

                      {executionResult.errorMessage && (
                        <div className="p-3 rounded-lg bg-[#141414] border border-rose-500/40 text-rose-300 flex items-start gap-2 whitespace-pre-wrap break-words">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span className="min-w-0 break-words">{executionResult.errorMessage}</span>
                        </div>
                      )}

                      {executionResult.compileOutput && (
                        <pre className="p-3 rounded-lg bg-[#141414] text-rose-300 border border-[#2d2d2d] whitespace-pre-wrap break-words overflow-x-auto leading-relaxed text-xs">
                          {executionResult.compileOutput}
                        </pre>
                      )}

                      {executionResult.stderr && (
                        <pre className="p-3 rounded-lg bg-[#141414] text-amber-300 border border-[#2d2d2d] whitespace-pre-wrap break-words overflow-x-auto leading-relaxed text-xs">
                          {executionResult.stderr}
                        </pre>
                      )}

                      {/* Sample Test Cases Breakdown */}
                      {executionResult.mode === 'run' &&
                        executionResult.results &&
                        executionResult.results.length > 0 && (
                          <div className="space-y-2">
                            {executionResult.results.map((r) => (
                              <div
                                key={r.caseNumber}
                                className={`p-2.5 rounded-lg bg-[#141414] border space-y-1 ${
                                  r.passed ? 'border-emerald-700/50' : 'border-rose-700/50'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-gray-200 flex items-center gap-1.5">
                                    {r.passed ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                    ) : (
                                      <XCircle className="w-3.5 h-3.5 text-rose-400" />
                                    )}
                                    Case {r.caseNumber}
                                  </span>
                                  <span
                                    className={`text-[10px] font-extrabold ${
                                      r.passed ? 'text-emerald-400' : 'text-rose-400'
                                    }`}
                                  >
                                    {r.status}
                                  </span>
                                </div>
                                <div className="text-[11px] text-gray-400 break-words">
                                  Input: <span className="text-gray-300 break-words">{r.input || '(empty)'}</span>
                                </div>
                                <div className="text-[11px] text-gray-400 break-words">
                                  Output: <span className="text-gray-200 break-words">{r.actualOutput || '(empty)'}</span>
                                </div>
                                {r.expectedOutput !== undefined && (
                                  <div className="text-[11px] text-gray-400 break-words">
                                    Expected: <span className="text-emerald-400 break-words">{r.expectedOutput || '(empty)'}</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Hidden Submit Summary (never exposes hidden test contents) */}
                      {executionResult.mode === 'submit' && !executionResult.errorMessage && (
                        <div className="p-3 rounded-lg bg-[#141414] border border-[#2d2d2d] text-gray-200 space-y-1">
                          {executionResult.verdict === 'Accepted' ? (
                            <p className="text-emerald-400 font-bold">
                              All {executionResult.totalCount} evaluation test cases passed!
                            </p>
                          ) : executionResult.failedCaseNumber ? (
                            <p className="text-amber-300">
                              Evaluation stopped at test case #{executionResult.failedCaseNumber}.
                            </p>
                          ) : null}
                        </div>
                      )}

                      {/* MISTAKE DETECTIVE PANEL ON FAILED RUN/SUBMIT */}
                      {(executionResult.verdict === 'Wrong Answer' ||
                        executionResult.verdict === 'Compilation Error' ||
                        executionResult.verdict === 'Runtime Error' ||
                        executionResult.verdict === 'Time Limit Exceeded') && (
                        <div className="p-3 rounded-xl bg-[#212121] border border-[#F4A6C1]/50 space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-extrabold text-[#F4A6C1]">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Mistake Detective</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1">
                              {([1, 2, 3, 4] as HelpLevel[]).map((lvl) => (
                                <button
                                  key={lvl}
                                  type="button"
                                  aria-label={`Mistake Detective Help Level ${lvl}`}
                                  aria-pressed={detectiveLevel === lvl}
                                  onClick={() => handleRunMistakeDetective(lvl)}
                                  disabled={detectiveLoading}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                    detectiveLevel === lvl && detectiveAnalysis
                                      ? 'bg-[#F4A6C1] text-[#171717] border-[#F4A6C1]'
                                      : 'bg-[#141414] text-gray-300 border-[#383838] hover:border-[#F4A6C1]'
                                  }`}
                                >
                                  L{lvl}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => handleRunMistakeDetective()}
                                disabled={detectiveLoading}
                                className="px-2.5 py-1 rounded bg-[#FFF0B3] text-[#171717] font-extrabold text-[10px] flex items-center gap-1"
                              >
                                {detectiveLoading ? (
                                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span>{detectiveLoading ? 'Analyzing...' : 'Diagnose Error'}</span>
                              </button>
                            </div>
                          </div>

                          {detectiveError && (
                            <div role="alert" className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-200 text-[11px]">
                              {detectiveError}
                            </div>
                          )}

                          {detectiveAnalysis && (
                            <div role="status" aria-live="polite" className="p-3 rounded-lg bg-[#141414] border border-[#2d2d2d] space-y-1.5 text-[11px] font-sans text-gray-200 leading-relaxed">
                              <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-[#2d2d2d]">
                                <span className="px-2 py-0.5 rounded bg-[#D8EEDC] text-[#171717] font-extrabold text-[10px]">
                                  Concept: {detectiveAnalysis.conceptInvolved}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-[#FFF0B3] text-[#171717] font-bold text-[10px]">
                                  Help Level {detectiveAnalysis.helpLevel}
                                </span>
                              </div>
                              <p><strong className="text-[#F4A6C1]">Error:</strong> {detectiveAnalysis.errorExplanation}</p>
                              <p><strong className="text-[#FFF0B3]">Likely Cause:</strong> {detectiveAnalysis.likelyReason}</p>
                              <p><strong className="text-amber-300">Edge Case:</strong> {detectiveAnalysis.edgeCaseMissed}</p>
                              <p><strong className="text-emerald-300">Hint:</strong> {detectiveAnalysis.progressiveHint}</p>
                              <p><strong className="text-sky-300">Revision:</strong> {detectiveAnalysis.recommendedRevision}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

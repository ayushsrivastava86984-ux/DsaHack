import React, { useState, useEffect, useCallback } from 'react';
import { Problem, Language, ScreenId, Submission, HelpLevel, MistakeAnalysis } from '../types';
import { UniversalCodeEditor } from '../components/UniversalCodeEditor';
import { getSavedCodeDraft, saveCodeDraft, clearCodeDraft } from '../services/draftsService';
import { executeCodeWithJudge0, ExecutionResponse } from '../services/judge0Service';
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
  Sparkles,
  ArrowLeft,
  Terminal,
  Code2,
  FileText,
  AlertCircle,
  Loader2,
  Clock,
  Cpu,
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
  onOpenAiMentorWithContext?: (problem: Problem, code: string, lang: Language) => void;
}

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
  const resolvedMode: 'programming' | 'dsa' =
    workspaceMode || (problem.contentType === 'programming' ? 'programming' : 'dsa');
  const isLanguageLocked = resolvedMode === 'programming';
  const effectiveInitialLang: Language = isLanguageLocked
    ? problem.language || initialLanguage
    : initialLanguage;

  const [selectedLanguage, setSelectedLanguage] = useState<Language>(effectiveInitialLang);
  const [code, setCode] = useState<string>(() => {
    const draft = getSavedCodeDraft(userId, problemKey, effectiveInitialLang);
    return draft !== null ? draft : problem.starterCode[effectiveInitialLang] || '';
  });
  const [draftStatus, setDraftStatus] = useState<'starter' | 'saved'>(() =>
    getSavedCodeDraft(userId, problemKey, effectiveInitialLang) !== null ? 'saved' : 'starter'
  );

  const [activeTab, setActiveTab] = useState<'description' | 'hints' | 'submissions'>('description');
  const [revealedHintIndex, setRevealedHintIndex] = useState<number>(-1);

  // Console tabs: sample test cases, custom input, or execution result
  const [consoleView, setConsoleView] = useState<'testcase' | 'custom' | 'result'>('testcase');
  const [activeTestCaseIndex, setActiveTestCaseIndex] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(problem.testCases[0]?.input || '');
  const [fontSize, setFontSize] = useState<number>(13);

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
    const savedDraft = getSavedCodeDraft(userId, problemKey, selectedLanguage);
    if (savedDraft !== null) {
      setCode(savedDraft);
      setDraftStatus('saved');
    } else {
      setCode(problem.starterCode[selectedLanguage] || '// Write your solution here');
      setDraftStatus('starter');
    }
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
  }, [userId, problemKey, selectedLanguage, problem]);

  // Reset problem-specific UI state when navigating to a different problem
  useEffect(() => {
    setRevealedHintIndex(-1);
    setActiveTestCaseIndex(0);
    setCustomInput(problem.testCases[0]?.input || '');
    setConsoleView('testcase');
    setSubmissionHistory(getSubmissionsForProblem(userId, problem.id, problemKey));
  }, [problem.id, problemKey, userId]);

  const handleLanguageSelect = (lang: Language) => {
    // Explicitly persist current draft before switching languages
    saveCodeDraft(userId, problemKey, selectedLanguage, code);
    setSelectedLanguage(lang);
    if (onLanguageChange) {
      onLanguageChange(lang);
    }
  };

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setCode(nextCode);
      saveCodeDraft(userId, problemKey, selectedLanguage, nextCode);
      setDraftStatus('saved');
    },
    [userId, problemKey, selectedLanguage]
  );

  const handleResetCode = () => {
    clearCodeDraft(userId, problemKey, selectedLanguage);
    const starter = problem.starterCode[selectedLanguage] || '';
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

  const handleRunCode = async () => {
    saveCodeDraft(userId, problemKey, selectedLanguage, code);
    setIsRunning(true);
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
    setConsoleView('result');
    setMobileView('console');

    const useCustom = consoleView === 'custom';
    const result = await executeCodeWithJudge0({
      mode: 'run',
      problemId: problem.id || problemKey,
      language: selectedLanguage,
      sourceCode: code,
      useCustomInput: useCustom,
      customInput: useCustom ? customInput : undefined,
      sampleTestCases: useCustom ? undefined : problem.testCases,
    });

    setIsRunning(false);
    setExecutionResult(result);
  };

  const handleSubmitCode = async () => {
    saveCodeDraft(userId, problemKey, selectedLanguage, code);
    setIsSubmitting(true);
    setExecutionResult(null);
    setDetectiveAnalysis(null);
    setDetectiveError(null);
    setConsoleView('result');
    setMobileView('console');

    const result = await executeCodeWithJudge0({
      mode: 'submit',
      problemId: problem.id || problemKey,
      language: selectedLanguage,
      sourceCode: code,
    });

    setIsSubmitting(false);
    setExecutionResult(result);

    if (result.verdict !== 'Service Unavailable') {
      const mappedStatus: Submission['status'] =
        result.verdict === 'Accepted'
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

      if (result.verdict === 'Accepted') {
        onProblemSolved(problem.id);
      }
    }
  };

  const getVerdictBadgeClasses = (verdict: ExecutionResponse['verdict']) => {
    if (verdict === 'Accepted' || verdict === 'Executed') {
      return 'bg-[#D8EEDC] text-emerald-950';
    }
    if (verdict === 'Wrong Answer' || verdict === 'Time Limit Exceeded') {
      return 'bg-[#FFF0B3] text-amber-950';
    }
    return 'bg-[#F4A6C1] text-rose-950';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-white dark:bg-[#171717] overflow-hidden">
      {/* Top Workspace Header Bar */}
      <div className="h-14 px-3 sm:px-4 bg-[#FFF4E6] dark:bg-[#1e1e1e] border-b-2 border-[#171717] dark:border-[#383838] flex items-center justify-between shrink-0 gap-2">
        {/* Left: Problem Quick Title & Difficulty */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => onNavigate(backScreen)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#171717] dark:text-white shrink-0"
            title={
              backScreen === 'languages' || backScreen === 'programming' || backScreen === 'language_practice'
                ? 'Return to Language Practice'
                : 'Return to DSA Problem Library'
            }
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            {problem.problemId && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FFF4E6] dark:bg-[#2a2a2a] neo-border-sm text-gray-700 dark:text-gray-300 shrink-0">
                {problem.problemId}
              </span>
            )}
            <span className="text-xs sm:text-sm font-extrabold text-[#171717] dark:text-white truncate">
              {problem.title}
            </span>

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
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Solved</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Ask AI Mentor button */}
          <button
            onClick={() => {
              if (onOpenAiMentorWithContext) {
                onOpenAiMentorWithContext(problem, code, selectedLanguage);
              }
              onNavigate('ai_mentor');
            }}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm neo-btn text-xs font-bold flex items-center gap-1 sm:gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717]"
            title="Ask AI Mentor for a progressive hint or complexity review"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">AI Hint</span>
          </button>

          {/* Bookmark Button */}
          <button
            onClick={() => onToggleBookmark(problem.id)}
            className="p-1.5 rounded-lg neo-border-sm bg-white dark:bg-[#2a2a2a] text-[#171717] dark:text-white hover:bg-gray-100"
            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
            aria-label="Bookmark Problem"
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'text-amber-500 fill-amber-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* MOBILE SEGMENTED VIEW SWITCHER (< lg screens) */}
      <div className="lg:hidden h-10 px-2 bg-[#252525] border-b border-[#383838] flex items-center justify-around shrink-0 text-xs font-bold text-gray-300">
        <button
          onClick={() => setMobileView('problem')}
          className={`flex-1 py-1.5 px-2 text-center rounded-md transition-colors flex items-center justify-center gap-1.5 ${
            mobileView === 'problem'
              ? 'bg-[#171717] text-white neo-border-sm font-extrabold'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Description</span>
        </button>

        <button
          onClick={() => setMobileView('editor')}
          className={`flex-1 py-1.5 px-2 text-center rounded-md transition-colors flex items-center justify-center gap-1.5 ${
            mobileView === 'editor'
              ? 'bg-[#171717] text-white neo-border-sm font-extrabold text-[#F4A6C1]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Code</span>
        </button>

        <button
          onClick={() => setMobileView('console')}
          className={`flex-1 py-1.5 px-2 text-center rounded-md transition-colors flex items-center justify-center gap-1.5 ${
            mobileView === 'console'
              ? 'bg-[#171717] text-white neo-border-sm font-extrabold'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Console</span>
        </button>
      </div>

      {/* Main Split Body: Left Description Panel | Right Universal Code Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* LEFT PANEL: Problem Details & Progressive Hints */}
        <div
          className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r-2 border-[#171717] dark:border-[#383838] flex flex-col h-full bg-white dark:bg-[#1a1a1a] overflow-hidden ${
            mobileView === 'problem' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Subheader tabs */}
          <div className="flex items-center border-b border-gray-200 dark:border-gray-800 px-3 sm:px-4 bg-gray-50/50 dark:bg-[#202020] text-xs font-bold text-gray-500">
            <button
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
              onClick={() => setActiveTab('hints')}
              className={`py-3 px-3 border-b-2 transition-colors flex items-center gap-1 ${
                activeTab === 'hints'
                  ? 'border-[#F4A6C1] text-[#171717] dark:text-white font-extrabold'
                  : 'border-transparent hover:text-black dark:hover:text-white'
              }`}
            >
              <span>Hints ({problem.hints.length})</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A6C1]"></span>
            </button>
            <button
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
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Input Format
                    </h4>
                    <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">
                      {problem.inputFormat || 'Provided according to the sample test cases below.'}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#242424] neo-border-sm space-y-1 text-xs">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Output Format
                    </h4>
                    <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">
                      {problem.outputFormat || 'Return or print the expected output matching the sample test cases.'}
                    </p>
                  </div>
                </div>

                {/* Examples */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Examples
                  </h4>
                  {problem.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#242424] neo-border-sm space-y-2 text-xs"
                    >
                      <div className="font-mono">
                        <strong className="text-gray-700 dark:text-gray-300">Input: </strong>
                        <span>{ex.input}</span>
                      </div>
                      <div className="font-mono">
                        <strong className="text-gray-700 dark:text-gray-300">Output: </strong>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">{ex.output}</span>
                      </div>
                      {ex.explanation && (
                        <div className="text-gray-500 dark:text-gray-400 text-[11px] pt-1 border-t border-gray-200 dark:border-gray-700">
                          <strong>Explanation: </strong> {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Constraints */}
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Constraints
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 text-xs font-mono text-gray-600 dark:text-gray-400">
                    {problem.constraints.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>

                {/* Mobile direct button to code */}
                <div className="lg:hidden pt-4">
                  <button
                    onClick={() => setMobileView('editor')}
                    className="w-full py-3 rounded-xl bg-[#F4A6C1] text-[#171717] font-extrabold text-xs neo-border-sm flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_#171717]"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>Open Code Editor</span>
                  </button>
                </div>
              </>
            )}

            {/* HINTS TAB */}
            {activeTab === 'hints' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[#FFF0B3] text-[#171717] text-xs font-medium neo-border-sm flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                  <p>
                    Progressive hints reveal logic step-by-step without giving away the full answer.
                  </p>
                </div>

                {problem.hints.length === 0 ? (
                  <p className="text-xs text-gray-500">No hints provided for this problem yet.</p>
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
                            <span className="text-emerald-600 text-[10px] font-bold">Revealed</span>
                          ) : (
                            <button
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
                <p className="text-xs text-gray-500 dark:text-gray-400">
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
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : sub.status === 'Wrong Answer' || sub.status === 'Time Limit Exceeded'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {sub.status}
                          {typeof sub.passedCount === 'number' && typeof sub.totalCount === 'number'
                            ? ` (${sub.passedCount}/${sub.totalCount})`
                            : ''}
                        </span>
                        <span className="text-gray-400 font-mono text-[11px]">{sub.timestamp}</span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-gray-600 dark:text-gray-400 text-[11px]">
                          <span className="uppercase font-bold text-[#171717] dark:text-gray-200">
                            {sub.language === 'cpp' ? 'C++' : sub.language}
                          </span>
                          <span>·</span>
                          <span>Runtime: {sub.runtime}</span>
                          <span>·</span>
                          <span>Memory: {sub.memory}</span>
                        </div>

                        <button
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

        {/* RIGHT PANEL: Universal Code Editor & Console */}
        <div
          className={`lg:col-span-7 flex flex-col h-full bg-[#171717] text-gray-100 overflow-hidden ${
            mobileView !== 'problem' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Editor Header Bar */}
          <div className="h-11 px-3 sm:px-4 bg-[#212121] border-b border-[#333333] flex items-center justify-between shrink-0 text-xs gap-2">
            {/* Language Badge (locked in Programming mode) OR Universal 5-Language Dropdown (in DSA mode) */}
            <div className="flex items-center gap-2 min-w-0">
              <Code2 className="w-4 h-4 text-[#F4A6C1] shrink-0" />
              {isLanguageLocked ? (
                <span className="px-2.5 py-1 rounded bg-[#171717] text-[#F4A6C1] border border-[#404040] text-xs font-extrabold">
                  {LANGUAGE_OPTIONS.find((opt) => opt.id === selectedLanguage)?.label || selectedLanguage.toUpperCase()}
                </span>
              ) : (
                <select
                  aria-label="Select programming language"
                  value={selectedLanguage}
                  onChange={(e) => handleLanguageSelect(e.target.value as Language)}
                  className="bg-[#171717] text-white border border-[#404040] rounded px-2 py-1 text-xs font-bold focus:outline-none focus:border-[#F4A6C1]"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              <span className="hidden sm:inline text-[10px] font-mono text-gray-400 truncate">
                {draftStatus === 'saved' ? '● Draft preserved' : 'Starter template'}
              </span>
            </div>

            {/* Font & Reset Controls */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="flex items-center gap-1 text-[11px] text-gray-400">
                <button
                  onClick={() => setFontSize(Math.max(11, fontSize - 1))}
                  className="px-1.5 py-0.5 rounded hover:bg-[#333333]"
                  title="Smaller font"
                >
                  A-
                </button>
                <span className="font-mono">{fontSize}px</span>
                <button
                  onClick={() => setFontSize(Math.min(18, fontSize + 1))}
                  className="px-1.5 py-0.5 rounded hover:bg-[#333333]"
                  title="Larger font"
                >
                  A+
                </button>
              </div>

              <button
                onClick={handleResetCode}
                className="p-1 rounded hover:bg-[#333333] text-gray-400 hover:text-white transition-colors"
                title={`Reset ${selectedLanguage} code to starter template`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Universal Syntax-Highlighted Code Editor Body */}
          <div
            className={`flex-1 flex min-h-0 overflow-hidden ${
              mobileView === 'console' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <UniversalCodeEditor
              value={code}
              onChange={handleCodeChange}
              language={selectedLanguage}
              fontSize={fontSize}
            />
          </div>

          {/* BOTTOM PANEL: Sample Testcases, Custom Input, Execution Results & Run/Submit */}
          <div
            className={`bg-[#1e1e1e] border-t-2 border-[#383838] flex flex-col shrink-0 ${
              mobileView === 'console' ? 'flex-1 h-auto min-h-0' : 'h-60 sm:h-64'
            }`}
          >
            {/* Testcase Tabs & Execution Toolbar */}
            <div className="px-3 sm:px-4 py-2 bg-[#252525] border-b border-[#383838] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {problem.testCases.map((tc, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setConsoleView('testcase');
                      setActiveTestCaseIndex(idx);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap ${
                      consoleView === 'testcase' && activeTestCaseIndex === idx
                        ? 'bg-[#171717] text-white neo-border-sm'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Case {idx + 1}
                  </button>
                ))}

                <button
                  onClick={() => setConsoleView('custom')}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap ${
                    consoleView === 'custom'
                      ? 'bg-[#171717] text-[#FFF0B3] neo-border-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Custom Input
                </button>

                <button
                  onClick={() => setConsoleView('result')}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                    consoleView === 'result'
                      ? 'bg-[#171717] text-[#F4A6C1] neo-border-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  <span>Execution Result</span>
                </button>
              </div>

              {/* Run & Submit Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRunCode}
                  disabled={isRunning || isSubmitting}
                  className="px-3 py-1.5 rounded-lg bg-[#333333] hover:bg-[#444444] text-white font-bold text-xs neo-border-sm flex items-center gap-1.5 disabled:opacity-50 min-h-[34px]"
                >
                  {isRunning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>{isRunning ? 'Running...' : 'Run'}</span>
                </button>

                <button
                  onClick={handleSubmitCode}
                  disabled={isRunning || isSubmitting}
                  className="px-3.5 sm:px-4 py-1.5 rounded-lg bg-[#F4A6C1] hover:bg-[#f293b2] text-[#171717] font-extrabold text-xs neo-border-sm neo-btn flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717] disabled:opacity-50 min-h-[34px]"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{isSubmitting ? 'Evaluating...' : 'Submit'}</span>
                </button>
              </div>
            </div>

            {/* Console Content Body */}
            <div className="flex-1 p-3 sm:p-4 overflow-y-auto font-mono text-xs space-y-2.5">
              {consoleView === 'testcase' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                      Sample Input (Case {activeTestCaseIndex + 1})
                    </label>
                    <div className="p-2.5 rounded bg-[#141414] text-gray-200 border border-[#2d2d2d] whitespace-pre-wrap break-all">
                      {problem.testCases[activeTestCaseIndex]?.input || 'No sample input'}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                      Expected Output
                    </label>
                    <div className="p-2.5 rounded bg-[#141414] text-emerald-400 border border-[#2d2d2d] whitespace-pre-wrap break-all">
                      {problem.testCases[activeTestCaseIndex]?.expectedOutput || 'No expected output'}
                    </div>
                  </div>
                </div>
              )}

              {consoleView === 'custom' && (
                <div className="space-y-2 h-full flex flex-col">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="custom-stdin-input"
                      className="text-[10px] font-bold uppercase tracking-wider text-gray-400"
                    >
                      Custom Standard Input (stdin) — Click Run to test against this input
                    </label>
                    <button
                      onClick={() => setCustomInput(problem.testCases[activeTestCaseIndex]?.input || '')}
                      className="text-[10px] font-bold text-[#F4A6C1] hover:underline"
                    >
                      Load Case {activeTestCaseIndex + 1}
                    </button>
                  </div>
                  <textarea
                    id="custom-stdin-input"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="Enter custom stdin input here..."
                    rows={4}
                    className="flex-1 w-full p-2.5 rounded bg-[#141414] text-gray-200 border border-[#2d2d2d] focus:outline-none focus:border-[#F4A6C1] resize-none"
                  />
                </div>
              )}

              {consoleView === 'result' && (
                <div className="space-y-3">
                  {isRunning || isSubmitting ? (
                    <div className="flex items-center gap-2.5 text-gray-300 py-4">
                      <Loader2 className="w-4 h-4 animate-spin text-[#F4A6C1]" />
                      <span>
                        {isSubmitting
                          ? 'Evaluating against private hidden test cases on Judge0...'
                          : 'Executing code via Supabase Edge Function & Judge0...'}
                      </span>
                    </div>
                  ) : !executionResult ? (
                    <div className="text-gray-400 py-4">
                      Click <strong className="text-white">Run</strong> to execute against sample tests or custom input, or{' '}
                      <strong className="text-[#F4A6C1]">Submit</strong> to evaluate against hidden test cases.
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

                      {/* Service Unavailable / Error Message */}
                      {executionResult.errorMessage && (
                        <div className="p-3 rounded-lg bg-[#141414] border border-rose-500/40 text-rose-300 flex items-start gap-2 whitespace-pre-wrap">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{executionResult.errorMessage}</span>
                        </div>
                      )}

                      {/* Compiler / Runtime Error Output */}
                      {executionResult.compileOutput && (
                        <pre className="p-3 rounded-lg bg-[#141414] text-rose-300 border border-[#2d2d2d] whitespace-pre-wrap leading-relaxed text-xs">
                          {executionResult.compileOutput}
                        </pre>
                      )}

                      {executionResult.stderr && (
                        <pre className="p-3 rounded-lg bg-[#141414] text-amber-300 border border-[#2d2d2d] whitespace-pre-wrap leading-relaxed text-xs">
                          {executionResult.stderr}
                        </pre>
                      )}

                      {/* Custom Input Stdout */}
                      {executionResult.useCustomInput && !executionResult.errorMessage && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            Program Output (stdout)
                          </div>
                          <pre className="p-3 rounded-lg bg-[#141414] text-emerald-400 border border-[#2d2d2d] whitespace-pre-wrap leading-relaxed text-xs">
                            {executionResult.stdout || '(empty output)'}
                          </pre>
                        </div>
                      )}

                      {/* Sample Test Cases Breakdown */}
                      {!executionResult.useCustomInput &&
                        executionResult.mode === 'run' &&
                        executionResult.results &&
                        executionResult.results.length > 0 && (
                          <div className="space-y-2">
                            {executionResult.results.map((r) => (
                              <div
                                key={r.caseNumber}
                                className="p-2.5 rounded-lg bg-[#141414] border border-[#2d2d2d] space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-gray-200">
                                    Sample Case {r.caseNumber}
                                  </span>
                                  <span
                                    className={`text-[10px] font-extrabold ${
                                      r.passed ? 'text-emerald-400' : 'text-rose-400'
                                    }`}
                                  >
                                    {r.status}
                                  </span>
                                </div>
                                <div className="text-[11px] text-gray-400">
                                  Output: <span className="text-gray-200">{r.actualOutput || '(empty)'}</span>
                                </div>
                                {r.expectedOutput && (
                                  <div className="text-[11px] text-gray-400">
                                    Expected: <span className="text-emerald-400">{r.expectedOutput}</span>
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
                              All {executionResult.totalCount} hidden test cases passed!
                            </p>
                          ) : executionResult.failedCaseNumber ? (
                            <p className="text-amber-300">
                              Evaluation stopped at private test case #{executionResult.failedCaseNumber}.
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
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3 h-3" />
                                )}
                                <span>{detectiveLoading ? 'Analyzing...' : 'Diagnose Error'}</span>
                              </button>
                            </div>
                          </div>

                          {detectiveError && (
                            <div className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-200 text-[11px]">
                              {detectiveError}
                            </div>
                          )}

                          {detectiveAnalysis && (
                            <div className="p-3 rounded-lg bg-[#141414] border border-[#2d2d2d] space-y-1.5 text-[11px] font-sans text-gray-200 leading-relaxed">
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

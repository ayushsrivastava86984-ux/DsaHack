import React, { useEffect, useMemo, useState } from 'react';
import { AssessmentAttempt, Language, Problem, ScreenId } from '../types';
import {
  getAssessmentForTopic,
  getLessonForTopic,
  getMasteryThreshold,
  getTopicProgress,
  getUserAssessmentAttempts,
  markTopicLearnCompleted,
  recordKnowledgeCheckPass,
  submitTopicAssessmentAttempt,
} from '../services/learningProgressService';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';

export type LearningStage = 'learn' | 'practise' | 'master';

interface TopicLearningHubProps {
  userId: string;
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  topicProblems: Problem[];
  solvedIds: string[];
  activeStage: LearningStage;
  onStageChange: (stage: LearningStage) => void;
  onNavigate?: (screen: ScreenId) => void;
  onSelectProblem?: (problem: Problem) => void;
  onProgressUpdated?: () => void;
  practiseContent: React.ReactNode;
}

export const TopicLearningHub: React.FC<TopicLearningHubProps> = ({
  userId,
  section,
  language,
  topic,
  topicProblems,
  solvedIds,
  activeStage,
  onStageChange,
  onNavigate,
  onSelectProblem,
  onProgressUpdated,
  practiseContent,
}) => {
  const effectiveTopic = topic && topic !== 'All' && topic !== 'All Problems' ? topic : 'Core Foundations';
  const lesson = useMemo(
    () => getLessonForTopic(section, effectiveTopic, language),
    [section, effectiveTopic, language]
  );
  const assessment = useMemo(
    () => getAssessmentForTopic(section, effectiveTopic, language),
    [section, effectiveTopic, language]
  );

  const masteryThreshold = getMasteryThreshold();

  const [progress, setProgress] = useState(() =>
    getTopicProgress(userId, section, effectiveTopic, language)
  );
  const [checkSelections, setCheckSelections] = useState<Record<string, number>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [latestAttempt, setLatestAttempt] = useState<AssessmentAttempt | null>(null);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);

  useEffect(() => {
    setProgress(getTopicProgress(userId, section, effectiveTopic, language));
    setCheckSelections({});
    setQuizAnswers({});
    const past = getUserAssessmentAttempts(userId).find(
      (a) =>
        a.section === section &&
        a.topic.toLowerCase() === effectiveTopic.toLowerCase() &&
        (section === 'dsa' || a.language === language)
    );
    setLatestAttempt(past || null);
  }, [userId, section, effectiveTopic, language]);

  const solvedInTopic = useMemo(
    () => topicProblems.filter((p) => solvedIds.includes(p.id)).length,
    [topicProblems, solvedIds]
  );

  const practisePct =
    topicProblems.length > 0 ? Math.round((solvedInTopic / topicProblems.length) * 100) : 0;

  const handleCheckAnswer = (checkId: string, optionIdx: number, correctIdx: number) => {
    setCheckSelections((prev) => ({ ...prev, [checkId]: optionIdx }));
    if (optionIdx === correctIdx) {
      const updated = recordKnowledgeCheckPass(userId, section, effectiveTopic, checkId, language);
      setProgress(updated);
      onProgressUpdated?.();
    }
  };

  const handleCompleteLearn = () => {
    const allCheckIds = lesson.knowledgeChecks.map((k) => k.id);
    const updated = markTopicLearnCompleted(userId, section, effectiveTopic, language, allCheckIds);
    setProgress(updated);
    onProgressUpdated?.();
  };

  const handleSubmitMasterQuiz = async () => {
    setIsSubmittingQuiz(true);
    try {
      const attempt = await submitTopicAssessmentAttempt({
        userId,
        assessment,
        selectedAnswers: quizAnswers,
      });
      setLatestAttempt(attempt);
      setProgress(getTopicProgress(userId, section, effectiveTopic, language));
      onProgressUpdated?.();
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const allQuizAnswered =
    assessment.questions.length > 0 &&
    assessment.questions.every((q) => typeof quizAnswers[q.id] === 'number');

  return (
    <div className="space-y-4">
      {/* 3-Stage LEARN -> PRACTISE -> MASTER Stepper Strip */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#FFF0B3] text-[#171717] neo-border-sm">
              Guided Mastery Flow
            </span>
            <h2 className="text-sm sm:text-base font-extrabold text-[#171717] dark:text-white">
              {effectiveTopic}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span
              className={`px-2 py-0.5 rounded neo-border-sm ${
                progress.learnCompleted
                  ? 'bg-[#D8EEDC] text-emerald-950'
                  : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-gray-600 dark:text-gray-300'
              }`}
            >
              Learn: {progress.learnCompleted ? 'Completed' : 'In Progress'}
            </span>
            <span className="px-2 py-0.5 rounded neo-border-sm bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 font-mono">
              Practise: {solvedInTopic}/{topicProblems.length}
            </span>
            <span
              className={`px-2 py-0.5 rounded neo-border-sm font-mono ${
                progress.masterPassed
                  ? 'bg-[#D8EEDC] text-emerald-950'
                  : 'bg-[#F4A6C1]/40 text-[#171717] dark:text-white'
              }`}
            >
              Master: {progress.masterBestScore > 0 ? `${progress.masterBestScore}%` : 'Pending'} (Goal {masteryThreshold}%)
            </span>
          </div>
        </div>

        <div role="tablist" aria-label="Topic learning stages" className="grid grid-cols-3 gap-1.5 sm:gap-3">
          <button
            type="button"
            role="tab"
            id="tab-stage-learn"
            aria-selected={activeStage === 'learn'}
            aria-controls="panel-stage-learn"
            onClick={() => onStageChange('learn')}
            className={`p-2 sm:p-3 rounded-xl neo-border-sm text-left transition-all flex items-center justify-between gap-1 sm:gap-2 min-w-0 ${
              activeStage === 'learn'
                ? 'bg-[#FFF0B3] text-[#171717] neo-shadow-sm font-extrabold'
                : 'bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#FFF0B3]/40'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <div className="truncate min-w-0">
                <div className="text-[11px] sm:text-xs font-extrabold truncate">1. Learn</div>
                <div className="hidden sm:block text-[10px] opacity-80 truncate">
                  Concept &amp; Examples
                </div>
              </div>
            </div>
            {progress.learnCompleted && <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 shrink-0" aria-hidden="true" />}
          </button>

          <button
            type="button"
            role="tab"
            id="tab-stage-practise"
            aria-selected={activeStage === 'practise'}
            aria-controls="panel-stage-practise"
            onClick={() => onStageChange('practise')}
            className={`p-2 sm:p-3 rounded-xl neo-border-sm text-left transition-all flex items-center justify-between gap-1 sm:gap-2 min-w-0 ${
              activeStage === 'practise'
                ? 'bg-[#F4A6C1] text-[#171717] neo-shadow-sm font-extrabold'
                : 'bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#F4A6C1]/30'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Code2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <div className="truncate min-w-0">
                <div className="text-[11px] sm:text-xs font-extrabold truncate">2. Practise</div>
                <div className="hidden sm:block text-[10px] opacity-80 truncate">
                  {topicProblems.length} Coding Problems
                </div>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold shrink-0">{practisePct}%</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-stage-master"
            aria-selected={activeStage === 'master'}
            aria-controls="panel-stage-master"
            onClick={() => onStageChange('master')}
            className={`p-2 sm:p-3 rounded-xl neo-border-sm text-left transition-all flex items-center justify-between gap-1 sm:gap-2 min-w-0 ${
              activeStage === 'master'
                ? 'bg-[#D8EEDC] text-[#171717] neo-shadow-sm font-extrabold'
                : 'bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#D8EEDC]/40'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <div className="truncate min-w-0">
                <div className="text-[11px] sm:text-xs font-extrabold truncate">3. Master</div>
                <div className="hidden sm:block text-[10px] opacity-80 truncate">
                  Quiz &amp; Readiness
                </div>
              </div>
            </div>
            {progress.masterPassed && <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 shrink-0" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* STAGE 1: LEARN */}
      {activeStage === 'learn' && (
        <div id="panel-stage-learn" role="tabpanel" aria-labelledby="tab-stage-learn" className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-800">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Stage 1 · Guided Lesson
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-[#171717] dark:text-white mt-0.5">
                  {lesson.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{lesson.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('visual_lab')}
                    className="px-3 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold flex items-center gap-1.5 neo-btn"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Open Visual Code Lab</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCompleteLearn}
                  className={`px-3.5 py-2 rounded-xl neo-border-sm text-xs font-extrabold flex items-center gap-1.5 neo-btn ${
                    progress.learnCompleted
                      ? 'bg-[#D8EEDC] text-emerald-950'
                      : 'bg-[#171717] text-white'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{progress.learnCompleted ? 'Learn Completed' : 'Mark Lesson Complete'}</span>
                </button>
              </div>
            </div>

            {/* Concept Explanation & Real-World Analogy */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 min-w-0 space-y-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    Simple Explanation
                  </h4>
                  <p className="text-sm text-[#171717] dark:text-gray-200 leading-relaxed">
                    {lesson.explanation}
                  </p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    Syntax &amp; Key Rules
                  </h4>
                  <ul className="space-y-2">
                    {lesson.syntaxRules.map((rule, i) => (
                      <li
                        key={i}
                        className="p-2.5 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#1a1a1a] neo-border-sm text-xs font-medium text-[#171717] dark:text-gray-200 flex items-start gap-2"
                      >
                        <span className="w-5 h-5 rounded-md bg-[#FFF0B3] text-[#171717] font-mono font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-950">
                    <Lightbulb className="w-4 h-4" />
                    <span>Real-World Analogy</span>
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-950 font-medium">
                    {lesson.analogy}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F4A6C1]/30 dark:bg-rose-950/30 neo-border-sm space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-900 dark:text-rose-300">
                    <AlertCircle className="w-4 h-4" />
                    <span>Common Beginner Mistakes</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#171717] dark:text-gray-200 list-disc pl-4">
                    {lesson.commonMistakes.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Code Examples + Step-by-Step Walkthrough */}
            {lesson.codeExamples.map((ex, idx) => (
              <div
                key={idx}
                className="rounded-xl neo-border-sm overflow-hidden bg-[#171717] text-gray-100"
              >
                <div className="px-4 py-2.5 bg-[#212121] border-b border-[#333333] flex items-center justify-between text-xs font-bold">
                  <span className="text-[#FFF0B3]">{ex.title}</span>
                  <span className="font-mono text-[10px] text-gray-400">Worked Example</span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <pre className="lg:col-span-7 min-w-0 p-3 sm:p-4 font-mono text-xs leading-relaxed overflow-x-auto border-b lg:border-b-0 lg:border-r border-[#2f2f2f]">
                    {ex.code}
                  </pre>
                  <div className="lg:col-span-5 min-w-0 p-3 sm:p-4 bg-[#1d1d1d] space-y-3 text-xs">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                        Expected Output
                      </div>
                      <pre className="p-2 rounded bg-[#141414] border border-[#2d2d2d] text-emerald-300 font-mono text-[11px] whitespace-pre-wrap">
                        {ex.output}
                      </pre>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#F4A6C1] mb-1">
                        Step-by-Step Walkthrough
                      </div>
                      <ol className="space-y-1 list-decimal pl-4 text-gray-300 text-[11px] leading-relaxed">
                        {ex.walkthrough.map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Short Knowledge Checks */}
            <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-[#9d2757] dark:text-[#F4A6C1]" aria-hidden="true" />
                  <span>Quick Knowledge Check</span>
                </h4>
                <span className="text-[11px] font-mono text-gray-600 dark:text-gray-400">
                  {progress.completedCheckIds.length}/{lesson.knowledgeChecks.length} Checked
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lesson.knowledgeChecks.map((kc) => {
                  const chosen = checkSelections[kc.id];
                  const answered = typeof chosen === 'number';
                  const isCorrect = answered && chosen === kc.correctIndex;

                  return (
                    <div
                      key={kc.id}
                      className="p-4 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] neo-border-sm space-y-3"
                    >
                      <p className="text-xs font-bold text-[#171717] dark:text-white">
                        {kc.question}
                      </p>
                      <div className="space-y-1.5">
                        {kc.options.map((opt, oIdx) => {
                          const selectedThis = chosen === oIdx;
                          let cls =
                            'bg-white dark:bg-[#242424] text-[#171717] dark:text-gray-200 hover:bg-[#FFF0B3]/40';
                          if (answered && oIdx === kc.correctIndex) {
                            cls = 'bg-[#D8EEDC] text-emerald-950 font-extrabold';
                          } else if (selectedThis && oIdx !== kc.correctIndex) {
                            cls = 'bg-rose-100 text-rose-900 font-bold';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              aria-pressed={selectedThis}
                              onClick={() => handleCheckAnswer(kc.id, oIdx, kc.correctIndex)}
                              className={`w-full text-left px-3 py-2 rounded-lg neo-border-sm text-xs transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div
                          role="status"
                          aria-live="polite"
                          className={`p-2.5 rounded-lg text-[11px] font-medium flex items-start gap-1.5 ${
                            isCorrect
                              ? 'bg-[#D8EEDC] text-emerald-950'
                              : 'bg-[#FFF0B3] text-amber-950'
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <span>{kc.explanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCompleteLearn}
                className="px-4 py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-extrabold flex items-center gap-1.5 neo-btn"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                <span>{progress.learnCompleted ? 'Lesson Completed' : 'Save Learn Progress'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleCompleteLearn();
                  onStageChange('practise');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-black flex items-center gap-1.5 neo-btn shadow-[2px_2px_0px_0px_#171717]"
              >
                <span>Proceed to Stage 2: Practise ({topicProblems.length} Problems)</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: PRACTISE (preserves existing question list & filters cleanly) */}
      {activeStage === 'practise' && (
        <div id="panel-stage-practise" role="tabpanel" aria-labelledby="tab-stage-practise">
          {practiseContent}
        </div>
      )}

      {/* STAGE 3: MASTER */}
      {activeStage === 'master' && (
        <div id="panel-stage-master" role="tabpanel" aria-labelledby="tab-stage-master" className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-800">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Stage 3 · Topic Mastery Assessment
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-[#171717] dark:text-white mt-0.5">
                  {assessment.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  Score at least <strong>{masteryThreshold}%</strong> on the concept assessment and solve practice problems to unlock mastery for <strong>{effectiveTopic}</strong>.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="px-3 py-2 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold">
                  Practise Solved: <span className="font-mono">{solvedInTopic}/{topicProblems.length}</span>
                </div>
                <div
                  className={`px-3 py-2 rounded-xl neo-border-sm text-xs font-extrabold ${
                    progress.masterPassed
                      ? 'bg-[#D8EEDC] text-emerald-950'
                      : 'bg-[#FFF0B3] text-amber-950'
                  }`}
                >
                  {progress.masterPassed ? 'Mastery Unlocked' : `Target: ${masteryThreshold}%`}
                </div>
              </div>
            </div>

            {/* Latest Assessment Result Card */}
            {latestAttempt && (
              <div
                role="status"
                aria-live="polite"
                className={`p-4 rounded-xl neo-border-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  latestAttempt.passed
                    ? 'bg-[#D8EEDC] text-[#171717]'
                    : 'bg-[#FFF0B3] text-[#171717]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {latestAttempt.passed ? (
                      <Award className="w-5 h-5 text-emerald-800" aria-hidden="true" />
                    ) : (
                      <Target className="w-5 h-5 text-amber-800" aria-hidden="true" />
                    )}
                    <span className="text-sm font-black">
                      Latest Score: {latestAttempt.scorePct}% ({latestAttempt.correctCount}/{latestAttempt.totalCount} Correct)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white text-[10px] font-extrabold neo-border-sm">
                      {latestAttempt.passed ? 'MASTERED' : 'NEEDS REVISION'}
                    </span>
                  </div>
                  {latestAttempt.weakConcepts.length > 0 && (
                    <p className="text-xs font-medium">
                      Weak Concepts Detected: <strong>{latestAttempt.weakConcepts.join(', ')}</strong> — review Stage 1 (Learn) or open Smart Revision.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!latestAttempt.passed && (
                    <button
                      type="button"
                      onClick={() => onStageChange('learn')}
                      className="px-3 py-1.5 rounded-lg bg-white text-[#171717] neo-border-sm text-xs font-bold"
                    >
                      Revise Concept
                    </button>
                  )}
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('smart_revision')}
                      className="px-3 py-1.5 rounded-lg bg-[#171717] text-white neo-border-sm text-xs font-bold"
                    >
                      Open Smart Revision
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Assessment Questions */}
            <div className="space-y-4">
              {assessment.questions.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const showResult = Boolean(latestAttempt);
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] neo-border-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-[#171717] dark:text-white">
                        Q{qIdx + 1}. {q.question}
                      </p>
                      {q.conceptTag && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white dark:bg-[#242424] neo-border-sm shrink-0">
                          {q.conceptTag}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = chosen === oIdx;
                        let style =
                          'bg-white dark:bg-[#242424] text-[#171717] dark:text-gray-200 hover:bg-[#FFF0B3]/30';
                        if (isSelected && !showResult) {
                          style = 'bg-[#F4A6C1] text-[#171717] font-extrabold';
                        } else if (showResult && oIdx === q.correctIndex) {
                          style = 'bg-[#D8EEDC] text-emerald-950 font-extrabold';
                        } else if (showResult && isSelected && oIdx !== q.correctIndex) {
                          style = 'bg-rose-100 text-rose-900 font-bold';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className={`p-3 rounded-xl neo-border-sm text-left text-xs transition-colors flex items-center justify-between gap-2 ${style}`}
                          >
                            <span>{opt}</span>
                            {showResult && oIdx === q.correctIndex && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                            )}
                            {showResult && isSelected && oIdx !== q.correctIndex && (
                              <XCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {showResult && typeof chosen === 'number' && (
                      <p className="text-[11px] text-gray-600 dark:text-gray-300 pt-1">
                        <strong>Explanation:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers({});
                  setLatestAttempt(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Answers</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {topicProblems[0] && onSelectProblem && onNavigate && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProblem(topicProblems[0]);
                      onNavigate('problem_detail');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Coding Challenge</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!allQuizAnswered || isSubmittingQuiz}
                  onClick={handleSubmitMasterQuiz}
                  className="px-5 py-2.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-black neo-btn shadow-[2px_2px_0px_0px_#171717] disabled:opacity-50"
                >
                  {isSubmittingQuiz ? 'Evaluating...' : 'Submit Mastery Assessment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

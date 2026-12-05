import React, { useMemo } from 'react';
import { Language, Problem, ScreenId } from '../types';
import { computeStudentSkillMap } from '../services/skillAnalyticsService';
import { LANGUAGE_METADATA } from '../data/programmingData';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';

interface SkillMapPageProps {
  userId: string;
  problems: Problem[];
  solvedIds: string[];
  onNavigate: (screen: ScreenId) => void;
  onSelectLanguage?: (lang: Language) => void;
  onSelectTopic?: (topic: string) => void;
}

export const SkillMapPage: React.FC<SkillMapPageProps> = ({
  userId,
  problems,
  solvedIds,
  onNavigate,
  onSelectLanguage,
  onSelectTopic,
}) => {
  const skillMap = useMemo(
    () => computeStudentSkillMap(userId, problems, solvedIds),
    [userId, problems, solvedIds]
  );

  const handleNextStepClick = () => {
    const rec = skillMap.recommendedNextStep;
    if (rec.targetLanguage && onSelectLanguage) {
      onSelectLanguage(rec.targetLanguage);
      return;
    }
    if (rec.targetTopic && onSelectTopic && rec.targetScreen === 'dsa_questions') {
      onSelectTopic(rec.targetTopic);
      return;
    }
    onNavigate(rec.targetScreen);
  };

  const progPct =
    skillMap.programmingSummary.total > 0
      ? Math.round((skillMap.programmingSummary.solved / skillMap.programmingSummary.total) * 100)
      : 0;
  const dsaPct =
    skillMap.dsaSummary.total > 0
      ? Math.round((skillMap.dsaSummary.solved / skillMap.dsaSummary.total) * 100)
      : 0;

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-label="Back to Dashboard"
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-[#171717] dark:text-white shrink-0"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#D8EEDC] text-[#171717] neo-border-sm text-[11px] font-extrabold">
                <BarChart3 className="w-3.5 h-3.5 text-emerald-900" aria-hidden="true" />
                <span>Personal Skill Map</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF0B3] text-[#171717]">
                100% Real Activity Metrics
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
              Your Programming &amp; DSA Mastery Analytics
            </h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
              Tracks Programming (5 independent languages) and DSA Academy separately from your actual submissions, lessons, and mastery quizzes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('smart_revision')}
          className="px-4 py-2.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-black neo-btn flex items-center gap-1.5 shrink-0 shadow-[2px_2px_0px_0px_#171717]"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Open Smart Revision Queue</span>
        </button>
      </div>

      {/* Empty State Banner for New Students */}
      {!skillMap.hasActivity && (
        <div className="p-6 rounded-2xl bg-[#FFF0B3] text-[#171717] neo-border neo-shadow flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-black text-sm">
              <Compass className="w-5 h-5" aria-hidden="true" />
              <span>Your Skill Map Starts Clear — Record Real Activity to Populate Metrics</span>
            </div>
            <p className="text-xs leading-relaxed">
              No synthetic scores are generated here. Complete a Stage 1 Lesson, submit a solution in the Code Workspace, or take a Stage 3 Mastery Quiz to see live accuracy, strong/weak topics, and improvement trends.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('languages')}
              className="px-4 py-2 rounded-xl bg-[#171717] text-white neo-border-sm text-xs font-extrabold"
            >
              Start Programming Track
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dsa_topics')}
              className="px-4 py-2 rounded-xl bg-white text-[#171717] neo-border-sm text-xs font-extrabold"
            >
              Start DSA Track
            </button>
          </div>
        </div>
      )}

      {/* Top Row: Independent Programming Progress | Independent DSA Progress | Accuracy & Improvement */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Programming Overall
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FFF0B3] text-[#171717] text-[10px] font-black neo-border-sm">
              5 Languages
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#171717] dark:text-white tabular-nums">
              {skillMap.programmingSummary.solved}
            </span>
            <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
              / {skillMap.programmingSummary.total} Solved ({progPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div className="h-full bg-[#F4A6C1] rounded-full" style={{ width: `${progPct}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-bold text-gray-600 dark:text-gray-300">
            <div>Learn: {skillMap.programmingSummary.learnCompleted}</div>
            <div>Mastered: {skillMap.programmingSummary.masterPassed}</div>
            <div>
              Acc:{' '}
              {skillMap.programmingSummary.accuracyPct !== null
                ? `${skillMap.programmingSummary.accuracyPct}%`
                : '—'}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              DSA Academy Overall
            </span>
            <span className="px-2 py-0.5 rounded bg-[#D8EEDC] text-[#171717] text-[10px] font-black neo-border-sm">
              Algorithms
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#171717] dark:text-white tabular-nums">
              {skillMap.dsaSummary.solved}
            </span>
            <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
              / {skillMap.dsaSummary.total} Solved ({dsaPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div className="h-full bg-[#D8EEDC] rounded-full" style={{ width: `${dsaPct}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-bold text-gray-600 dark:text-gray-300">
            <div>Learn: {skillMap.dsaSummary.learnCompleted}</div>
            <div>Mastered: {skillMap.dsaSummary.masterPassed}</div>
            <div>
              Acc:{' '}
              {skillMap.dsaSummary.accuracyPct !== null
                ? `${skillMap.dsaSummary.accuracyPct}%`
                : '—'}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Accuracy &amp; Assessments
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm">
              <div className="text-[10px] font-bold text-gray-600 dark:text-gray-400 uppercase">Submission Acc</div>
              <div className="text-2xl font-black text-[#171717] dark:text-white mt-0.5 font-mono">
                {skillMap.overallAccuracyPct !== null ? `${skillMap.overallAccuracyPct}%` : '—'}
              </div>
              <div className="text-[10px] text-gray-600 dark:text-gray-400">{skillMap.totalSubmissions} total runs</div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm">
              <div className="text-[10px] font-bold text-gray-600 dark:text-gray-400 uppercase">Quiz Average</div>
              <div className="text-2xl font-black text-[#171717] dark:text-white mt-0.5 font-mono">
                {skillMap.assessmentAveragePct !== null ? `${skillMap.assessmentAveragePct}%` : '—'}
              </div>
              <div className="text-[10px] text-gray-600 dark:text-gray-400">{skillMap.recentAttempts.length} quizzes</div>
            </div>
          </div>
          <div className="text-xs font-bold text-[#171717] dark:text-gray-200">
            Recent Accuracy Trend:{' '}
            {skillMap.recentImprovementDeltaPct === null ? (
              <span className="text-gray-600 dark:text-gray-400 font-normal">Needs 4+ submissions</span>
            ) : (
              <span
                className={
                  skillMap.recentImprovementDeltaPct >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }
              >
                {skillMap.recentImprovementDeltaPct >= 0 ? '+' : ''}
                {skillMap.recentImprovementDeltaPct}% vs earlier attempts
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Data-Driven Recommended Next Step */}
      <div className="p-5 rounded-2xl bg-[#D8EEDC] text-[#171717] neo-border neo-shadow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-950">
            <Target className="w-4 h-4" aria-hidden="true" />
            <span>Recommended Next Step</span>
          </div>
          <h2 className="text-lg font-black">{skillMap.recommendedNextStep.title}</h2>
          <p className="text-xs text-emerald-950 max-w-2xl">{skillMap.recommendedNextStep.reason}</p>
        </div>
        <button
          type="button"
          onClick={handleNextStepClick}
          className="px-5 py-2.5 rounded-xl bg-[#171717] text-white neo-border-sm text-xs font-extrabold neo-btn flex items-center gap-2 shrink-0"
        >
          <span>{skillMap.recommendedNextStep.actionLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Language-Wise Progress + Difficulty Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 min-w-0 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
            Language-Wise Programming Progress
          </h2>
          <div className="space-y-3">
            {skillMap.languageStats.map((ls) => {
              const meta = LANGUAGE_METADATA[ls.language];
              const pct = ls.totalProblems > 0 ? Math.round((ls.solved / ls.totalProblems) * 100) : 0;
              return (
                <div
                  key={ls.language}
                  className="p-3 rounded-xl bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] neo-border-sm space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded font-black text-[10px] text-[#171717] neo-border-sm"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.name}
                      </span>
                      <span className="font-mono text-gray-600 dark:text-gray-400">
                        Learn {ls.topicsLearnDone}/{ls.totalTopics} · Mastered {ls.topicsMastered}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-[#171717] dark:text-white">
                      {ls.solved}/{ls.totalProblems} Solved ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 min-w-0 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
            Difficulty Distribution (Programming + DSA)
          </h2>

          <div className="space-y-4">
            {(['Easy', 'Medium', 'Hard'] as const).map((diff) => {
              const st = skillMap.difficultyStats[diff];
              const pct = st.total > 0 ? Math.round((st.solved / st.total) * 100) : 0;
              const barColor =
                diff === 'Easy' ? '#D8EEDC' : diff === 'Medium' ? '#FFF0B3' : '#F4A6C1';
              return (
                <div key={diff} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span>{diff}</span>
                    <span className="font-mono">
                      {st.solved} / {st.total} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-gray-100 dark:bg-gray-800 neo-border-sm overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="p-3 rounded-xl bg-[#D8EEDC]/60 dark:bg-emerald-950/30 neo-border-sm space-y-1">
              <div className="flex items-center gap-1 text-xs font-extrabold text-emerald-900 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Strong Topics ({skillMap.strongTopics.length})</span>
              </div>
              <p className="text-[11px] text-gray-700 dark:text-gray-300">
                {skillMap.strongTopics.length > 0
                  ? skillMap.strongTopics.slice(0, 4).map((t) => t.topic).join(', ')
                  : 'Complete a topic assessment or achieve 75%+ accuracy to unlock.'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#F4A6C1]/30 dark:bg-rose-950/30 neo-border-sm space-y-1">
              <div className="flex items-center gap-1 text-xs font-extrabold text-rose-900 dark:text-rose-300">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Weak Topics ({skillMap.weakTopics.length})</span>
              </div>
              <p className="text-[11px] text-gray-700 dark:text-gray-300">
                {skillMap.weakTopics.length > 0
                  ? skillMap.weakTopics.slice(0, 4).map((t) => t.topic).join(', ')
                  : 'No weak topics flagged right now.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Topic-Wise DSA Progress Grid */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
            DSA Topic-Wise Breakdown
          </h2>
          <span className="text-[11px] font-mono text-gray-600 dark:text-gray-400">
            Mastery Goal: {skillMap.masteryThreshold}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {skillMap.dsaTopics.map((dt) => {
            const pct = dt.totalProblems > 0 ? Math.round((dt.solved / dt.totalProblems) * 100) : 0;
            return (
              <button
                type="button"
                key={dt.topic}
                onClick={() => {
                  onSelectTopic?.(dt.topic);
                  onNavigate('dsa_questions');
                }}
                className="w-full text-left p-3.5 rounded-xl bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] neo-border-sm hover:bg-[#FFF0B3]/40 cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-[#171717] dark:text-white truncate">
                    {dt.topic}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      dt.status === 'strong'
                        ? 'bg-[#D8EEDC] text-emerald-950'
                        : dt.status === 'weak'
                        ? 'bg-[#F4A6C1] text-rose-950'
                        : dt.status === 'developing'
                        ? 'bg-[#FFF0B3] text-amber-950'
                        : 'bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {dt.status}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                  <div className="h-full bg-[#171717] dark:bg-[#F4A6C1]" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-gray-600 dark:text-gray-400">
                  <span>{dt.solved}/{dt.totalProblems} Solved</span>
                  <span>Quiz: {dt.masterBestScore > 0 ? `${dt.masterBestScore}%` : '—'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Assessment Attempts Log */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-[#9d2757] dark:text-[#F4A6C1]" aria-hidden="true" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
            Recent Topic Mastery Assessments
          </h2>
        </div>

        {skillMap.recentAttempts.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] neo-border-sm text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>No assessments completed yet. Open Stage 3 (Master) on any Programming or DSA topic to test yourself.</span>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden space-y-2.5">
              {skillMap.recentAttempts.map((att) => (
                <div
                  key={att.id}
                  className="p-3 rounded-xl bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] neo-border-sm space-y-1.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono uppercase text-[10px] text-gray-600 dark:text-gray-400">
                        {att.section === 'programming' ? att.language || 'PROG' : 'DSA'}
                      </span>
                      <div className="font-bold text-[#171717] dark:text-white truncate">{att.topic}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                        att.passed ? 'bg-[#D8EEDC] text-emerald-950' : 'bg-[#FFF0B3] text-amber-950'
                      }`}
                    >
                      {att.passed ? 'Mastered' : 'Revise'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold">
                      {att.scorePct}% ({att.correctCount}/{att.totalCount})
                    </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      Weak: {att.weakConcepts.length > 0 ? att.weakConcepts.join(', ') : 'None'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop / Tablet Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2 pr-3">Track</th>
                    <th className="py-2 pr-3">Topic</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">Result</th>
                    <th className="py-2">Weak Concepts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {skillMap.recentAttempts.map((att) => (
                    <tr key={att.id}>
                      <td className="py-2.5 pr-3 font-mono uppercase text-[11px]">
                        {att.section === 'programming' ? att.language || 'PROG' : 'DSA'}
                      </td>
                      <td className="py-2.5 pr-3 font-bold">{att.topic}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold">
                        {att.scorePct}% ({att.correctCount}/{att.totalCount})
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            att.passed ? 'bg-[#D8EEDC] text-emerald-950' : 'bg-[#FFF0B3] text-amber-950'
                          }`}
                        >
                          {att.passed ? 'Mastered' : 'Revise'}
                        </span>
                      </td>
                      <td className="py-2.5 text-gray-600 dark:text-gray-400">
                        {att.weakConcepts.length > 0 ? att.weakConcepts.join(', ') : 'None'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

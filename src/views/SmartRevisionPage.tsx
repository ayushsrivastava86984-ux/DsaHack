import React, { useMemo, useState } from 'react';
import {
  Language,
  Problem,
  RevisionReasonType,
  ScreenId,
  SmartRevisionItem,
} from '../types';
import {
  buildAndSyncSmartRevisionQueue,
  findSimilarProblemForRevision,
  updateRevisionItemStatus,
} from '../services/revisionService';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';

interface SmartRevisionPageProps {
  userId: string;
  problems: Problem[];
  solvedIds: string[];
  onNavigate: (screen: ScreenId) => void;
  onSelectProblem: (problem: Problem | string) => void;
  onSelectLanguage?: (lang: Language) => void;
  onSelectTopic?: (topic: string) => void;
}

const REASON_LABELS: Record<RevisionReasonType, { label: string; badgeClass: string }> = {
  repeated_mistake: {
    label: 'Repeated Mistakes',
    badgeClass: 'bg-[#F4A6C1] text-[#171717]',
  },
  wrong_answer: {
    label: 'Needs Retry',
    badgeClass: 'bg-rose-100 text-rose-900',
  },
  weak_topic: {
    label: 'Weak Topic Accuracy',
    badgeClass: 'bg-[#FFF0B3] text-[#171717]',
  },
  below_mastery: {
    label: 'Below Mastery Quiz Goal',
    badgeClass: 'bg-[#FFF0B3] text-[#171717]',
  },
  stale_topic: {
    label: 'Stale (>7 Days Unpracticed)',
    badgeClass: 'bg-gray-200 text-[#171717]',
  },
};

export const SmartRevisionPage: React.FC<SmartRevisionPageProps> = ({
  userId,
  problems,
  solvedIds,
  onNavigate,
  onSelectProblem,
  onSelectLanguage,
  onSelectTopic,
}) => {
  const [sectionFilter, setSectionFilter] = useState<'all' | 'programming' | 'dsa'>('all');
  const [statusTab, setStatusTab] = useState<'pending' | 'resolved'>('pending');
  const [refreshTick, setRefreshTick] = useState(0);

  const items: SmartRevisionItem[] = useMemo(() => {
    void refreshTick;
    return buildAndSyncSmartRevisionQueue(userId, problems, solvedIds);
  }, [userId, problems, solvedIds, refreshTick]);

  const [overrideItems, setOverrideItems] = useState<SmartRevisionItem[] | null>(null);
  const activeItems = overrideItems ?? items;

  const filteredItems = useMemo(
    () =>
      activeItems.filter((item) => {
        if (item.status !== statusTab) return false;
        if (sectionFilter !== 'all' && item.section !== sectionFilter) return false;
        return true;
      }),
    [activeItems, statusTab, sectionFilter]
  );

  const pendingCount = activeItems.filter((i) => i.status === 'pending').length;
  const resolvedCount = activeItems.filter((i) => i.status === 'resolved').length;
  const highPriorityCount = activeItems.filter(
    (i) => i.status === 'pending' && i.priority === 'high'
  ).length;

  const handleToggleResolve = (item: SmartRevisionItem) => {
    const nextStatus = item.status === 'pending' ? 'resolved' : 'pending';
    const nextList = updateRevisionItemStatus(userId, item.id, nextStatus, problems, solvedIds);
    setOverrideItems(nextList);
  };

  const handleOpenTopicTrack = (item: SmartRevisionItem) => {
    if (item.section === 'programming') {
      if (item.language && onSelectLanguage) {
        onSelectLanguage(item.language);
      } else {
        onNavigate('languages');
      }
      return;
    }
    if (onSelectTopic) {
      onSelectTopic(item.topic);
    } else {
      onNavigate('dsa_questions');
    }
  };

  const handleRetryQuestion = (item: SmartRevisionItem) => {
    if (item.problemId) {
      onSelectProblem(item.problemId);
      return;
    }
    const fallback = findSimilarProblemForRevision(item, problems, solvedIds);
    if (fallback) onSelectProblem(fallback);
    else handleOpenTopicTrack(item);
  };

  const handleSolveSimilar = (item: SmartRevisionItem) => {
    const similar = findSimilarProblemForRevision(item, problems, solvedIds);
    if (similar) {
      onSelectProblem(similar);
    } else {
      handleOpenTopicTrack(item);
    }
  };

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
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F4A6C1] text-[#171717] neo-border-sm text-[11px] font-extrabold">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Smart Revision System</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-emerald-950">
                Rule-Based Weakness Detection
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
              Targeted Concept &amp; Mistake Revision Queue
            </h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
              Automatically flags wrong answers, repeated failures (&ge;2 non-accepted runs), weak/below-mastery topics, and topics unpracticed for &gt;7 days.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOverrideItems(null);
              setRefreshTick((t) => t + 1);
            }}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Re-scan Activity</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('skill_map')}
            className="px-4 py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
          >
            View Personal Skill Map →
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Pending Revisions
            </p>
            <p className="text-2xl font-black text-[#171717] dark:text-white mt-0.5">
              {pendingCount} Items
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FFF0B3] neo-border-sm flex items-center justify-center text-[#171717]">
            <Target className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              High Priority Alerts
            </p>
            <p className="text-2xl font-black text-rose-700 dark:text-[#F4A6C1] mt-0.5">
              {highPriorityCount} Focus Now
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F4A6C1] neo-border-sm flex items-center justify-center text-[#171717]">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#D8EEDC] text-[#171717] neo-border neo-shadow flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-950">
              Resolved &amp; Improved
            </p>
            <p className="text-2xl font-black mt-0.5">{resolvedCount} Completed</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center text-emerald-800">
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow">
        <div role="tablist" aria-label="Revision queue status" className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'pending'}
            onClick={() => setStatusTab('pending')}
            className={`px-3.5 py-1.5 rounded-xl neo-border-sm transition-colors ${
              statusTab === 'pending'
                ? 'bg-[#171717] text-white'
                : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200'
            }`}
          >
            Pending Queue ({pendingCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'resolved'}
            onClick={() => setStatusTab('resolved')}
            className={`px-3.5 py-1.5 rounded-xl neo-border-sm transition-colors ${
              statusTab === 'resolved'
                ? 'bg-[#D8EEDC] text-[#171717]'
                : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200'
            }`}
          >
            Resolved ({resolvedCount})
          </button>
        </div>

        <div role="group" aria-label="Filter by learning track" className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {(['all', 'programming', 'dsa'] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              aria-pressed={sectionFilter === sec}
              onClick={() => setSectionFilter(sec)}
              className={`px-3 py-1.5 rounded-lg neo-border-sm capitalize ${
                sectionFilter === sec
                  ? 'bg-[#F4A6C1] text-[#171717] font-extrabold'
                  : 'bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-300'
              }`}
            >
              {sec === 'all' ? 'All Sections' : sec === 'programming' ? 'Programming' : 'DSA Academy'}
            </button>
          ))}
        </div>
      </div>

      {/* Revision Queue List or Clean Empty State */}
      {filteredItems.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#D8EEDC] neo-border-sm flex items-center justify-center mx-auto text-emerald-900">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-[#171717] dark:text-white">
            {statusTab === 'pending'
              ? 'No Pending Weaknesses Detected Right Now'
              : 'No Resolved Revision Items Yet'}
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400 max-w-lg mx-auto leading-relaxed">
            {statusTab === 'pending'
              ? 'Smart Revision only flags items based on real coding submissions, quiz assessments, and timestamps. Keep practising in Programming or DSA tracks—any failed attempts or weak topics will appear here automatically.'
              : 'Once you fix a flagged problem, pass a mastery quiz, or mark a pending revision complete, your before/after accuracy will be tracked here.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('languages')}
              className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
            >
              Practise Programming Tracks
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dsa_topics')}
              className="px-4 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
            >
              Practise DSA Topics
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const reasonMeta = REASON_LABELS[item.reasonType];
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
                      <span className="px-2 py-0.5 rounded bg-[#171717] text-white uppercase">
                        {item.section === 'programming'
                          ? `${(item.language || 'Prog').toUpperCase()} · Programming`
                          : 'DSA Academy'}
                      </span>
                      <span className={`px-2 py-0.5 rounded neo-border-sm ${reasonMeta.badgeClass}`}>
                        {reasonMeta.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded neo-border-sm uppercase text-[10px] ${
                          item.priority === 'high'
                            ? 'bg-rose-600 text-white'
                            : item.priority === 'medium'
                            ? 'bg-[#FFF0B3] text-[#171717]'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.priority} priority
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-extrabold text-[#171717] dark:text-white">
                      {item.problemTitle ? `${item.problemTitle} (${item.topic})` : item.topic}
                    </h2>
                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                      <strong>Why flagged:</strong> {item.reasonDetail}
                    </p>
                  </div>

                  {/* Pre / Post Accuracy & Status Toggle */}
                  <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 shrink-0">
                    {typeof item.preAccuracy === 'number' && (
                      <div className="px-3 py-1.5 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm text-xs font-mono font-bold">
                        Baseline: {item.preAccuracy}%
                        {typeof item.postAccuracy === 'number' && (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {' '}
                            → Now: {item.postAccuracy}%
                          </span>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleResolve(item)}
                      className={`px-3 py-1.5 rounded-xl neo-border-sm text-xs font-extrabold flex items-center gap-1.5 ${
                        item.status === 'pending'
                          ? 'bg-[#D8EEDC] text-[#171717] neo-btn'
                          : 'bg-gray-100 dark:bg-[#1a1a1a] text-gray-700 dark:text-gray-200'
                      }`}
                    >
                      {item.status === 'pending' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-800" aria-hidden="true" />
                          <span>Mark Resolved</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Move Back to Pending</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 4 Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800 text-xs font-extrabold">
                  <button
                    type="button"
                    onClick={() => handleOpenTopicTrack(item)}
                    className="px-3 py-1.5 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm flex items-center gap-1.5 hover:opacity-90"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Revise Concept</span>
                  </button>

                  {item.problemId && (
                    <button
                      type="button"
                      onClick={() => handleRetryQuestion(item)}
                      className="px-3 py-1.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm flex items-center gap-1.5 hover:opacity-90"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Retry Question</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenTopicTrack(item)}
                    className="px-3 py-1.5 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm flex items-center gap-1.5 hover:opacity-90"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Take Short Quiz</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSolveSimilar(item)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm flex items-center gap-1.5 hover:bg-[#FFF4E6] dark:hover:bg-[#2a2a2a]"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Solve Similar Problem</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

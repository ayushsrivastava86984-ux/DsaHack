import React, { useMemo, useState } from 'react';
import { ScreenId, Problem, Language } from '../types';
import { DSA_TOPICS } from '../data/mockData';
import { getDsaTopicsList } from '../services/topicsService';
import { matchesTopic } from '../services/problemsService';
import {
  ArrowRight,
  Search,
  Sparkles,
  FolderCog,
  Plus,
} from 'lucide-react';

interface DsaTopicSelectionPageProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectTopic: (topic: string) => void;
  problems?: Problem[];
  solvedIds?: string[];
  topicsRefreshKey?: number;
  onOpenManageTopics?: (mode: 'programming' | 'dsa', lang?: Language) => void;
  onOpenAddQuestion?: (topic?: string) => void;
}

export const DsaTopicSelectionPage: React.FC<DsaTopicSelectionPageProps> = ({
  onNavigate,
  onSelectTopic,
  problems = [],
  solvedIds = [],
  topicsRefreshKey = 0,
  onOpenManageTopics,
  onOpenAddQuestion,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'high_yield'>('all');

  // Strictly ONLY DSA problems (never Programming language questions)
  const dsaProblems = useMemo(
    () => problems.filter((p) => p.contentType !== 'programming' && p.isPublished !== false),
    [problems]
  );

  const dsaTopics = useMemo(() => {
    void topicsRefreshKey;
    return getDsaTopicsList();
  }, [topicsRefreshKey]);

  const getTopicStats = (topicName: string) => {
    const legacyMeta = DSA_TOPICS.find((t) => t.name.toLowerCase() === topicName.toLowerCase());
    const matching = dsaProblems.filter((p) => matchesTopic(p.topics || [p.topic], topicName));

    if (matching.length > 0) {
      const easy = matching.filter((p) => p.difficulty === 'Easy').length;
      const medium = matching.filter((p) => p.difficulty === 'Medium').length;
      const hard = matching.filter((p) => p.difficulty === 'Hard').length;
      const solved = matching.filter((p) => solvedIds.includes(p.id)).length;
      return {
        totalQuestions: matching.length,
        solvedCount: solved,
        split: { easy, medium, hard },
      };
    }

    return {
      totalQuestions: legacyMeta?.totalQuestions ?? 0,
      solvedCount: legacyMeta?.solvedCount ?? 0,
      split: legacyMeta?.difficultySplit ?? { easy: 0, medium: 0, hard: 0 },
    };
  };

  const filteredTopics = dsaTopics.filter((t) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!t.name.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
        return false;
      }
    }
    if (filterMode === 'high_yield') {
      return [
        'Arrays',
        'Strings',
        'Two Pointers',
        'Sliding Window',
        'Trees',
        'Graphs',
        'Dynamic Programming',
        'Binary Search',
      ].includes(t.name);
    }
    return true;
  });

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b-2 border-[#171717] dark:border-[#383838]">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-amber-800" />
            <span>Structured DSA Interview Curriculum</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-white tracking-tight">
            Master the Art of <br />
            <span className="text-[#F4A6C1]">Problem Solving.</span>
          </h1>

          <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed">
            {dsaTopics.length} specialized DSA topic tracks designed to take you from Arrays and Two Pointers to advanced Graph and Dynamic Programming mastery — solvable in all 5 languages.
          </p>
        </div>

        {/* Search, Topic Filters & Admin Actions */}
        <div className="flex flex-col items-stretch sm:items-end gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenManageTopics && (
              <button
                onClick={() => onOpenManageTopics('dsa')}
                className="px-3 py-2 rounded-xl neo-border-sm bg-white dark:bg-[#212121] text-xs font-extrabold text-[#171717] dark:text-white flex items-center gap-1.5 hover:bg-[#FFF0B3] dark:hover:bg-[#2a2a2a] transition-colors shadow-[1.5px_1.5px_0px_0px_#171717]"
              >
                <FolderCog className="w-3.5 h-3.5" />
                <span>Manage DSA Topics</span>
              </button>
            )}
            {onOpenAddQuestion && (
              <button
                onClick={() => onOpenAddQuestion('Arrays')}
                className="px-3 py-2 rounded-xl neo-border-sm bg-[#F4A6C1] text-xs font-black text-[#171717] flex items-center gap-1.5 hover:bg-[#ee8fae] transition-colors shadow-[1.5px_1.5px_0px_0px_#171717]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add DSA Question</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${dsaTopics.length} DSA topics...`}
                className="pl-10 pr-4 py-2 rounded-xl neo-border-sm bg-white dark:bg-[#212121] text-xs font-medium text-[#171717] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F4A6C1] w-full sm:w-64"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#212121] neo-border-sm text-xs font-bold">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  filterMode === 'all'
                    ? 'bg-[#171717] text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                }`}
              >
                All ({dsaTopics.length})
              </button>
              <button
                onClick={() => setFilterMode('high_yield')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  filterMode === 'high_yield'
                    ? 'bg-[#F4A6C1] text-[#171717] shadow-sm font-extrabold'
                    : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                }`}
              >
                High-Yield FAANG
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Topic Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTopics.map((topic, idx) => {
          const { totalQuestions, solvedCount, split } = getTopicStats(topic.name);
          const completionPct = totalQuestions > 0 ? Math.round((solvedCount / totalQuestions) * 100) : 0;
          const bgAccents = ['#FFF4E6', '#D8EEDC', '#FFF0B3', '#F4A6C1', '#ffffff'];
          const cardBg = bgAccents[idx % bgAccents.length];

          return (
            <div
              key={topic.id}
              onClick={() => {
                onSelectTopic(topic.name);
                onNavigate('dsa_questions');
              }}
              className="p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-6 transition-all hover:-translate-y-1 hover:shadow-lg cursor-pointer group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl neo-border-sm flex items-center justify-center font-extrabold text-sm text-[#171717] shadow-[1.5px_1.5px_0px_0px_#171717]"
                      style={{ backgroundColor: cardBg }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                    <div>
                      <h3 className="text-xl font-extrabold text-[#171717] dark:text-white group-hover:text-[#F4A6C1] transition-colors">
                        {topic.name}
                      </h3>
                      <p className="text-[11px] font-mono text-gray-500">
                        {totalQuestions} Questions Available
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-gray-400 group-hover:text-[#171717] dark:group-hover:text-white transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed min-h-[32px]">
                  {topic.description}
                </p>

                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-gray-500">Solved</span>
                    <span className="text-[#171717] dark:text-white tabular-nums">
                      {solvedCount} / {totalQuestions} ({completionPct}%)
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="h-full bg-[#171717] dark:bg-[#F4A6C1] rounded-full"
                      style={{ width: `${completionPct}%` }}
                    ></div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-gray-500 pt-1">
                    <span className="text-emerald-600 font-semibold">{split.easy} Easy</span>
                    <span className="text-amber-600 font-semibold">{split.medium} Med</span>
                    <span className="text-rose-600 font-semibold">{split.hard} Hard</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs font-bold text-[#171717] dark:text-white">
                <span className="text-gray-500 text-[11px]">View Problem Roster</span>
                <span className="px-2.5 py-1 rounded-md bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm group-hover:bg-[#F4A6C1] group-hover:text-[#171717] transition-colors">
                  Explore Track →
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

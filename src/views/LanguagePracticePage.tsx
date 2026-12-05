import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Difficulty, Language, Problem, ProgrammingLevel, ScreenId } from '../types';
import { LANGUAGE_METADATA } from '../data/programmingData';
import { getLanguageTopics } from '../services/topicsService';
import { fetchProgrammingProblems, matchesTopic } from '../services/problemsService';
import { TopicLearningHub, LearningStage } from '../components/TopicLearningHub';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  FolderCog,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  AlertTriangle,
} from 'lucide-react';

interface LanguagePracticePageProps {
  userId?: string;
  selectedLanguage: Language;
  onSelectLanguage: (lang: Language) => void;
  onNavigate: (screen: ScreenId) => void;
  onSelectProblem: (problem: Problem) => void;
  bookmarkedIds: string[];
  solvedIds: string[];
  onToggleBookmark: (id: string) => void;
  problems?: Problem[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  topicsRefreshKey?: number;
  onOpenManageTopics?: (mode: 'programming' | 'dsa', lang: Language) => void;
}

const LANGUAGE_ORDER: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export const LanguagePracticePage: React.FC<LanguagePracticePageProps> = ({
  userId = 'guest',
  selectedLanguage,
  onSelectLanguage,
  onNavigate,
  onSelectProblem,
  bookmarkedIds,
  solvedIds,
  onToggleBookmark,
  problems = [],
  isLoading = false,
  error = null,
  onRetry,
  topicsRefreshKey = 0,
  onOpenManageTopics,
}) => {
  const [learningStage, setLearningStage] = useState<LearningStage>('practise');
  const [selectedLevel, setSelectedLevel] = useState<'All' | ProgrammingLevel>('All');
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'solved' | 'unsolved' | 'bookmarked'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [remoteLangProblems, setRemoteLangProblems] = useState<Problem[] | null>(null);
  const [remoteFilteredProblems, setRemoteFilteredProblems] = useState<Problem[] | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [schemaUpgradeNeeded, setSchemaUpgradeNeeded] = useState(false);
  const reqSeqRef = useRef(0);

  const meta = LANGUAGE_METADATA[selectedLanguage];

  const loadFromSupabase = useCallback(async () => {
    const seq = ++reqSeqRef.current;
    setRemoteLoading(true);
    setRemoteError(null);
    const [allForLangRes, filteredRes] = await Promise.all([
      fetchProgrammingProblems({ language: selectedLanguage }),
      selectedTopic === 'All' && difficultyFilter === 'All' && selectedLevel === 'All'
        ? Promise.resolve(null)
        : fetchProgrammingProblems({
            language: selectedLanguage,
            topic: selectedTopic,
            difficulty: difficultyFilter,
            level: selectedLevel,
          }),
    ]);

    if (seq !== reqSeqRef.current) return;

    setSchemaUpgradeNeeded(
      Boolean(allForLangRes.schemaUpgradeNeeded || filteredRes?.schemaUpgradeNeeded)
    );
    if (allForLangRes.error) {
      setRemoteError(allForLangRes.error.message);
    } else {
      setRemoteLangProblems(allForLangRes.problems);
      setRemoteFilteredProblems(filteredRes && !filteredRes.error ? filteredRes.problems : null);
    }
    setRemoteLoading(false);
  }, [selectedLanguage, selectedTopic, difficultyFilter, selectedLevel]);

  useEffect(() => {
    setRemoteLangProblems(null);
    setRemoteFilteredProblems(null);
  }, [selectedLanguage]);

  useEffect(() => {
    loadFromSupabase();
  }, [loadFromSupabase]);

  // Strictly ONLY questions belonging to Programming AND this specific language from Supabase
  const languageProblems = useMemo(() => {
    if (remoteLangProblems !== null) return remoteLangProblems;
    return problems.filter(
      (p) =>
        p.contentType === 'programming' &&
        p.language === selectedLanguage &&
        p.isPublished !== false
    );
  }, [remoteLangProblems, problems, selectedLanguage]);

  // Topics belonging exclusively to this language
  const languageTopics = useMemo(() => {
    void topicsRefreshKey;
    return getLanguageTopics(selectedLanguage);
  }, [selectedLanguage, topicsRefreshKey]);

  const visibleTopics = useMemo(() => {
    if (selectedLevel === 'All') return languageTopics;
    return languageTopics.filter((t) => t.level === selectedLevel);
  }, [languageTopics, selectedLevel]);

  const getProblemTopics = (p: Problem): string[] =>
    p.topics && p.topics.length > 0 ? p.topics : [p.topic];

  const getProblemLevel = (p: Problem): ProgrammingLevel => {
    if (p.level) return p.level;
    const pTopics = getProblemTopics(p);
    const matched = languageTopics.find((lt) => matchesTopic(pTopics, lt.name));
    return matched?.level || 'Basic';
  };

  const getTierStats = (tier: ProgrammingLevel) => {
    const tierTopicNames = languageTopics.filter((t) => t.level === tier).map((t) => t.name);
    const matching = languageProblems.filter(
      (p) =>
        getProblemLevel(p) === tier ||
        tierTopicNames.some((tName) => matchesTopic(getProblemTopics(p), tName))
    );
    const solved = matching.filter((p) => solvedIds.includes(p.id)).length;
    return {
      total: matching.length,
      solved,
      topicCount: tierTopicNames.length,
      preview: tierTopicNames.slice(0, 4).join(' · '),
    };
  };

  const basicStats = getTierStats('Basic');
  const intermediateStats = getTierStats('Intermediate');
  const advancedStats = getTierStats('Advanced');

  const overallSolved = languageProblems.filter((p) => solvedIds.includes(p.id)).length;
  const overallPct =
    languageProblems.length > 0 ? Math.round((overallSolved / languageProblems.length) * 100) : 0;

  const baseFilteredSource = remoteFilteredProblems ?? languageProblems;

  const filteredProblems = baseFilteredSource.filter((p) => {
    const pTopics = getProblemTopics(p);
    const pLevel = getProblemLevel(p);

    if (selectedLevel !== 'All' && pLevel !== selectedLevel) {
      const tierTopics = languageTopics.filter((t) => t.level === selectedLevel);
      const matchesTierTopic = tierTopics.some((t) => matchesTopic(pTopics, t.name));
      if (!matchesTierTopic) return false;
    }

    if (selectedTopic !== 'All' && !matchesTopic(pTopics, selectedTopic)) {
      return false;
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      const match =
        p.title.toLowerCase().includes(q) ||
        (p.problemId && p.problemId.toLowerCase().includes(q)) ||
        pTopics.some((t) => t.toLowerCase().includes(q)) ||
        p.description.toLowerCase().includes(q);
      if (!match) return false;
    }

    if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) {
      return false;
    }

    const isSolved = solvedIds.includes(p.id);
    const isBookmarked = bookmarkedIds.includes(p.id);

    if (statusFilter === 'solved' && !isSolved) return false;
    if (statusFilter === 'unsolved' && isSolved) return false;
    if (statusFilter === 'bookmarked' && !isBookmarked) return false;

    return true;
  });

  const combinedLoading = isLoading || remoteLoading;
  const combinedError = remoteError || error;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadFromSupabase(), onRetry ? onRetry() : Promise.resolve()]);
    setTimeout(() => setIsRefreshing(false), 300);
  };

  const handleSwitchLanguage = (lang: Language) => {
    setSelectedLevel('All');
    setSelectedTopic('All');
    setSearchQuery('');
    onSelectLanguage(lang);
  };

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header & Language Switcher */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('languages')}
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-[#171717] dark:text-white transition-colors shrink-0"
              title="Back to All 5 Languages"
              aria-label="Back to All 5 Languages"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl neo-border-sm flex items-center justify-center font-black text-sm text-[#171717] shrink-0 shadow-[2px_2px_0px_0px_#171717]"
              style={{ backgroundColor: meta.color }}
              aria-hidden="true"
            >
              {meta.shortBadge}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-[#171717] dark:text-white">
                  {meta.name} Programming Track
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 neo-border-sm">
                  {meta.badge}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-emerald-950">
                  {languageTopics.length} Topics · {languageProblems.length} Questions
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {meta.description}
              </p>
            </div>
          </div>

          {/* Topic Manager & Supabase Sync Toolbar */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenManageTopics && (
              <button
                type="button"
                onClick={() => onOpenManageTopics('programming', selectedLanguage)}
                className="px-3 py-2 rounded-xl neo-border-sm bg-[#FFF0B3] text-[#171717] text-xs font-extrabold flex items-center gap-1.5 hover:bg-[#ffe58f] transition-colors shadow-[1.5px_1.5px_0px_0px_#171717]"
              >
                <FolderCog className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manage {meta.name} Topics</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={combinedLoading || isRefreshing}
              aria-label={`Sync ${meta.name} problems from Supabase`}
              className="px-3 py-2 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold text-[#171717] dark:text-white flex items-center gap-1.5 hover:bg-gray-50 dark:hover:bg-[#282828] transition-colors shadow-[1.5px_1.5px_0px_0px_#171717] disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${combinedLoading || isRefreshing ? 'animate-spin text-[#F4A6C1]' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>
        </div>

        {/* 5-Language Quick Switcher + Language Progress */}
        <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div role="group" aria-label="Switch programming language" className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-gray-600 dark:text-gray-400 mr-1">Switch Language:</span>
            {LANGUAGE_ORDER.map((langId) => {
              const langMeta = LANGUAGE_METADATA[langId];
              const active = langId === selectedLanguage;
              return (
                <button
                  key={langId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSwitchLanguage(langId)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold neo-border-sm transition-all ${
                    active
                      ? 'bg-[#171717] text-white shadow-[1.5px_1.5px_0px_0px_#F4A6C1]'
                      : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#FFF0B3]'
                  }`}
                >
                  {langMeta.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto md:min-w-[220px]">
            <span className="text-xs font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">
              {meta.name} Progress:
            </span>
            <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden min-w-[60px]">
              <div
                className="h-full bg-[#F4A6C1] rounded-full transition-all"
                style={{ width: `${overallPct}%` }}
              ></div>
            </div>
            <span className="text-xs font-mono font-bold text-[#171717] dark:text-white tabular-nums shrink-0">
              {overallSolved}/{languageProblems.length}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Level Tiers: Basic · Intermediate · Advanced */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(
          [
            {
              tier: 'Basic' as ProgrammingLevel,
              stats: basicStats,
              activeBg: 'bg-[#D8EEDC]',
              labelColor: 'text-emerald-800 dark:text-emerald-400',
              subtitle: 'Syntax, Types, Control Flow & Core Functions',
            },
            {
              tier: 'Intermediate' as ProgrammingLevel,
              stats: intermediateStats,
              activeBg: 'bg-[#FFF0B3]',
              labelColor: 'text-amber-800 dark:text-amber-400',
              subtitle: 'Data Structures, Strings & Object-Oriented Design',
            },
            {
              tier: 'Advanced' as ProgrammingLevel,
              stats: advancedStats,
              activeBg: 'bg-[#F4A6C1]',
              labelColor: 'text-rose-800 dark:text-rose-400',
              subtitle: 'Memory, Exceptions, Templates, Collections & Async',
            },
          ] as const
        ).map(({ tier, stats, activeBg, labelColor, subtitle }) => {
          const isSelected = selectedLevel === tier;
          return (
            <button
              key={tier}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedLevel(isSelected ? 'All' : tier);
                setSelectedTopic('All');
              }}
              className={`text-left w-full p-4 rounded-xl neo-border-sm transition-all cursor-pointer ${
                isSelected
                  ? `${activeBg} neo-shadow text-[#171717]`
                  : 'bg-white dark:bg-[#212121] hover:bg-gray-50 dark:hover:bg-[#282828]'
              }`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className={`text-xs font-extrabold uppercase tracking-wider ${isSelected ? 'text-[#171717]' : labelColor}`}>
                  {tier} Level ({stats.topicCount} Topics)
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm font-mono">
                  {stats.solved}/{stats.total} Solved
                </span>
              </div>
              <h2 className="text-sm font-bold text-[#171717] dark:text-white">{subtitle}</h2>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1 truncate">
                {stats.preview || `Add ${tier} topics in Manage Topics`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Language-Specific Topic Selector */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#171717] dark:text-white">
              {meta.name} Topics
            </span>
            <span className="text-[11px] text-gray-600 dark:text-gray-400">
              {selectedLevel === 'All' ? 'All Levels' : `${selectedLevel} Level`}
            </span>
          </div>

          {(selectedLevel !== 'All' || selectedTopic !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSelectedLevel('All');
                setSelectedTopic('All');
              }}
              className="text-xs font-bold text-[#171717] dark:text-[#F4A6C1] hover:underline"
            >
              Show All {meta.name} Topics
            </button>
          )}
        </div>

        <div role="group" aria-label={`Filter by ${meta.name} topic`} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={selectedTopic === 'All'}
            onClick={() => setSelectedTopic('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold neo-border-sm transition-all ${
              selectedTopic === 'All'
                ? 'bg-[#171717] text-white shadow-[1.5px_1.5px_0px_0px_#171717]'
                : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#FFF0B3]'
            }`}
          >
            All Topics ({languageProblems.length})
          </button>

          {visibleTopics.map((topicObj) => {
            const count = languageProblems.filter((p) =>
              matchesTopic(getProblemTopics(p), topicObj.name)
            ).length;
            const isActive = selectedTopic === topicObj.name;

            return (
              <button
                key={topicObj.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedTopic(isActive ? 'All' : topicObj.name)}
                title={topicObj.description || topicObj.name}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold neo-border-sm transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#F4A6C1] text-[#171717] font-extrabold shadow-[1.5px_1.5px_0px_0px_#171717]'
                    : 'bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 hover:bg-[#FFF4E6] dark:hover:bg-[#2a2a2a]'
                }`}
              >
                <span>{topicObj.name}</span>
                <span className="text-[10px] font-mono opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search, Difficulty & Status Filter Bar */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 sm:gap-4">
          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-500 dark:text-gray-400" aria-hidden="true" />
            <input
              type="text"
              aria-label={`Search ${meta.name} problems, IDs, or topics`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${meta.name} problems, IDs, or topics...`}
              className="w-full pl-10 pr-4 py-2 rounded-xl neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] text-xs font-medium text-[#171717] dark:text-white focus:ring-2 focus:ring-[#F4A6C1]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end">
            <div role="group" aria-label="Filter by difficulty" className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-[#1a1a1a] text-xs font-bold max-w-full">
              {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  aria-pressed={difficultyFilter === diff}
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors text-[11px] sm:text-xs ${
                    difficultyFilter === diff
                      ? 'bg-[#171717] text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Filter by completion status" className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-[#1a1a1a] text-xs font-bold max-w-full">
              {[
                { id: 'all', label: 'All' },
                { id: 'solved', label: 'Solved' },
                { id: 'unsolved', label: 'Unsolved' },
                { id: 'bookmarked', label: 'Saved' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={statusFilter === st.id}
                  onClick={() => setStatusFilter(st.id as typeof statusFilter)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors text-[11px] sm:text-xs ${
                    statusFilter === st.id
                      ? 'bg-[#F4A6C1] text-[#171717] shadow-sm font-extrabold'
                      : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {combinedError && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 neo-border border-rose-600 text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 neo-shadow">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold">Database connection notice</p>
              <p className="text-[11px] opacity-80 mt-0.5">{combinedError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#171717] neo-border-sm text-xs font-bold text-[#171717] dark:text-white flex items-center gap-1.5 hover:bg-gray-50 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* LEARN -> PRACTISE -> MASTER Guided Stage Hub */}
      <TopicLearningHub
        userId={userId}
        section="programming"
        language={selectedLanguage}
        topic={selectedTopic !== 'All' ? selectedTopic : languageTopics[0]?.name || `${meta.name} Basics`}
        topicProblems={
          selectedTopic !== 'All'
            ? languageProblems.filter((p) => matchesTopic(getProblemTopics(p), selectedTopic))
            : languageProblems
        }
        solvedIds={solvedIds}
        activeStage={learningStage}
        onStageChange={setLearningStage}
        onNavigate={onNavigate}
        onSelectProblem={onSelectProblem}
        practiseContent={
          <div className="rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow overflow-hidden">
        <div className="p-4 bg-[#FFF4E6] dark:bg-[#1a1a1a] border-b-2 border-[#171717] dark:border-[#383838] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-[#171717] dark:text-white">
            {selectedTopic === 'All'
              ? `${meta.name} Question Library`
              : `${meta.name} · ${selectedTopic}`} ({filteredProblems.length})
          </span>
          <span className="text-gray-600 dark:text-gray-400 font-normal">
            Opens locked to {meta.name} inside Universal Code Workspace
          </span>
        </div>

        {combinedLoading && languageProblems.length === 0 ? (
          <div role="status" aria-live="polite" className="py-16 px-4 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#171717] dark:text-white" aria-hidden="true" />
            <p className="text-sm font-bold text-[#171717] dark:text-white">
              Loading {meta.name} practice library from Supabase...
            </p>
          </div>
        ) : filteredProblems.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <p className="text-base font-extrabold text-[#171717] dark:text-white">
              No {meta.name} questions published for{' '}
              {selectedTopic !== 'All' ? selectedTopic : 'this filter'} yet
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 max-w-md mx-auto">
              {schemaUpgradeNeeded && languageProblems.length === 0
                ? `Run the classification migration on public.problems and insert ${meta.name} questions with section = 'programming', language = '${selectedLanguage}', and is_published = true in Supabase Table Editor.`
                : `Published ${meta.name} questions added in Supabase Table Editor (public.problems) will appear here automatically.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {(searchQuery ||
                difficultyFilter !== 'All' ||
                selectedLevel !== 'All' ||
                selectedTopic !== 'All' ||
                statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDifficultyFilter('All');
                    setSelectedLevel('All');
                    setSelectedTopic('All');
                    setStatusFilter('all');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FFF0B3] text-[#171717] text-xs font-bold neo-border-sm"
                >
                  Reset Filters
                </button>
              )}

              <button
                type="button"
                onClick={handleRefresh}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1a1a1a] text-xs font-bold neo-border-sm flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Refresh from Supabase</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Card View (< lg) */}
            <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-4 md:p-4 divide-gray-100 dark:divide-gray-800">
              {filteredProblems.map((p) => {
                const isSolved = solvedIds.includes(p.id);
                const isBookmarked = bookmarkedIds.includes(p.id);
                const pLevel = getProblemLevel(p);

                return (
                  <div
                    key={p.id}
                    className="p-4 space-y-3 hover:bg-gray-50 dark:hover:bg-[#262626] transition-colors md:rounded-xl md:neo-border-sm md:flex md:flex-col md:justify-between"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {p.problemId && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm text-gray-700 dark:text-gray-300">
                              {p.problemId}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200">
                            {pLevel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              p.difficulty === 'Easy'
                                ? 'bg-[#D8EEDC] text-emerald-950'
                                : p.difficulty === 'Medium'
                                ? 'bg-[#FFF0B3] text-amber-950'
                                : 'bg-[#F4A6C1] text-rose-950'
                            }`}
                          >
                            {p.difficulty}
                          </span>
                          {getProblemTopics(p).map((t, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-300"
                            >
                              {t}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectProblem(p);
                            onNavigate('problem_detail');
                          }}
                          className="text-left font-extrabold text-sm text-[#171717] dark:text-white hover:text-[#b82964] transition-colors block pt-1 break-words"
                        >
                          {p.title}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(p.id)}
                        className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:text-amber-600 transition-colors shrink-0"
                        title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
                        aria-label={isBookmarked ? `Remove bookmark for ${p.title}` : `Bookmark ${p.title}`}
                        aria-pressed={isBookmarked}
                      >
                        <Bookmark
                          className={`w-5 h-5 ${isBookmarked ? 'text-amber-600 fill-amber-500' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-1 gap-2">
                      <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                        {isSolved ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Solved</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono">{meta.name}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProblem(p);
                            onNavigate('problem_detail');
                          }}
                          className="min-h-[38px] px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm neo-btn text-xs font-extrabold flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717]"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Solve</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Question Table (>= lg) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 font-bold uppercase tracking-wider bg-gray-50/50 dark:bg-transparent">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">Status</th>
                    <th className="py-3 px-4 w-24">ID</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Topic</th>
                    <th className="py-3 px-4">Level</th>
                    <th className="py-3 px-4">Difficulty</th>
                    <th className="py-3 px-4 text-center">Save</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredProblems.map((p) => {
                    const isSolved = solvedIds.includes(p.id);
                    const isBookmarked = bookmarkedIds.includes(p.id);
                    const pLevel = getProblemLevel(p);

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-gray-50 dark:hover:bg-[#282828] transition-colors"
                      >
                        <td className="py-3.5 px-4 text-center">
                          <span className="sr-only">{isSolved ? 'Solved' : 'Not solved'}</span>
                          {isSolved ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mx-auto" aria-hidden="true" />
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full border border-gray-500 inline-block" aria-hidden="true"></span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono font-bold text-gray-600 dark:text-gray-400 text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
                            {p.problemId || `#${p.number}`}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-bold text-[#171717] dark:text-white">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProblem(p);
                              onNavigate('problem_detail');
                            }}
                            className="flex items-center gap-2 text-left hover:text-[#b82964] transition-colors group"
                          >
                            <span className="group-hover:underline">{p.title}</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {getProblemTopics(p).map((t, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-1 rounded-md bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm text-[11px] font-bold text-[#171717] dark:text-white whitespace-nowrap"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              pLevel === 'Basic'
                                ? 'bg-[#D8EEDC] text-emerald-950'
                                : pLevel === 'Intermediate'
                                ? 'bg-[#FFF0B3] text-amber-950'
                                : 'bg-[#F4A6C1] text-rose-950'
                            }`}
                          >
                            {pLevel}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-bold">
                          <span
                            className={
                              p.difficulty === 'Easy'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : p.difficulty === 'Medium'
                                ? 'text-amber-800 dark:text-amber-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {p.difficulty}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(p.id)}
                            className="text-gray-600 dark:text-gray-400 hover:text-amber-600 transition-colors p-1"
                            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
                            aria-label={isBookmarked ? `Remove bookmark for ${p.title}` : `Bookmark ${p.title}`}
                            aria-pressed={isBookmarked}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${isBookmarked ? 'text-amber-600 fill-amber-500' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProblem(p);
                                onNavigate('problem_detail');
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm neo-btn text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717]"
                            >
                              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>Solve</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
          </div>
        }
      />
    </div>
  );
};

import React from 'react';
import { Language, Problem, ScreenId } from '../types';
import { LANGUAGE_METADATA } from '../data/programmingData';
import { getLanguageTopics } from '../services/topicsService';
import {
  ArrowRight,
  Code2,
  FolderCog,
  Sparkles,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';

interface LanguageSelectionPageProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectLanguage: (lang: Language) => void;
  problems?: Problem[];
  solvedIds?: string[];
  topicsRefreshKey?: number;
  onOpenManageTopics?: (mode: 'programming' | 'dsa', lang?: Language) => void;
}

const LANGUAGE_ORDER: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export const LanguageSelectionPage: React.FC<LanguageSelectionPageProps> = ({
  onNavigate,
  onSelectLanguage,
  problems = [],
  solvedIds = [],
  topicsRefreshKey = 0,
  onOpenManageTopics,
}) => {
  const programmingProblems = problems.filter(
    (p) => p.contentType === 'programming' && p.isPublished !== false
  );

  const totalSolvedProgramming = programmingProblems.filter((p) =>
    solvedIds.includes(p.id)
  ).length;

  return (
    <div className="py-6 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 sm:space-y-10">
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 pb-6 border-b-2 border-[#171717] dark:border-[#383838]">
        <div className="max-w-2xl space-y-3 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
            <span>5 Independent Language Libraries</span>
          </div>

          <h1 className="text-[clamp(1.75rem,4.5vw,3rem)] font-extrabold text-[#171717] dark:text-white tracking-tight leading-tight">
            Learn Programming <br />
            <span className="text-[#b82964] dark:text-[#F4A6C1]">Language by Language.</span>
          </h1>

          <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed">
            Choose one of our 5 dedicated language tracks — <strong>Java</strong>, <strong>Python</strong>, <strong>C</strong>, <strong>C++</strong>, or <strong>JavaScript</strong>. Each language has its own structured Basic-to-Advanced syllabus and language-specific practice questions, completely separate from DSA interview tracks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenManageTopics && (
            <button
              type="button"
              onClick={() => onOpenManageTopics('programming', 'java')}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#212121] text-[#171717] dark:text-white neo-border-sm text-xs font-extrabold flex items-center gap-1.5 hover:bg-[#FFF0B3] dark:hover:bg-[#2b2b2b] transition-colors shadow-[2px_2px_0px_0px_#171717]"
            >
              <FolderCog className="w-4 h-4" aria-hidden="true" />
              <span>Manage Topics</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('dsa_topics')}
            className="px-3.5 py-2.5 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity shadow-[2px_2px_0px_0px_#171717]"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Switch to DSA Track →</span>
          </button>
        </div>
      </div>

      {/* Quick Overall Programming Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Language Tracks
            </p>
            <p className="text-2xl font-black text-[#171717] dark:text-white mt-0.5">
              5 Languages
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FFF0B3] neo-border-sm flex items-center justify-center text-[#171717]" aria-hidden="true">
            <Code2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Language Questions
            </p>
            <p className="text-2xl font-black text-[#171717] dark:text-white mt-0.5">
              {programmingProblems.length} Published
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F4A6C1] neo-border-sm flex items-center justify-center text-[#171717] font-mono font-black text-xs" aria-hidden="true">
            Q&A
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Your Progress
            </p>
            <p className="text-2xl font-black text-[#171717] dark:text-white mt-0.5">
              {totalSolvedProgramming} Solved
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#D8EEDC] neo-border-sm flex items-center justify-center text-emerald-900" aria-hidden="true">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 5 Language Bento Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {LANGUAGE_ORDER.map((langId) => {
          const meta = LANGUAGE_METADATA[langId];
          // Force fresh topic read keyed by topicsRefreshKey
          const langTopics = topicsRefreshKey >= 0 ? getLanguageTopics(langId) : [];
          const langProblems = programmingProblems.filter((p) => p.language === langId);
          const langSolved = langProblems.filter((p) => solvedIds.includes(p.id)).length;
          const completionPct =
            langProblems.length > 0 ? Math.round((langSolved / langProblems.length) * 100) : 0;

          const basicCount = langTopics.filter((t) => t.level === 'Basic').length;
          const interCount = langTopics.filter((t) => t.level === 'Intermediate').length;
          const advCount = langTopics.filter((t) => t.level === 'Advanced').length;

          return (
            <button
              key={langId}
              type="button"
              onClick={() => onSelectLanguage(langId)}
              className="text-left w-full min-w-0 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-5 transition-all hover:-translate-y-1 hover:shadow-lg cursor-pointer group"
            >
              <div className="space-y-4 min-w-0 w-full">
                {/* Language Header & Version Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl neo-border-sm flex items-center justify-center font-black text-base text-[#171717] shadow-[2px_2px_0px_0px_#171717] shrink-0"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    >
                      {meta.shortBadge}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors truncate">
                        {meta.name}
                      </h2>
                      <p className="text-[11px] font-mono text-gray-600 dark:text-gray-400">
                        {langTopics.length} Topics · {langProblems.length}{' '}
                        {langProblems.length === 1 ? 'Question' : 'Questions'}
                      </p>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200 neo-border-sm shrink-0">
                    {meta.badge}
                  </span>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  {meta.description}
                </p>

                {/* Curriculum Breakdown Badges */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-[#D8EEDC] text-emerald-950">
                    Basic ({basicCount})
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#FFF0B3] text-amber-950">
                    Intermediate ({interCount})
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F4A6C1] text-rose-950">
                    Advanced ({advCount})
                  </span>
                </div>

                {/* Sample Starter Preview */}
                <pre className="p-3 rounded-xl bg-[#171717] text-gray-200 font-mono text-[10px] leading-relaxed overflow-x-auto border border-[#333333]">
                  {meta.starterHello}
                </pre>

                {/* Progress bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-gray-600 dark:text-gray-400">Solved</span>
                    <span className="text-[#171717] dark:text-white tabular-nums font-mono">
                      {langSolved} / {langProblems.length} ({completionPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="h-full bg-[#171717] dark:bg-[#F4A6C1] rounded-full transition-all"
                      style={{ width: `${completionPct}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Card Footer CTA */}
              <div className="w-full pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-bold text-[#171717] dark:text-white">
                <span className="text-gray-600 dark:text-gray-400 text-[11px]">
                  Topic-wise {meta.name} Track
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm group-hover:bg-[#F4A6C1] group-hover:text-[#171717] transition-colors inline-flex items-center gap-1">
                  <span>Open {meta.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

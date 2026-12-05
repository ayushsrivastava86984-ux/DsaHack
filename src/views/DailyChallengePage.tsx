import React, { useState, useEffect, useMemo } from 'react';
import { ScreenId, Problem, UserProfile } from '../types';
import {
  Flame,
  Clock,
  CheckCircle2,
  Play,
} from 'lucide-react';

interface DailyChallengePageProps {
  user: UserProfile;
  problems?: Problem[];
  onNavigate: (screen: ScreenId) => void;
  onSelectProblem: (problem: Problem) => void;
  isDailySolved: boolean;
  solvedDates?: string[];
}

function getTimeUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  return {
    hours: Math.floor(diffSec / 3600),
    minutes: Math.floor((diffSec % 3600) / 60),
    seconds: diffSec % 60,
  };
}

export const DailyChallengePage: React.FC<DailyChallengePageProps> = ({
  user,
  problems = [],
  onNavigate,
  onSelectProblem,
  isDailySolved,
  solvedDates = [],
}) => {
  const dailyProblem =
    problems.find((p) => p.contentType !== 'programming' && p.isPublished !== false) ||
    problems[0] ||
    null;

  // Real live countdown timer to local midnight
  const [timeLeft, setTimeLeft] = useState(getTimeUntilMidnight);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeUntilMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const { monthLabel, shortMonth, calendarDays } = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const monthIdx = now.getMonth();
    const todayDate = now.getDate();
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const solvedSet = new Set(solvedDates);

    const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const abbrMonth = now.toLocaleDateString('en-US', { month: 'short' });

    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const isCompleted = solvedSet.has(iso) || (dayNum === todayDate && isDailySolved);
      const isToday = dayNum === todayDate;
      const isFuture = dayNum > todayDate;
      return { dayNum, iso, isCompleted, isToday, isFuture };
    });

    return { monthLabel: monthName, shortMonth: abbrMonth, calendarDays: days };
  }, [solvedDates, isDailySolved]);

  return (
    <div className="py-6 sm:py-10 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-10">
      
      {/* Editorial Mission Hero */}
      <div className="flex flex-col lg:flex-row items-stretch gap-6">
        
        {/* Main Mission Card (8 Cols) */}
        <div className="flex-1 p-4 sm:p-6 md:p-8 rounded-3xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow-lg flex flex-col justify-between space-y-6">
          
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold uppercase tracking-wider">
                Today's Daily Mission
              </span>

              {/* Countdown */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-[#171717] neo-border-sm text-xs font-mono font-bold text-[#171717] dark:text-white">
                <Clock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span className="tabular-nums">
                  {String(timeLeft.hours).padStart(2, '0')}:
                  {String(timeLeft.minutes).padStart(2, '0')}:
                  {String(timeLeft.seconds).padStart(2, '0')}
                </span>
                <span className="text-[10px] text-gray-600 dark:text-gray-400 font-sans">remaining</span>
              </div>
            </div>

            {dailyProblem ? (
              <>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span className="px-2.5 py-1 rounded-md text-xs font-extrabold bg-[#D8EEDC] text-emerald-950 neo-border-sm">
                    {dailyProblem.difficulty}
                  </span>
                  <span className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">
                    {dailyProblem.problemId || `Problem #${dailyProblem.number}`}
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-400" aria-hidden="true">·</span>
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    {dailyProblem.topic}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#171717] dark:text-white tracking-tight">
                  {dailyProblem.title}
                </h1>

                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed max-w-2xl">
                  {dailyProblem.description}
                </p>
              </>
            ) : (
              <div className="pt-4 space-y-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-white tracking-tight">
                  Loading Today's Challenge from Supabase...
                </h1>
                <p className="text-sm text-gray-700 dark:text-gray-300 max-w-xl">
                  Published challenges come directly from your Supabase <span className="font-mono">public.problems</span> table.
                </p>
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="pt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={!dailyProblem}
              onClick={() => {
                if (!dailyProblem) return;
                onSelectProblem(dailyProblem);
                onNavigate('problem_detail');
              }}
              className="px-6 py-3.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center gap-2 disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{isDailySolved ? 'Review Solved Solution' : 'Solve in Coding Workspace (+50 XP)'}</span>
            </button>

            {isDailySolved && (
              <div role="status" className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Mission Completed for Today! Streak preserved.</span>
              </div>
            )}
          </div>

        </div>

        {/* Streak & Consistency Box (4 Cols) */}
        <div className="w-full lg:w-80 p-4 sm:p-6 rounded-3xl bg-[#D8EEDC] neo-border neo-shadow flex flex-col justify-between space-y-6 text-[#171717]">
          
          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white neo-border-sm flex items-center justify-center font-bold">
              <Flame className="w-6 h-6 text-orange-600 fill-orange-500 animate-bounce" aria-hidden="true" />
            </div>

            <div className="flex items-baseline gap-2 pt-2">
              <span className="text-4xl font-extrabold tabular-nums">{user.streak}</span>
              <span className="text-sm font-bold text-orange-800">Days Unbroken 🔥</span>
            </div>

            <p className="text-xs text-gray-800 leading-relaxed">
              {isDailySolved
                ? `Today's mission is complete. Your best streak is ${user.maxStreak} days.`
                : `Solve today's mission in the Coding Workspace before midnight to advance your streak to ${user.streak + 1} days!`}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white neo-border-sm space-y-1.5 text-xs">
            <div className="flex justify-between items-center font-bold">
              <span>Longest Streak</span>
              <span className="px-1.5 py-0.5 rounded bg-[#FFF0B3] text-[10px]">
                {user.maxStreak} Days
              </span>
            </div>
            <p className="text-[11px] text-gray-600">
              Complete at least one published problem each calendar day to extend your active streak.
            </p>
          </div>

        </div>

      </div>

      {/* MONTHLY CALENDAR GRID HEATMAP */}
      <div className="p-4 sm:p-6 md:p-8 rounded-3xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-5 sm:space-y-6">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#171717] dark:text-white">
              {monthLabel} Daily Mission Tracker
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Consistency matrix. Green tiles represent days with completed daily challenges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#D8EEDC] neo-border-sm inline-block" aria-hidden="true"></span>
              <span className="text-gray-700 dark:text-gray-300">Conquered</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#F4A6C1] neo-border-sm inline-block" aria-hidden="true"></span>
              <span className="text-gray-700 dark:text-gray-300">Today</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-gray-100 dark:bg-gray-800 border inline-block" aria-hidden="true"></span>
              <span className="text-gray-700 dark:text-gray-300">Remaining</span>
            </span>
          </div>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-4 xs:grid-cols-5 sm:grid-cols-7 lg:grid-cols-10 gap-1.5 sm:gap-2.5">
          {calendarDays.map((d) => (
            <div
              key={d.dayNum}
              aria-label={`${shortMonth} ${d.dayNum}: ${d.isCompleted ? 'Completed' : d.isToday ? 'Today' : 'Remaining'}`}
              className={`p-2 sm:p-3 rounded-xl neo-border-sm text-center flex flex-col justify-between h-16 sm:h-20 transition-all ${
                d.isToday
                  ? 'bg-[#F4A6C1] neo-shadow text-[#171717] font-extrabold'
                  : d.isCompleted
                  ? 'bg-[#D8EEDC] text-[#171717] font-bold'
                  : 'bg-gray-50 dark:bg-[#1a1a1a] text-gray-600 dark:text-gray-400'
              }`}
            >
              <div className="text-[11px] sm:text-xs text-left">Day {d.dayNum}</div>
              <div className="flex justify-center">
                {d.isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-800" aria-hidden="true" />}
                {d.isToday && !d.isCompleted && (
                  <Flame className="w-4 h-4 text-orange-600 fill-orange-500 animate-pulse" aria-hidden="true" />
                )}
              </div>
              <div className="text-[9px] sm:text-[10px] font-mono">
                {d.isCompleted ? '+50 XP' : d.isToday ? 'LIVE' : `${shortMonth} ${d.dayNum}`}
              </div>
            </div>
          ))}
        </div>

      </div>

    </div>
  );
};

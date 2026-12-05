import React, { useMemo } from 'react';
import { ScreenId, UserProfile, Problem } from '../types';
import { DSA_TOPICS } from '../data/mockData';
import { getAllUserSubmissions, ExtendedSubmission } from '../services/submissionsService';
import { matchesTopic } from '../services/problemsService';
import { computeAchievements } from '../utils/achievements';
import { 
  Flame, 
  CheckCircle2, 
  ArrowRight, 
  Award, 
  Play, 
  Calendar,
  Sparkles,
  FlaskConical,
  GitCompare,
  BarChart3,
  Layers,
} from 'lucide-react';

interface StudentDashboardProps {
  user: UserProfile;
  onNavigate: (screen: ScreenId) => void;
  onSelectProblem: (problem: Problem) => void;
  problems?: Problem[];
  recentSubmissions?: ExtendedSubmission[];
  onOpenContentStudio?: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  onNavigate,
  onSelectProblem,
  problems = [],
  recentSubmissions,
  onOpenContentStudio,
}) => {
  const activePool = problems;
  const dsaPool = activePool.filter((p) => p.contentType !== 'programming');
  const dailyProblem = dsaPool[0] || activePool[0] || null;
  const continueProblem =
    dsaPool.find((p) => !user.solvedProblemIds.includes(p.id)) || dsaPool[0] || activePool[0] || null;
  const userSubmissions = recentSubmissions || getAllUserSubmissions(user.id);

  // Real difficulty totals across published problems
  const totalPoolCount = Math.max(activePool.length, 1);
  const easyTotal = Math.max(activePool.filter((p) => p.difficulty === 'Easy').length, 1);
  const mediumTotal = Math.max(activePool.filter((p) => p.difficulty === 'Medium').length, 1);
  const hardTotal = Math.max(activePool.filter((p) => p.difficulty === 'Hard').length, 1);

  // Real Mon-Sun activity counts from the last 7 days
  const weeklyActivity = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const today = new Date();
    const todayJsDay = today.getDay(); // 0=Sun..6=Sat
    const todayMonIdx = todayJsDay === 0 ? 6 : todayJsDay - 1;
    const weekStart = new Date(today);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(today.getDate() - todayMonIdx);

    const counts = [0, 0, 0, 0, 0, 0, 0];
    userSubmissions.forEach((sub) => {
      if (!sub.createdAt) return;
      const d = new Date(sub.createdAt);
      if (Number.isNaN(d.getTime()) || d < weekStart) return;
      const dayIdx = d.getDay() === 0 ? 6 : d.getDay() - 1;
      counts[dayIdx] += 1;
    });

    const maxCount = Math.max(...counts, 1);
    return labels.map((day, idx) => ({
      day,
      count: counts[idx],
      height: counts[idx] > 0 ? `${Math.max(20, Math.round((counts[idx] / maxCount) * 100))}%` : '12%',
      active: idx === todayMonIdx,
    }));
  }, [userSubmissions]);

  const userAchievements = useMemo(
    () => computeAchievements(user, userSubmissions, activePool),
    [user, userSubmissions, activePool]
  );

  // XP level progression (250 XP per level)
  const levelBaseXp = (user.level - 1) * 250;
  const nextLevelXp = user.level * 250;
  const xpToNext = Math.max(0, nextLevelXp - user.xp);
  const levelProgressPct = Math.min(100, Math.max(0, Math.round(((user.xp - levelBaseXp) / 250) * 100)));

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
      
      {/* TOP AREA: Greeting & Profile Quick Summary */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 min-w-0 w-full md:w-auto">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl neo-border overflow-hidden bg-[#F4A6C1] shrink-0 flex items-center justify-center shadow-[2px_2px_0px_0px_#171717] dark:shadow-[2px_2px_0px_0px_#383838]">
            {user.avatar && user.avatar.startsWith('http') ? (
              <img 
                src={user.avatar} 
                alt={user.name} 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="text-lg font-extrabold text-[#171717]">
                {user.name.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white">
                Hey {user.name.split(' ')[0]}, ready to code today?
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-[#171717]">
                Level {user.level} Coder
              </span>
              {user.isDemo && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#FFF0B3] text-[#171717] neo-border-sm">
                  DEMO MODE
                </span>
              )}
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              {user.isDemo
                ? 'Temporary Carnival Demo Session · Full access to DSA, Programming, Code Editor & AI Mentor (progress is local only).'
                : `${user.college ? `${user.college} · ` : ''}Target: Master DSA Patterns & System Algorithms`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {user.role === 'admin' && onOpenContentStudio && (
            <button
              type="button"
              onClick={onOpenContentStudio}
              className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm font-bold text-xs neo-btn flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717] dark:shadow-[1.5px_1.5px_0px_0px_#383838]"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Content Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('daily_challenge')}
            className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm font-bold text-xs neo-btn flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717] dark:shadow-[1.5px_1.5px_0px_0px_#383838]"
          >
            <Calendar className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
            <span>Today's Mission</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('ai_mentor')}
            className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-bold text-xs neo-btn flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_#171717] dark:shadow-[1.5px_1.5px_0px_0px_#383838]"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AI Mentor</span>
          </button>
        </div>

      </div>

      {/* INTERACTIVE LEARNING SUITE: Quick-Access Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('visual_lab')}
          className="p-4 rounded-2xl bg-[#FFF0B3] text-[#171717] neo-border neo-shadow-sm text-left flex items-center gap-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center shrink-0">
            <FlaskConical className="w-5 h-5 text-amber-800" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black">Visual Code Lab</div>
            <div className="text-[11px] text-amber-950 truncate">Step-by-step memory &amp; trace</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('playground')}
          className="p-4 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] text-[#171717] dark:text-white neo-border neo-shadow-sm text-left flex items-center gap-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm flex items-center justify-center shrink-0">
            <GitCompare className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black">Multi-Lang Playground</div>
            <div className="text-[11px] text-gray-600 dark:text-gray-400 truncate">Compare all 5 languages live</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('skill_map')}
          className="p-4 rounded-2xl bg-[#D8EEDC] text-[#171717] neo-border neo-shadow-sm text-left flex items-center gap-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5 text-emerald-800" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black">Personal Skill Map</div>
            <div className="text-[11px] text-emerald-950 truncate">Real accuracy &amp; weak topics</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('smart_revision')}
          className="p-4 rounded-2xl bg-[#F4A6C1] text-[#171717] neo-border neo-shadow-sm text-left flex items-center gap-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-rose-800" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black">Smart Revision</div>
            <div className="text-[11px] text-rose-950 truncate">Targeted mistake recovery</div>
          </div>
        </button>
      </div>

      {/* BENTO GRID: 6 Core Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        
        {/* CARD 1: Coding Streak & Weekly Activity */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-4 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
              Habit &amp; Momentum
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/40 neo-border-sm flex items-center justify-center">
              <Flame className="w-4 h-4 text-orange-700 fill-orange-500 animate-pulse" aria-hidden="true" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-[#171717] dark:text-white tabular-nums">
                {user.streak}
              </span>
              <span className="text-sm font-bold text-orange-700 dark:text-orange-400">
                Day Streak 🔥
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Best streak record: <strong>{user.maxStreak} days</strong>. Solve daily to keep momentum going!
            </p>
          </div>

          {/* Weekly activity bars */}
          <div className="pt-2">
            <p className="text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-2">This Week's Activity</p>
            <div className="flex items-end justify-between h-16 gap-2 px-1">
              {weeklyActivity.map((w) => (
                <div key={w.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div 
                    className={`w-full rounded-md transition-all ${
                      w.active 
                        ? 'bg-[#F4A6C1] neo-border-sm' 
                        : 'bg-[#D8EEDC] dark:bg-[#2c3d31]'
                    }`}
                    style={{ height: w.height }}
                    title={`${w.day}: ${w.count} submissions`}
                  ></div>
                  <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400">{w.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CARD 2: Problems Solved Breakdown */}
        <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-4 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
              Problem Solving Stats
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-[#171717]">
              {user.accuracy}% Accuracy
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-[#171717] dark:text-white tabular-nums">
                {user.solvedCount}
              </span>
              <span className="text-sm text-gray-600 dark:text-gray-400">/ {activePool.length} Published</span>
            </div>
          </div>

          {/* Easy, Medium, Hard breakdown bars */}
          <div className="space-y-2.5 pt-1">
            
            {/* Easy */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-emerald-700 dark:text-emerald-400">Easy</span>
                <span className="tabular-nums text-gray-700 dark:text-gray-300">
                  {user.solvedByDifficulty.easy} / {activePool.filter((p) => p.difficulty === 'Easy').length}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full" 
                  style={{ width: `${Math.min(100, (user.solvedByDifficulty.easy / easyTotal) * 100)}%` }}
                ></div>
              </div>
            </div>

            {/* Medium */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-amber-800 dark:text-amber-400">Medium</span>
                <span className="tabular-nums text-gray-700 dark:text-gray-300">
                  {user.solvedByDifficulty.medium} / {activePool.filter((p) => p.difficulty === 'Medium').length}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div 
                  className="h-full bg-amber-500 rounded-full" 
                  style={{ width: `${Math.min(100, (user.solvedByDifficulty.medium / mediumTotal) * 100)}%` }}
                ></div>
              </div>
            </div>

            {/* Hard */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-rose-700 dark:text-rose-400">Hard</span>
                <span className="tabular-nums text-gray-700 dark:text-gray-300">
                  {user.solvedByDifficulty.hard} / {activePool.filter((p) => p.difficulty === 'Hard').length}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div 
                  className="h-full bg-rose-500 rounded-full" 
                  style={{ width: `${Math.min(100, (user.solvedByDifficulty.hard / hardTotal) * 100)}%` }}
                ></div>
              </div>
            </div>

          </div>

          <button
            type="button"
            onClick={() => onNavigate('dsa_questions')}
            className="text-xs font-extrabold text-[#171717] dark:text-white flex items-center justify-between hover:underline pt-1"
          >
            <span>Browse Full Problem Bank</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* CARD 3: Today's Daily Challenge */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#D8EEDC] neo-border neo-shadow flex flex-col justify-between space-y-4 text-[#171717] min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              Daily Mission
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-white neo-border-sm">
              +50 XP
            </span>
          </div>

          {dailyProblem ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#F4A6C1] neo-border-sm">
                    {dailyProblem.difficulty}
                  </span>
                  <span className="text-xs font-mono font-bold text-gray-800">
                    {dailyProblem.problemId || `#${dailyProblem.number}`}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold tracking-tight">
                  {dailyProblem.title}
                </h2>

                <p className="text-xs text-gray-800 line-clamp-2 leading-relaxed">
                  {dailyProblem.description}
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectProblem(dailyProblem);
                    onNavigate('problem_detail');
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#171717] text-white neo-border-sm font-bold text-xs neo-btn flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_#171717]"
                >
                  <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                  <span>Start Solving Now</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3 py-4">
              <p className="text-xs text-gray-800">Loading daily mission from Supabase...</p>
              <button
                type="button"
                onClick={() => onNavigate('dsa_questions')}
                className="w-full py-2.5 rounded-xl bg-[#171717] text-white neo-border-sm font-bold text-xs neo-btn"
              >
                Browse Problem Bank
              </button>
            </div>
          )}
        </div>

        {/* CARD 4: Learning Progress by Topic */}
        <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-4 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
              Topic Mastery
            </span>
            <button
              type="button"
              onClick={() => onNavigate('dsa_topics')}
              className="text-xs font-bold text-[#171717] dark:text-white hover:underline"
            >
              All Topics
            </button>
          </div>

          <div className="space-y-3">
            {DSA_TOPICS.slice(0, 4).map((t) => {
              const matching = dsaPool.filter((p) => matchesTopic(p.topics || [p.topic], t.name));
              const totalQ = matching.length;
              const solvedQ = matching.filter((p) => user.solvedProblemIds.includes(p.id)).length;
              const pct = totalQ > 0 ? Math.round((solvedQ / totalQ) * 100) : 0;
              return (
                <div key={t.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[#171717] dark:text-white">{t.name}</span>
                    <span className="text-gray-600 dark:text-gray-400 font-mono text-[11px]">
                      {solvedQ}/{totalQ} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div 
                      className="h-full bg-[#F4A6C1] rounded-full" 
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-2.5 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[11px] font-semibold text-gray-700 dark:text-gray-300">
            💡 Next recommended track: <strong>{DSA_TOPICS[0]?.name || 'Arrays & Strings'}</strong>
          </div>
        </div>

        {/* CARD 5: Continue Learning (Recent Problem) */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#FFF0B3] neo-border neo-shadow flex flex-col justify-between space-y-4 text-[#171717] min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Pick Up Where You Left Off
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white neo-border-sm">
              Next Up
            </span>
          </div>

          {continueProblem ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] neo-border-sm">
                    {continueProblem.difficulty}
                  </span>
                  <span className="text-xs font-mono font-bold text-gray-700">
                    {continueProblem.problemId || `#${continueProblem.number}`}
                  </span>
                </div>

                <h2 className="text-lg font-bold">
                  {continueProblem.title}
                </h2>

                <p className="text-xs text-gray-800 line-clamp-2">
                  {continueProblem.topic} · Published in Supabase problem library ({totalPoolCount} problems).
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectProblem(continueProblem);
                  onNavigate('problem_detail');
                }}
                className="w-full py-2.5 rounded-xl bg-[#171717] text-white neo-border-sm font-bold text-xs neo-btn flex items-center justify-center gap-2"
              >
                <span>Resume Solving</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <div className="space-y-3 py-4">
              <p className="text-xs text-gray-800">Select a topic to start coding.</p>
              <button
                type="button"
                onClick={() => onNavigate('languages')}
                className="w-full py-2.5 rounded-xl bg-[#171717] text-white neo-border-sm font-bold text-xs neo-btn"
              >
                Open Programming Tracks
              </button>
            </div>
          )}
        </div>

        {/* CARD 6: Achievement Collection & XP Level */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#F4A6C1] neo-border neo-shadow flex flex-col justify-between space-y-4 text-[#171717] min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-950">
              Badges &amp; Progression
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white neo-border-sm">
              Level {user.level}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap justify-between items-baseline gap-1">
              <span className="text-3xl font-extrabold tabular-nums">{user.xp} XP</span>
              <span className="text-xs font-bold text-gray-800">
                {xpToNext} XP to Level {user.level + 1}
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-white/70 overflow-hidden">
              <div className="h-full bg-[#171717] rounded-full" style={{ width: `${levelProgressPct}%` }}></div>
            </div>
          </div>

          {/* Mini badge collection icons */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {userAchievements.slice(0, 4).map((ach) => (
              <div 
                key={ach.id} 
                className={`p-2 rounded-lg bg-white neo-border-sm flex flex-col items-center justify-center text-center ${
                  ach.unlocked ? '' : 'opacity-65'
                }`}
                title={`${ach.title}: ${ach.description}`}
              >
                <Award className={`w-4 h-4 mb-0.5 ${ach.unlocked ? 'text-amber-700' : 'text-gray-500'}`} aria-hidden="true" />
                <span className="text-[9px] font-bold text-gray-800 truncate w-full">
                  {ach.title.split(' ')[0]}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="text-xs font-extrabold text-[#171717] flex items-center justify-between hover:underline pt-1"
          >
            <span>View All Collectible Badges</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

      </div>

      {/* RECENT SUBMISSIONS & RECOMMENDED PROBLEMS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        
        {/* Recent Submissions (8 Cols) */}
        <div className="lg:col-span-8 min-w-0 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#171717] dark:text-white">Recent Submissions</h2>
            </div>
            <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
              {userSubmissions.length} Recorded
            </span>
          </div>

          {userSubmissions.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] border border-dashed border-gray-300 dark:border-gray-700 text-center space-y-3">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                No submissions recorded yet.
              </p>
              <p className="text-[11px] text-gray-600 dark:text-gray-400">
                Open a problem in the Coding Workspace and submit a solution once code execution is enabled.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('dsa_questions')}
                className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
              >
                Explore Problems
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="md:hidden space-y-2.5">
                {userSubmissions.slice(0, 5).map((sub, i) => {
                  const langLabel =
                    sub.language === 'cpp'
                      ? 'C++'
                      : sub.language.charAt(0).toUpperCase() + sub.language.slice(1);
                  return (
                    <div
                      key={sub.id || i}
                      className="p-3 rounded-xl neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-[#171717] dark:text-white leading-snug">
                          {sub.problemTitle}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            sub.status === 'Accepted'
                              ? 'bg-[#D8EEDC] text-emerald-900'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-gray-600 dark:text-gray-400">
                        <span>{langLabel} · {sub.runtime} · {sub.memory}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const p =
                              activePool.find(
                                (pr) =>
                                  pr.id === sub.problemId ||
                                  pr.problemId === sub.problemId ||
                                  pr.title === sub.problemTitle
                              ) || activePool[0];
                            if (p) {
                              onSelectProblem(p);
                              onNavigate('problem_detail');
                            } else {
                              onNavigate('dsa_questions');
                            }
                          }}
                          className="font-sans text-xs font-bold text-[#171717] dark:text-white underline"
                        >
                          Reattempt
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop / Tablet Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 pr-3">Problem</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 pr-3">Language</th>
                      <th className="py-2.5 pr-3">Runtime</th>
                      <th className="py-2.5 pr-3">Memory</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {userSubmissions.slice(0, 5).map((sub, i) => {
                      const langLabel =
                        sub.language === 'cpp'
                          ? 'C++'
                          : sub.language.charAt(0).toUpperCase() + sub.language.slice(1);
                      return (
                        <tr key={sub.id || i} className="hover:bg-gray-50 dark:hover:bg-[#282828] transition-colors">
                          <td className="py-3 pr-3 font-bold text-[#171717] dark:text-white">{sub.problemTitle}</td>
                          <td className="py-3 pr-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sub.status === 'Accepted'
                                ? 'bg-[#D8EEDC] text-emerald-900'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            }`}>
                              {sub.status}
                            </span>
                          </td>
                          <td className="py-3 pr-3 font-mono text-gray-600 dark:text-gray-400">{langLabel}</td>
                          <td className="py-3 pr-3 font-mono tabular-nums text-gray-600 dark:text-gray-400">{sub.runtime}</td>
                          <td className="py-3 pr-3 font-mono tabular-nums text-gray-600 dark:text-gray-400">{sub.memory}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                const p =
                                  activePool.find(
                                    (pr) =>
                                      pr.id === sub.problemId ||
                                      pr.problemId === sub.problemId ||
                                      pr.title === sub.problemTitle
                                  ) || activePool[0];
                                if (p) {
                                  onSelectProblem(p);
                                  onNavigate('problem_detail');
                                } else {
                                  onNavigate('dsa_questions');
                                }
                              }}
                              className="text-xs font-bold text-[#171717] dark:text-white hover:underline"
                            >
                              Reattempt
                            </button>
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

        {/* Recommended Problems (4 Cols) */}
        <div className="lg:col-span-4 min-w-0 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#171717] dark:text-white">Recommended</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFF0B3] text-[#171717]">
              Interview Picks
            </span>
          </div>

          <div className="space-y-3">
            {dsaPool.length === 0 ? (
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Loading recommended problems from Supabase...
              </p>
            ) : (
              dsaPool.slice(0, 4).map((prob) => (
                <button
                  type="button"
                  key={prob.id}
                  onClick={() => {
                    onSelectProblem(prob);
                    onNavigate('problem_detail');
                  }}
                  className="w-full text-left p-3 rounded-xl neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#1a1a1a] hover:bg-[#F4A6C1]/20 dark:hover:bg-[#2c2c2c] transition-colors cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#171717] dark:text-white">{prob.title}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-600 dark:text-gray-400">
                      <span className="font-semibold text-amber-800 dark:text-amber-400">{prob.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prob.topic}</span>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                </button>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="w-full py-2.5 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm font-bold text-xs neo-btn text-center"
          >
            Review Wrong Answer Notebook
          </button>
        </div>

      </div>

    </div>
  );
};

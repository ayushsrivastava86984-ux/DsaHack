import React, { useEffect, useMemo, useState } from 'react';
import { ScreenId, UserProfile, Problem } from '../types';
import { ExtendedSubmission } from '../services/submissionsService';
import { computeAchievements } from '../utils/achievements';
import { getTodayIsoDate } from '../utils/userData';
import { 
  Award, 
  Calendar, 
  Bookmark, 
  Edit3, 
  Lock, 
} from 'lucide-react';

interface StudentProfilePageProps {
  user: UserProfile;
  problems?: Problem[];
  bookmarkedIds?: string[];
  recentSubmissions?: ExtendedSubmission[];
  onUpdateUser: (updated: Partial<UserProfile>) => void;
  onNavigate: (screen: ScreenId) => void;
  onSelectProblem: (problem: Problem) => void;
}

export const StudentProfilePage: React.FC<StudentProfilePageProps> = ({
  user,
  problems = [],
  bookmarkedIds = [],
  recentSubmissions = [],
  onUpdateUser,
  onNavigate,
  onSelectProblem,
}) => {
  const bookmarkedProblems = useMemo(
    () =>
      problems.filter(
        (p) => bookmarkedIds.includes(p.id) || user.bookmarkedProblemIds.includes(p.id)
      ),
    [problems, bookmarkedIds, user.bookmarkedProblemIds]
  );

  const achievements = useMemo(
    () => computeAchievements(user, recentSubmissions, problems),
    [user, recentSubmissions, problems]
  );
  const unlockedAchievements = achievements.filter((a) => a.unlocked);
  const previewBadges = unlockedAchievements.length > 0
    ? unlockedAchievements.slice(0, 4)
    : achievements.slice(0, 4);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio);
  const [college, setCollege] = useState(user.college || '');

  useEffect(() => {
    if (!isEditing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsEditing(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditing]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({ name, username, bio, college });
    setIsEditing(false);
  };

  const currentYear = new Date().getFullYear();

  const { weeks, currentYearCount } = useMemo(() => {
    const countsByDate = new Map<string, number>();
    let yearTotal = 0;

    recentSubmissions.forEach((sub) => {
      if (!sub.createdAt) return;
      const d = new Date(sub.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const iso = getTodayIsoDate(d);
      countsByDate.set(iso, (countsByDate.get(iso) || 0) + 1);
      if (d.getFullYear() === currentYear) {
        yearTotal += 1;
      }
    });

    // Build 48 weeks ending on the current week's Saturday
    const today = new Date();
    const daysToWeekEnd = 6 - today.getDay();
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + daysToWeekEnd);
    const totalDays = 48 * 7;
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - totalDays + 1);

    const grid = Array.from({ length: 48 }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const cellDate = new Date(startDate);
        cellDate.setDate(startDate.getDate() + w * 7 + d);
        const iso = getTodayIsoDate(cellDate);
        const count = countsByDate.get(iso) || 0;
        const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
        return { iso, count, level };
      })
    );

    return { weeks: grid, currentYearCount: yearTotal };
  }, [recentSubmissions, currentYear]);

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'DH';

  return (
    <div className="py-6 sm:py-10 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
      
      {/* PROFILE HEADER CARD */}
      <div className="p-4 sm:p-6 md:p-8 rounded-3xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 min-w-0 w-full md:w-auto">
          <div className="relative shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl neo-border overflow-hidden bg-[#F4A6C1] shadow-[3px_3px_0px_0px_#171717] flex items-center justify-center">
              {user.avatar ? (
                <img 
                  src={user.avatar} 
                  alt={user.name} 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
                  {initials}
                </span>
              )}
            </div>
            <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-[#D8EEDC] text-[#171717] neo-border-sm text-[10px] font-extrabold">
              Lvl {user.level}
            </span>
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-white">
                {user.name}
              </h1>
              <span className="text-xs font-mono text-gray-600 dark:text-gray-400">@{user.username}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#FFF0B3] text-[#171717]">
                {user.role === 'admin' ? 'Admin' : 'Student'}
              </span>
              {user.isDemo && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#F4A6C1] text-[#171717] neo-border-sm">
                  DEMO MODE
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 max-w-lg leading-relaxed">
              {user.bio}
            </p>

            <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400 pt-1 flex-wrap">
              {user.college && (
                <>
                  <span>{user.college}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>Member since {user.joinedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                Contest Rating: {user.rating}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setName(user.name);
            setUsername(user.username);
            setBio(user.bio);
            setCollege(user.college || '');
            setIsEditing(true);
          }}
          className="px-4 py-2 rounded-xl bg-[#FFF4E6] dark:bg-[#2a2a2a] text-[#171717] dark:text-white neo-border-sm text-xs font-bold neo-btn flex items-center gap-2 shrink-0"
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Edit Profile</span>
        </button>

      </div>

      {/* STATS BENTO ROW: 4 Core Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        
        <div className="p-5 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow text-[#171717] dark:text-white">
          <p className="text-[11px] font-bold text-gray-600 dark:text-gray-400 uppercase">Solved Count</p>
          <p className="text-3xl font-extrabold tabular-nums mt-1">{user.solvedCount}</p>
          <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1">Easy: {user.solvedByDifficulty.easy} · Med: {user.solvedByDifficulty.medium} · Hard: {user.solvedByDifficulty.hard}</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#D8EEDC] neo-border neo-shadow text-[#171717]">
          <p className="text-[11px] font-bold text-emerald-900 uppercase">Active Streak</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold tabular-nums">{user.streak}</span>
            <span className="text-xs font-bold text-orange-800">Days 🔥</span>
          </div>
          <p className="text-[11px] text-gray-700 mt-1">All-time record: {user.maxStreak} days</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FFF0B3] neo-border neo-shadow text-[#171717]">
          <p className="text-[11px] font-bold text-amber-900 uppercase">Total XP Points</p>
          <p className="text-3xl font-extrabold tabular-nums mt-1">{user.xp.toLocaleString()}</p>
          <p className="text-[11px] text-gray-700 mt-1">
            Level {user.level} · {user.isDemo ? 'Demo Session XP' : 'Verified XP'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#F4A6C1] neo-border neo-shadow text-[#171717]">
          <p className="text-[11px] font-bold text-rose-950 uppercase">Submission Accuracy</p>
          <p className="text-3xl font-extrabold tabular-nums mt-1">{user.accuracy}%</p>
          <p className="text-[11px] text-gray-800 mt-1">From {user.totalSubmissions} submissions</p>
        </div>

      </div>

      {/* ACTIVITY HEATMAP (GitHub-style 48 Weeks Grid) */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#9d2757] dark:text-[#F4A6C1]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              Coding Activity Heatmap
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-gray-600 dark:text-gray-400">
            <span>{currentYearCount} Submissions in {currentYear}</span>
            <span className="sm:hidden text-[10px] text-gray-600 dark:text-gray-400 font-sans">(Scroll →)</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="flex gap-1 min-w-[700px]">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((cell, dIdx) => {
                  const colors = [
                    'bg-gray-100 dark:bg-[#1a1a1a]',
                    'bg-[#D8EEDC]/60',
                    'bg-[#D8EEDC]',
                    'bg-[#F4A6C1]',
                  ];
                  return (
                    <div
                      key={dIdx}
                      className={`w-3 h-3 rounded-sm ${colors[cell.level]} transition-colors`}
                      title={`${cell.iso}: ${cell.count} submission${cell.count === 1 ? '' : 's'}`}
                    ></div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 text-[10px] text-gray-600 dark:text-gray-400 font-bold">
          <span>Less</span>
          <div className="w-2.5 h-2.5 rounded-sm bg-gray-100 dark:bg-[#1a1a1a]" aria-hidden="true"></div>
          <div className="w-2.5 h-2.5 rounded-sm bg-[#D8EEDC]/60" aria-hidden="true"></div>
          <div className="w-2.5 h-2.5 rounded-sm bg-[#D8EEDC]" aria-hidden="true"></div>
          <div className="w-2.5 h-2.5 rounded-sm bg-[#F4A6C1]" aria-hidden="true"></div>
          <span>More</span>
        </div>
      </div>

      {/* BADGES & SAVED PROBLEMS SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        
        {/* Unlocked Badges (6 Cols) */}
        <div className="lg:col-span-6 min-w-0 p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              Unlocked Badges ({unlockedAchievements.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="text-xs font-bold text-[#171717] dark:text-white hover:underline"
            >
              All Badges
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {previewBadges.map((badge) => (
              <div 
                key={badge.id}
                className={`p-3.5 rounded-xl neo-border-sm flex items-center gap-3 ${
                  badge.unlocked
                    ? 'bg-[#FFF4E6]/50 dark:bg-[#1a1a1a]'
                    : 'bg-gray-50 dark:bg-[#1a1a1a]/60 opacity-80'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg neo-border-sm flex items-center justify-center font-bold shrink-0 ${
                  badge.unlocked ? 'bg-[#FFF0B3]' : 'bg-gray-200 dark:bg-gray-800'
                }`}>
                  {badge.unlocked ? (
                    <Award className="w-5 h-5 text-amber-800" aria-hidden="true" />
                  ) : (
                    <Lock className="w-4 h-4 text-gray-600 dark:text-gray-400" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#171717] dark:text-white truncate">{badge.title}</p>
                  <p className="text-[10px] text-gray-600 dark:text-gray-400 line-clamp-1">
                    {badge.unlocked ? badge.description : `${badge.progress}/${badge.maxProgress} to unlock`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bookmarked Problems (6 Cols) */}
        <div className="lg:col-span-6 min-w-0 p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              Bookmarked Problems ({bookmarkedProblems.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="text-xs font-bold text-[#171717] dark:text-white hover:underline"
            >
              Open Notebook
            </button>
          </div>

          <div className="space-y-2.5">
            {bookmarkedProblems.length === 0 ? (
              <p className="text-xs text-gray-600 dark:text-gray-400">
                No bookmarked problems yet. Bookmark questions while practicing to save them here.
              </p>
            ) : (
              bookmarkedProblems.slice(0, 4).map((prob) => (
                <button
                  type="button"
                  key={prob.id}
                  onClick={() => {
                    onSelectProblem(prob);
                    onNavigate('problem_detail');
                  }}
                  className="w-full text-left p-3 rounded-xl neo-border-sm bg-gray-50 dark:bg-[#1a1a1a] hover:bg-[#F4A6C1]/20 cursor-pointer flex items-center justify-between gap-2 text-xs transition-colors"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[#171717] dark:text-white break-words">
                      {prob.problemId || `#${prob.number}`}. {prob.title}
                    </span>
                    <div className="flex items-center gap-2 text-[10px] text-gray-600 dark:text-gray-400 mt-0.5">
                      <span className="font-semibold text-amber-800 dark:text-amber-400">{prob.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prob.topic}</span>
                    </div>
                  </div>
                  <Bookmark className="w-4 h-4 text-amber-600 fill-amber-500 shrink-0" aria-hidden="true" />
                </button>
              ))
            )}
          </div>
        </div>

      </div>

      {/* EDIT PROFILE MODAL */}
      {isEditing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
        >
          <div className="bg-white dark:bg-[#212121] neo-border rounded-2xl neo-shadow-lg p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto space-y-4">
            <h2 id="edit-profile-modal-title" className="text-xl font-extrabold text-[#171717] dark:text-white">
              Edit Student Profile
            </h2>

            {user.isDemo && (
              <div className="p-2.5 rounded-xl bg-[#FFF0B3] neo-border-sm text-[11px] font-bold text-[#171717]">
                Demo Mode: Edits update this temporary browser session only and are not saved to a real Supabase account.
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs font-bold">
              <div>
                <label htmlFor="profile-name" className="block text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-username" className="block text-gray-700 dark:text-gray-300 mb-1">Username</label>
                <input
                  id="profile-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-mono"
                />
              </div>

              <div>
                <label htmlFor="profile-college" className="block text-gray-700 dark:text-gray-300 mb-1">College / University</label>
                <input
                  id="profile-college"
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-bio" className="block text-gray-700 dark:text-gray-300 mb-1">Bio</label>
                <textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-extrabold text-xs neo-btn"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

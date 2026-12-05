import React, { useState } from 'react';
import { ScreenId, UserProfile } from '../types';
import { 
  Trophy, 
  Search, 
  Crown, 
} from 'lucide-react';

interface LeaderboardPageProps {
  user: UserProfile;
  onNavigate: (screen: ScreenId) => void;
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ user, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'global' | 'college' | 'weekly' | 'monthly'>('global');
  const [searchQuery, setSearchQuery] = useState('');

  const standings = [
    {
      rank: 1,
      name: user.name,
      username: user.username,
      rating: user.rating,
      solved: user.solvedCount,
      xp: user.xp,
      college: user.college || 'Independent Learner',
      isYou: true,
    },
  ];

  const filteredList = standings.filter((entry) => {
    if (activeTab === 'college' && !user.college) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.username.toLowerCase().includes(q) ||
      entry.college.toLowerCase().includes(q)
    );
  });

  return (
    <div className="py-6 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-12">
      
      {/* Editorial Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-bold">
          <Trophy className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
          <span>Hall of Fame & Ratings</span>
        </div>

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-[#171717] dark:text-white tracking-tight">
          Global & Collegiate <br />
          <span className="text-[#b82964] dark:text-[#F4A6C1]">Leaderboards.</span>
        </h1>

        <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
          Rankings computed strictly from verified session ratings, solved challenges, and earned XP.
        </p>
      </div>

      {/* CURRENT STANDING SPOTLIGHT PODIUM */}
      <div className="max-w-4xl mx-auto pt-4 pb-2">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-6 items-end">
          
          {/* 2nd Place Slot */}
          <div className="flex flex-col items-center min-w-0">
            <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-2xl neo-border bg-[#FFF4E6] flex items-center justify-center font-extrabold text-xs sm:text-sm mb-2 shadow-[2px_2px_0px_0px_#171717] text-gray-600">
              —
            </div>
            <p className="text-[11px] sm:text-sm font-bold text-center text-gray-600 dark:text-gray-400 truncate w-full px-1">
              Awaiting Peer #2
            </p>
            <p className="text-[10px] text-gray-600 dark:text-gray-400 font-mono mb-2">— pts</p>

            <div className="w-full h-24 sm:h-36 rounded-t-2xl bg-[#D8EEDC] neo-border flex flex-col items-center justify-center text-[#171717] neo-shadow px-1 text-center">
              <span className="text-xl sm:text-4xl font-extrabold">2</span>
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">Silver</span>
            </div>
          </div>

          {/* 1st Place (Current Active Account) */}
          <div className="flex flex-col items-center min-w-0 -mt-4 sm:-mt-6">
            <div className="relative mb-2">
              <Crown className="w-5 h-5 sm:w-7 sm:h-7 text-amber-600 absolute -top-4 sm:-top-5 left-1/2 -translate-x-1/2" aria-hidden="true" />
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl neo-border bg-[#F4A6C1] flex items-center justify-center font-extrabold text-sm sm:text-base shadow-[3px_3px_0px_0px_#171717] text-[#171717]">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
            </div>
            <p className="text-xs sm:text-base font-extrabold text-center text-[#171717] dark:text-white truncate w-full px-1">
              {user.name}
            </p>
            <p className="text-[10px] sm:text-[11px] text-amber-800 dark:text-amber-400 font-mono font-bold mb-2">{user.rating} pts</p>

            <div className="w-full h-32 sm:h-48 rounded-t-2xl bg-[#FFF0B3] neo-border flex flex-col items-center justify-center text-[#171717] neo-shadow-lg px-1 text-center">
              <span className="text-2xl sm:text-5xl font-extrabold">1</span>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Your Standing</span>
            </div>
          </div>

          {/* 3rd Place Slot */}
          <div className="flex flex-col items-center min-w-0">
            <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-2xl neo-border bg-[#FFF4E6] flex items-center justify-center font-extrabold text-xs sm:text-sm mb-2 shadow-[2px_2px_0px_0px_#171717] text-gray-600">
              —
            </div>
            <p className="text-[11px] sm:text-sm font-bold text-center text-gray-600 dark:text-gray-400 truncate w-full px-1">
              Awaiting Peer #3
            </p>
            <p className="text-[10px] text-gray-600 dark:text-gray-400 font-mono mb-2">— pts</p>

            <div className="w-full h-20 sm:h-32 rounded-t-2xl bg-[#F4A6C1] neo-border flex flex-col items-center justify-center text-[#171717] neo-shadow px-1 text-center">
              <span className="text-xl sm:text-4xl font-extrabold">3</span>
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">Bronze</span>
            </div>
          </div>

        </div>
      </div>

      {/* FILTER BAR: Global · College · Weekly · Monthly */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
        
        <div role="tablist" aria-label="Leaderboard categories" className="flex items-center gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-[#1a1a1a] text-xs font-bold w-full sm:w-auto justify-start sm:justify-center overflow-x-auto max-w-full">
          {[
            { id: 'global', label: 'Global Ranking' },
            { id: 'college', label: 'College Teams' },
            { id: 'weekly', label: 'This Week' },
            { id: 'monthly', label: 'This Month' },
          ].map((tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#171717] text-white shadow-sm dark:bg-[#F4A6C1] dark:text-[#171717]'
                  : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search student or college"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student or college..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-xs text-[#171717] dark:text-white"
          />
        </div>

      </div>

      {/* FULL LEADERBOARD - RESPONSIVE DUAL VIEW */}
      <div className="rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow overflow-hidden">
        
        {filteredList.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#171717] dark:text-white">
              {activeTab === 'college' && !user.college
                ? 'Add your College / University in your Profile to view collegiate standings.'
                : 'No leaderboard entries match your search.'}
            </p>
            {activeTab === 'college' && !user.college && (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="px-4 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-bold neo-btn"
              >
                Update Profile
              </button>
            )}
          </div>
        ) : (
          <>
            {/* MOBILE CARDS VIEW (< md) */}
            <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-800">
              {filteredList.map((entry) => (
                <div 
                  key={entry.rank}
                  className="p-3.5 space-y-2.5 bg-[#FFF0B3]/40 dark:bg-amber-950/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-full inline-flex items-center justify-center font-extrabold text-xs shadow-sm bg-amber-400 text-black shrink-0">
                        {entry.rank}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-extrabold text-xs text-[#171717] dark:text-white truncate">
                            {entry.name}
                          </p>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#F4A6C1] text-[#171717]">
                            You
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-600 dark:text-gray-400 truncate">
                          {entry.college}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 rounded-md bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm font-mono font-extrabold text-xs text-[#171717] dark:text-white inline-block">
                        {entry.rating} pts
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-gray-600 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-800">
                    <span>{entry.solved} Solved</span>
                    <span className="font-bold text-amber-800 dark:text-amber-400">{entry.xp.toLocaleString()} XP</span>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE VIEW (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b-2 border-[#171717] dark:border-[#383838] bg-[#FFF4E6] dark:bg-[#1a1a1a] text-gray-700 dark:text-gray-300 font-extrabold uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 w-16 text-center">Rank</th>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">College</th>
                    <th className="py-3.5 px-4">Problems Solved</th>
                    <th className="py-3.5 px-4">XP Points</th>
                    <th className="py-3.5 px-4 text-right">Contest Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredList.map((entry) => (
                    <tr 
                      key={entry.rank}
                      className="bg-[#FFF0B3]/40 dark:bg-amber-950/20 font-bold transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center font-extrabold">
                        <span className="w-6 h-6 rounded-full inline-flex items-center justify-center font-bold text-xs bg-amber-400 text-black">
                          {entry.rank}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-[#171717] dark:text-white">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[#D8EEDC] neo-border-sm flex items-center justify-center font-bold text-[11px] text-[#171717]">
                            {entry.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <p className="leading-none">{entry.name}</p>
                            <p className="text-[10px] text-gray-600 dark:text-gray-400 font-normal mt-0.5">@{entry.username}</p>
                          </div>
                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#F4A6C1] text-[#171717]">
                            You
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">
                        {entry.college}
                      </td>

                      <td className="py-3.5 px-4 font-mono tabular-nums text-gray-700 dark:text-gray-300">
                        {entry.solved} Solved
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-amber-800 dark:text-amber-400 tabular-nums">
                        {entry.xp.toLocaleString()} XP
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="px-2.5 py-1 rounded-md bg-[#FFF4E6] dark:bg-[#1a1a1a] neo-border-sm font-mono font-extrabold text-xs text-[#171717] dark:text-white">
                          {entry.rating}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800 bg-[#FFF4E6]/30 dark:bg-[#1a1a1a] text-[11px] text-gray-600 dark:text-gray-400 text-center">
          {user.isDemo
            ? 'DEMO MODE: Standings shown here reflect your temporary browser demo session only and are not submitted to global backend rankings.'
            : 'Global peer rankings appear here once shared public user profiles are enabled on the backend. Your own verified stats update automatically after every submission.'}
        </div>
      </div>

    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { ScreenId } from '../types';
import {
  getUserContestRegistrations,
  isDemoUserId,
  saveUserContestRegistrations,
} from '../utils/userData';
import { 
  Trophy, 
  Calendar, 
  ArrowRight, 
  CheckCircle2, 
} from 'lucide-react';

interface ContestsPageProps {
  userId?: string;
  onNavigate: (screen: ScreenId) => void;
}

interface ContestTrackItem {
  id: string;
  number: number;
  title: string;
  status: 'upcoming' | 'past';
  scheduleLabel: string;
  duration: string;
  problemsCount: number;
  prizeXp: number;
  themeColor: string;
}

const CONTEST_SCHEDULE: ContestTrackItem[] = [
  {
    id: 'cnt-weekly',
    number: 1,
    title: 'DsaHack Weekly Coding Clash',
    status: 'upcoming',
    scheduleLabel: 'Weekly · Saturdays 8:00 PM IST',
    duration: '90 Minutes',
    problemsCount: 4,
    prizeXp: 500,
    themeColor: '#F4A6C1',
  },
  {
    id: 'cnt-biweekly',
    number: 2,
    title: 'Biweekly Speedrun Arena',
    status: 'upcoming',
    scheduleLabel: 'Biweekly · Sundays 2:00 PM IST',
    duration: '75 Minutes',
    problemsCount: 4,
    prizeXp: 350,
    themeColor: '#D8EEDC',
  },
  {
    id: 'cnt-dp-sprint',
    number: 3,
    title: 'Dynamic Programming & Graphs Sprint',
    status: 'upcoming',
    scheduleLabel: 'Monthly Track · Open Practice',
    duration: '120 Minutes',
    problemsCount: 5,
    prizeXp: 750,
    themeColor: '#FFF0B3',
  },
  {
    id: 'cnt-archive',
    number: 4,
    title: 'Algorithm Foundations Practice Set',
    status: 'past',
    scheduleLabel: 'Virtual Practice Archive',
    duration: '90 Minutes',
    problemsCount: 4,
    prizeXp: 250,
    themeColor: '#FFF4E6',
  },
];

export const ContestsPage: React.FC<ContestsPageProps> = ({ userId = '', onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'past'>('all');
  const [registeredIds, setRegisteredIds] = useState<string[]>(() =>
    getUserContestRegistrations(userId)
  );

  const isDemo = isDemoUserId(userId);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  useEffect(() => {
    setRegisteredIds(getUserContestRegistrations(userId));
    setDemoNotice(null);
  }, [userId]);

  const toggleRegister = (contestId: string) => {
    const next = registeredIds.includes(contestId)
      ? registeredIds.filter((id) => id !== contestId)
      : [...registeredIds, contestId];
    setRegisteredIds(next);
    if (userId) {
      saveUserContestRegistrations(userId, next);
    }
    if (isDemo) {
      setDemoNotice(
        'Demo Mode: Contest registration is saved temporarily in your browser only. Sign in with a verified student account for official contest registration.'
      );
    }
  };

  const filteredContests = CONTEST_SCHEDULE.filter((c) => {
    if (activeTab === 'all') return true;
    return c.status === activeTab;
  });

  return (
    <div className="py-6 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-10">
      
      {/* Editorial Contest Arena Hero */}
      <div className="p-5 sm:p-8 md:p-12 rounded-3xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6 sm:gap-8">
        
        <div className="space-y-4 max-w-2xl min-w-0 w-full">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-bold">
            <Trophy className="w-3.5 h-3.5 text-amber-900" aria-hidden="true" />
            <span>Competitive Programming Arena</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-[#171717] dark:text-white tracking-tight">
            Code Fast. Compete Hard. <br />
            <span className="text-[#b82964] dark:text-[#F4A6C1]">Conquer The Arena.</span>
          </h1>

          <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed">
            Register for upcoming algorithmic rounds or launch practice problem sets to sharpen your speed under realistic time limits.
          </p>

          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs font-bold text-gray-700 dark:text-gray-300 pt-2">
            <span>● Timed Problem Sets</span>
            <span className="hidden xs:inline" aria-hidden="true">·</span>
            <span>● Verified XP Progression</span>
            <span className="hidden xs:inline" aria-hidden="true">·</span>
            <span>● Virtual Practice Archive</span>
          </div>
        </div>

        {/* Contest Spotlight Banner */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#FFF0B3] neo-border neo-shadow w-full md:w-80 shrink-0 text-[#171717] space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#171717] text-white">
              PRACTICE ROOM
            </span>
            <span className="text-xs font-mono font-bold">Open Access</span>
          </div>

          <div>
            <h2 className="text-lg font-extrabold">Timed DSA Practice</h2>
            <p className="text-xs text-gray-800 mt-1">
              {registeredIds.length} contest{registeredIds.length === 1 ? '' : 's'} saved to your schedule
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('dsa_questions')}
            className="w-full py-2.5 rounded-xl bg-[#171717] text-white neo-border-sm font-bold text-xs neo-btn text-center shadow-[1.5px_1.5px_0px_0px_#171717]"
          >
            Enter Practice Arena
          </button>
        </div>

      </div>

      {demoNotice && (
        <div role="status" aria-live="polite" className="p-3.5 rounded-xl bg-[#FFF0B3] neo-border-sm text-xs font-bold text-[#171717]">
          🎓 {demoNotice}
        </div>
      )}

      {/* TABS: All · Upcoming · Past */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b-2 border-[#171717] dark:border-[#383838] pb-4">
        
        <div role="tablist" aria-label="Contest schedule filters" className="flex flex-wrap items-center gap-2">
          {(['all', 'upcoming', 'past'] as const).map((tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all ${
                activeTab === tab
                  ? 'bg-[#171717] text-white neo-border-sm shadow-[1.5px_1.5px_0px_0px_#171717] dark:bg-[#F4A6C1] dark:text-[#171717]'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-[#282828]'
              }`}
            >
              {tab === 'past' ? 'Archive' : `${tab} Tracks`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('leaderboard')}
          className="text-xs font-bold text-[#171717] dark:text-white flex items-center gap-1.5 hover:underline"
        >
          <span>View Contest Leaderboards</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

      </div>

      {/* CONTEST CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredContests.map((cnt) => {
          const isRegistered = registeredIds.includes(cnt.id);

          return (
            <div
              key={cnt.id}
              className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-5 sm:space-y-6 min-w-0"
            >
              <div className="space-y-4">
                
                <div className="flex items-center justify-between">
                  <span 
                    className="px-2.5 py-1 rounded-md text-xs font-extrabold neo-border-sm text-[#171717]"
                    style={{ backgroundColor: cnt.themeColor }}
                  >
                    Track #{cnt.number}
                  </span>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    cnt.status === 'upcoming'
                      ? 'bg-[#D8EEDC] text-emerald-950 font-bold'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                  }`}>
                    {cnt.status === 'upcoming' ? 'SCHEDULED' : 'ARCHIVE'}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white">
                    {cnt.title}
                  </h2>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{cnt.scheduleLabel}</span>
                  </p>
                </div>

                {/* Contest Metadata Strip */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-xl bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] neo-border-sm text-center text-[11px] sm:text-xs">
                  <div className="min-w-0">
                    <p className="text-[9px] sm:text-[10px] text-gray-600 dark:text-gray-400 font-bold uppercase">Duration</p>
                    <p className="font-extrabold text-[#171717] dark:text-white mt-0.5">{cnt.duration}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] sm:text-[10px] text-gray-600 dark:text-gray-400 font-bold uppercase">Problems</p>
                    <p className="font-extrabold text-[#171717] dark:text-white mt-0.5">{cnt.problemsCount} Questions</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] sm:text-[10px] text-gray-600 dark:text-gray-400 font-bold uppercase">Bonus XP</p>
                    <p className="font-extrabold text-amber-800 dark:text-amber-400 mt-0.5">+{cnt.prizeXp} XP</p>
                  </div>
                </div>

              </div>

              {/* Bottom Actions */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {isRegistered ? 'Saved to your contest schedule' : 'Open to all registered learners'}
                </span>

                {cnt.status === 'past' ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('dsa_questions')}
                    className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs font-bold text-[#171717] dark:text-white neo-border-sm hover:bg-gray-200"
                  >
                    Open Archive
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-pressed={isRegistered}
                    onClick={() => toggleRegister(cnt.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold neo-border-sm neo-btn flex items-center gap-1.5 ${
                      isRegistered
                        ? 'bg-[#D8EEDC] text-emerald-950'
                        : 'bg-[#F4A6C1] text-[#171717]'
                    }`}
                  >
                    {isRegistered ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-800" aria-hidden="true" />
                        <span>Registered</span>
                      </>
                    ) : (
                      <span>Register Now</span>
                    )}
                  </button>
                )}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};

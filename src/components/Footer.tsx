import React from 'react';
import { ScreenId } from '../types';
import { Code2, Heart, Shield, Terminal, Zap, BookOpen, Trophy } from 'lucide-react';

interface FooterProps {
  onNavigate: (screen: ScreenId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="w-full bg-[#FFF4E6] dark:bg-[#171717] border-t-2 border-[#171717] dark:border-[#383838] transition-colors py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 sm:gap-8">
        
        {/* Brand Column */}
        <div className="sm:col-span-2 lg:col-span-2 space-y-4 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neo-border overflow-hidden bg-black flex items-center justify-center shadow-[2px_2px_0px_0px_#171717] dark:shadow-[2px_2px_0px_0px_#383838] shrink-0">
              <img
                src="/logo.png"
                alt="DsaHack Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-[#171717] dark:text-white">
              Dsa<span className="text-[#F4A6C1]">Hack</span>
            </span>
          </div>

          <p className="text-sm text-gray-700 dark:text-gray-300 max-w-sm leading-relaxed">
            The next-generation competitive programming and Data Structures & Algorithms learning playground. Master logic, conquer tech interviews, and build algorithmic intuition.
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#171717] dark:text-gray-400">
            <span className="px-2.5 py-1 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm">
              Code. Compete. Conquer.
            </span>
            <span className="px-2 py-1 rounded-md bg-[#D8EEDC] text-[#171717] neo-border-sm">
              Java · Python · JS · C++ · C
            </span>
          </div>
        </div>

        {/* Practice Links */}
        <nav aria-label="Practice" className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Practice
          </h2>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>
              <button type="button" onClick={() => onNavigate('languages')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                5 Programming Languages
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('dsa_topics')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                DSA Core Topics
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('dsa_questions')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Problem Directory
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('daily_challenge')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Daily Challenge Mission
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('problem_detail')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Interactive Workspace
              </button>
            </li>
          </ul>
        </nav>

        {/* Compete & Learn */}
        <nav aria-label="Compete and AI" className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Compete & AI
          </h2>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>
              <button type="button" onClick={() => onNavigate('contests')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Weekly & Biweekly Contests
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('leaderboard')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Global & College Rankings
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('ai_mentor')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                AI DSA Mentor
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('achievements')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Achievement Badges & XP
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('notes')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Personal Gotcha Notebook
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('visual_lab')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Visual Code Lab
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('playground')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Multi-Language Playground
              </button>
            </li>
          </ul>
        </nav>

        {/* Account & Community */}
        <nav aria-label="Community and Account" className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Community & Account
          </h2>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>
              <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Student Dashboard
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('skill_map')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Personal Skill Map
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('smart_revision')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Smart Revision Queue
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('profile')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Profile & Heatmap
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('settings')} className="hover:text-[#9d2757] dark:hover:text-[#F4A6C1]">
                Account Settings
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-gray-300 dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-600 dark:text-gray-400 text-center sm:text-left">
        <p>© 2026 DsaHack Inc. Engineered for competitive programmers and tech interview candidates.</p>
        <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-4">
          <span>Student DSA Platform</span>
          <span aria-hidden="true">·</span>
          <span>Supabase Powered</span>
          <span aria-hidden="true">·</span>
          <span>WCAG AA Contrast Compliant</span>
        </div>
      </div>
    </footer>
  );
};

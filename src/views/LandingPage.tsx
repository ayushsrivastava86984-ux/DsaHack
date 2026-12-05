import React, { useState } from 'react';
import { ScreenId, Language, Problem } from '../types';
import { DSA_TOPICS } from '../data/mockData';
import { matchesTopic } from '../services/problemsService';
import { 
  ArrowRight, 
  Terminal, 
  Code2, 
  Sparkles, 
  Trophy, 
  Flame, 
  Layers, 
  Brain, 
  Cpu, 
  CheckCircle2, 
  Zap, 
  GitBranch, 
  Check, 
  ChevronRight,
  Play,
  Award,
  BookOpen,
  Calendar,
  Building2,
  Lock,
  Clock,
  Compass,
  Star,
  UserPlus
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectLanguage?: (langId: string) => void;
  onSelectTopic?: (topicName: string) => void;
  problems?: Problem[];
}

export const LandingPage: React.FC<LandingPageProps> = ({ 
  onNavigate, 
  onSelectLanguage, 
  onSelectTopic,
  problems = [],
}) => {
  // Interactive demo state for live code preview on the home page
  const [activePreviewTab, setActivePreviewTab] = useState<'editor' | 'ai' | 'topics' | 'contests'>('editor');
  const [demoLang, setDemoLang] = useState<Language>('python');
  const [demoHintStep, setDemoHintStep] = useState<number>(1);
  const [demoRunOutput, setDemoRunOutput] = useState<string | null>(null);

  const heroSnippets: Record<Language, string> = {
    python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        seen = {}\n        for i, num in enumerate(nums):\n            if target - num in seen:\n                return [seen[target - num], i]\n            seen[num] = i`,
    javascript: `var twoSum = function(nums, target) {\n    const seen = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const diff = target - nums[i];\n        if (seen.has(diff)) return [seen.get(diff), i];\n        seen.set(nums[i], i);\n    }\n};`,
    java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int diff = target - nums[i];\n            if (seen.containsKey(diff)) return new int[]{seen.get(diff), i};\n            seen.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}`,
    cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        unordered_map<int, int> seen;\n        for (int i = 0; i < nums.size(); i++) {\n            int diff = target - nums[i];\n            if (seen.count(diff)) return {seen[diff], i};\n            seen[nums[i]] = i;\n        }\n        return {};\n    }\n};`,
    c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    // Write your O(n) hash or O(n^2) scan here\n    *returnSize = 0;\n    return NULL;\n}`,
  };

  const handleSimulateRun = () => {
    setDemoRunOutput(
      'Code execution is currently unavailable in preview.\nSign up free to open the Monaco Coding Workspace, save drafts, and practice with Gemini AI Mentor.'
    );
  };

  return (
    <div className="w-full">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden py-10 sm:py-16 lg:py-24 px-3 sm:px-6 lg:px-8 border-b-2 border-[#171717] dark:border-[#383838]">
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none bg-[radial-gradient(#171717_1px,transparent_1px)] [background-size:24px_24px]"></div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
            
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FFF0B3] text-[#171717] neo-border-sm text-[11px] sm:text-xs font-bold neo-shadow-sm max-w-full">
              <Sparkles className="w-3.5 h-3.5 text-[#171717] shrink-0" aria-hidden="true" />
              <span className="truncate sm:whitespace-normal">Next-Gen Algorithm &amp; Programming Playground</span>
            </div>

            <h1 className="text-[clamp(1.85rem,5vw,3.75rem)] font-extrabold tracking-tight text-[#171717] dark:text-white leading-[1.08] text-balance">
              Think in Code. <br className="hidden sm:inline" />
              <span className="relative inline-block mt-1">
                <span className="relative z-10">Grow Through</span>
                <span className="absolute bottom-1 left-0 right-0 h-3 sm:h-4 bg-[#F4A6C1] -rotate-1 -z-0 rounded" aria-hidden="true"></span>
              </span> Practice.
            </h1>

            <p className="text-sm sm:text-xl text-gray-700 dark:text-gray-300 max-w-2xl leading-relaxed">
              Learn programming, master DSA and build the problem-solving skills to become interview-ready. Code in 5 languages, get progressive AI mentoring without spoilers, and track streaks.
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col xs:flex-row items-stretch xs:items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="w-full xs:w-auto justify-center px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm sm:text-base neo-btn neo-shadow flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Get Started (Sign Up Free)</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dsa_questions')}
                className="w-full xs:w-auto justify-center px-6 py-3.5 rounded-xl bg-white dark:bg-[#262626] text-[#171717] dark:text-white neo-border font-bold text-sm sm:text-base neo-btn neo-shadow hover:bg-gray-50 dark:hover:bg-[#303030] flex items-center gap-2"
              >
                <Play className="w-4 h-4 text-[#171717] dark:text-[#F4A6C1] fill-current" aria-hidden="true" />
                <span>Solve Questions</span>
              </button>
            </div>

            {/* Language Tag Strip */}
            <div className="pt-4 flex items-center gap-3 flex-wrap">
              <span className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                5 Native Languages:
              </span>
              {['Java', 'Python', 'JavaScript', 'C++', 'C'].map((lang, idx) => {
                const bgColors = ['#F4A6C1', '#D8EEDC', '#FFF0B3', '#F4A6C1', '#D8EEDC'];
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      const normalized = lang === 'C++' ? 'cpp' : lang.toLowerCase();
                      if (onSelectLanguage) {
                        onSelectLanguage(normalized);
                      } else {
                        onNavigate('languages');
                      }
                    }}
                    className="px-2.5 py-1 text-xs font-extrabold neo-border-sm rounded-md shadow-[1.5px_1.5px_0px_0px_#171717] dark:shadow-[1.5px_1.5px_0px_0px_#383838] text-[#171717] hover:scale-105 transition-transform"
                    style={{ backgroundColor: bgColors[idx] }}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>

          </div>

          {/* Right Column: Visual Composition with Hero 3D Render & Interactive Mini Card */}
          <div className="lg:col-span-5 min-w-0 relative">
            <div className="relative rounded-2xl neo-border neo-shadow-lg overflow-hidden bg-white dark:bg-[#212121]">
              <div className="bg-[#171717] dark:bg-[#2a2a2a] px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 border-[#171717] dark:border-[#383838]">
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#F4A6C1] neo-border-sm"></span>
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FFF0B3] neo-border-sm"></span>
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#D8EEDC] neo-border-sm"></span>
                </div>
                <span className="text-[11px] sm:text-xs font-mono font-bold text-white tracking-wide truncate">
                  DsaHack Interactive Engine
                </span>
                <span className="text-[10px] font-mono text-[#D8EEDC] font-semibold shrink-0">
                  ● Ready
                </span>
              </div>

              <div className="relative aspect-4/3 overflow-hidden bg-[#eaf4ec] dark:bg-[#1a1a1a]">
                <img
                  src="/images/dsa_hero_composition_1793517787857.jpg"
                  alt="DsaHack 3D Playground Composition"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Bottom Interactive Strip */}
              <div className="p-3 sm:p-4 bg-white dark:bg-[#212121] border-t-2 border-[#171717] dark:border-[#383838] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#D8EEDC] neo-border-sm flex items-center justify-center font-bold text-[#171717] shrink-0" aria-hidden="true">
                    <Flame className="w-4 h-4 text-orange-600 fill-orange-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#171717] dark:text-white truncate">Daily Coding Mission</p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-400">Build your streak · +50 XP per solve</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('daily_challenge')}
                  className="px-3 py-1.5 rounded-md bg-[#FFF0B3] neo-border-sm text-xs font-bold text-[#171717] hover:bg-[#ffe58f] transition-colors shrink-0"
                >
                  Solve Today
                </button>
              </div>
            </div>

            {/* Floating Contest Ribbon */}
            <div className="hidden sm:flex absolute -bottom-4 left-3 xl:-left-6 bg-[#D8EEDC] neo-border rounded-xl p-3 neo-shadow items-center gap-3 text-[#171717] animate-bounce [animation-duration:3s]">
              <Trophy className="w-6 h-6 text-amber-700 fill-amber-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-extrabold leading-none">Competitive Arena</p>
                <p className="text-[10px] font-bold text-gray-700 mt-0.5">Weekly Contests &amp; XP</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. COMPREHENSIVE FEATURES GRID - SHOWCASING ALL WEBSITE CAPABILITIES */}
      <section className="py-12 sm:py-20 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10 sm:space-y-14">
        
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-block px-3 py-1 rounded-md bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-bold uppercase tracking-wider">
            Platform Capabilities & Features
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#171717] dark:text-white">
            Everything You Need To Crack Tech Interviews
          </h2>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            DsaHack bridges pure coding practice with guided pedagogical mentoring, competitive arenas, and spaced-repetition revision.
          </p>
        </div>

        {/* 9 Feature Cards - Bento Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          
          {/* Feature 1: 5 Language-Wise Programming Tracks */}
          <button
            type="button"
            onClick={() => onNavigate('languages')}
            className="text-left p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#F4A6C1] neo-border-sm flex items-center justify-center font-bold text-[#171717]" aria-hidden="true">
                  <Code2 className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-[#171717]">
                  5 Languages
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors">
                5 Programming Language Libraries
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Master <strong>Java</strong>, <strong>Python</strong>, <strong>C</strong>, <strong>C++</strong>, and <strong>JavaScript</strong> in independent topic-wise tracks from Basic syntax to OOP, pointers, STL, and Async/Await.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold text-[#171717] dark:text-white gap-1 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span>Explore 5 Languages</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 2: DSA Core Topic Syllabus */}
          <button
            type="button"
            onClick={() => onNavigate('dsa_topics')}
            className="text-left p-6 rounded-2xl bg-[#FFF4E6] dark:bg-[#242424] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#FFF0B3] neo-border-sm flex items-center justify-center font-bold text-[#171717]" aria-hidden="true">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white text-[#171717] neo-border-sm">
                  5-Lang Editor
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors">
                Visual DSA Interview Tracks
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Structured topic cards covering Arrays, Strings, Two Pointers, Sliding Window, Linked Lists, Trees, Graphs, and Dynamic Programming — solvable in all 5 languages.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold text-[#171717] dark:text-white gap-1 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span>View DSA Topics</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 3: Progressive AI DSA Mentor */}
          <button
            type="button"
            onClick={() => onNavigate('ai_mentor')}
            className="text-left p-6 rounded-2xl bg-[#D8EEDC] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group text-[#171717]"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center font-bold" aria-hidden="true">
                  <Brain className="w-5 h-5 text-emerald-800" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#171717] text-white">
                  Gemini AI
                </span>
              </div>
              <h3 className="text-xl font-bold">
                Non-Spoiler AI DSA Mentor
              </h3>
              <p className="text-xs text-gray-800 leading-relaxed">
                Stuck on a test case? Receive progressive hints (Level 1 Intuition → Level 2 Data Structure → Level 3 Pseudocode) without spoiling direct code. Request line-by-line code breakdowns and Big-O analysis.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold gap-1 pt-2 border-t border-black/10">
              <span>Talk to AI Mentor</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 4: Distraction-Free Code Workspace */}
          <button
            type="button"
            onClick={() => onNavigate('problem_detail')}
            className="text-left p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#171717] text-white neo-border-sm flex items-center justify-center font-bold" aria-hidden="true">
                  <Terminal className="w-5 h-5 text-[#F4A6C1]" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF0B3] text-[#171717]">
                  IDE Workspace
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors">
                Professional Coding Editor
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Monaco-inspired dark coding editor with custom test cases, multiple language compilers, real runtime metrics (ms / MB), standard output console, and progressive hint disclosure.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold text-[#171717] dark:text-white gap-1 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span>Launch IDE</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 5: Daily Mission & Unbroken Streak */}
          <button
            type="button"
            onClick={() => onNavigate('daily_challenge')}
            className="text-left p-6 rounded-2xl bg-[#FFF0B3] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group text-[#171717]"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center font-bold" aria-hidden="true">
                  <Flame className="w-5 h-5 text-orange-600 fill-orange-500" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white neo-border-sm">
                  +50 XP
                </span>
              </div>
              <h3 className="text-xl font-bold">
                Daily Challenge & Streak Saver
              </h3>
              <p className="text-xs text-gray-800 leading-relaxed">
                Build an unbroken daily coding habit with 1 curated problem every 24 hours, live countdown timer to midnight, streak freeze protection, and a 30-day consistency heatmap.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold gap-1 pt-2 border-t border-black/10">
              <span>View Daily Mission</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 6: Competitive Arena & Contests */}
          <button
            type="button"
            onClick={() => onNavigate('contests')}
            className="text-left p-6 rounded-2xl bg-[#F4A6C1] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group text-[#171717]"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-white neo-border-sm flex items-center justify-center font-bold" aria-hidden="true">
                  <Trophy className="w-5 h-5 text-amber-700" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white neo-border-sm">
                  Live Rating
                </span>
              </div>
              <h3 className="text-xl font-bold">
                Weekly & Biweekly Contests
              </h3>
              <p className="text-xs text-gray-800 leading-relaxed">
                Test your skills under strict competition time constraints. Solve 4-5 problems in 90 minutes, earn contest rating points, and battle students from top universities globally.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold gap-1 pt-2 border-t border-black/10">
              <span>Enter Contest Arena</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 7: Global & Collegiate Leaderboard */}
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="text-left p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#FFF0B3] neo-border-sm flex items-center justify-center font-bold text-[#171717]" aria-hidden="true">
                  <Award className="w-5 h-5 text-amber-800" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-[#171717]">
                  Top Podium
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors">
                Podium & College Rankings
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Climb the 1st, 2nd, and 3rd place podium. Filter rankings by Global, College teams (IIT, MIT, Stanford, BITS, ETH), Weekly sprints, or Monthly leaderboards.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold text-[#171717] dark:text-white gap-1 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span>View Leaderboard</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 8: Gamification, Badges & XP */}
          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="text-left p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#D8EEDC] neo-border-sm flex items-center justify-center font-bold text-[#171717]" aria-hidden="true">
                  <Zap className="w-5 h-5 text-orange-600" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF4E6] text-[#171717]">
                  Collectible
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors">
                Gamification & Badges
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Earn XP for every test case passed and unlock collectible badges: First Blood, Firekeeper (10-day streak), Century Club (100 Solved), Graph Gladiator, and DP Alchemist.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold text-[#171717] dark:text-white gap-1 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span>See All Badges</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Feature 9: Wrong Answer Notebook & Revision */}
          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="text-left p-6 rounded-2xl bg-[#FFF4E6] dark:bg-[#242424] neo-border neo-shadow flex flex-col justify-between space-y-5 cursor-pointer hover:-translate-y-1 transition-all group"
          >
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#F4A6C1] neo-border-sm flex items-center justify-center font-bold text-[#171717]" aria-hidden="true">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white text-[#171717] neo-border-sm">
                  Gotcha Vault
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717] dark:text-white group-hover:text-[#9d2757] dark:group-hover:text-[#F4A6C1] transition-colors">
                Wrong Answer & Gotcha Notebook
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Save edge-case pitfalls, tricky off-by-one errors, and interview takeaways in a personal revision notebook. One-click "Reattempt" button for spaced repetition before real interviews.
              </p>
            </div>
            <div className="w-full flex items-center text-xs font-bold text-[#171717] dark:text-white gap-1 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span>Open Gotcha Notebook</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

        </div>

      </section>

      {/* 3. INTERACTIVE LIVE FEATURE PREVIEW (Try it directly on the Home Page) */}
      <section className="py-16 bg-white dark:bg-[#1a1a1a] border-y-2 border-[#171717] dark:border-[#383838] px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#9d2757] dark:text-[#F4A6C1]">
              Live Interactive Demonstration
            </span>
            <h2 className="text-3xl font-extrabold text-[#171717] dark:text-white">
              Experience DsaHack in Action
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Test out the workspace, review progressive AI hints, and explore topics right here.
            </p>
          </div>

          {/* Interactive Feature Tabs */}
          <div
            role="tablist"
            aria-label="Interactive demo previews"
            className="flex items-center justify-center gap-2 flex-wrap"
          >
            {[
              { id: 'editor', label: '🖥️ Code Runner Preview' },
              { id: 'ai', label: '🤖 AI Progressive Hint Demo' },
              { id: 'topics', label: '📚 18 Topic Catalog' },
              { id: 'contests', label: '🏆 Live Contest Preview' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`preview-tab-${tab.id}`}
                aria-selected={activePreviewTab === tab.id}
                aria-controls={`preview-panel-${tab.id}`}
                onClick={() => setActivePreviewTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all neo-border-sm ${
                  activePreviewTab === tab.id
                    ? 'bg-[#171717] text-white shadow-[2px_2px_0px_0px_#171717] dark:bg-[#F4A6C1] dark:text-[#171717]'
                    : 'bg-[#FFF4E6] dark:bg-[#282828] text-gray-700 dark:text-gray-300 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            id={`preview-panel-${activePreviewTab}`}
            aria-labelledby={`preview-tab-${activePreviewTab}`}
          >
            {/* Tab 1: Live Code Editor Preview */}
            {activePreviewTab === 'editor' && (
              <div className="rounded-2xl neo-border neo-shadow-lg overflow-hidden bg-[#171717] text-white max-w-4xl mx-auto">
                <div className="bg-[#212121] px-3 sm:px-4 py-3 border-b border-[#333333] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#F4A6C1]">Problem #1: Two Sum</span>
                    <span className="text-gray-400" aria-hidden="true">·</span>
                    <span className="text-emerald-400">Easy</span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3">
                    <select
                      aria-label="Select preview programming language"
                      value={demoLang}
                      onChange={(e) => setDemoLang(e.target.value as Language)}
                      className="bg-[#171717] text-white border border-[#404040] rounded px-2.5 py-1 text-xs"
                    >
                      <option value="python">Python 3</option>
                      <option value="javascript">JavaScript</option>
                      <option value="java">Java</option>
                      <option value="cpp">C++</option>
                      <option value="c">C</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleSimulateRun}
                      className="px-3.5 py-1 rounded-md bg-[#F4A6C1] text-[#171717] font-bold text-xs neo-btn"
                    >
                      Run Code
                    </button>
                  </div>
                </div>

                <div className="p-4 font-mono text-xs text-gray-300 bg-[#171717] overflow-x-auto leading-relaxed">
                  <pre>{heroSnippets[demoLang]}</pre>
                </div>

                {demoRunOutput && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="p-4 bg-[#141414] border-t border-[#333333] font-mono text-xs text-amber-300 whitespace-pre-wrap"
                  >
                    {demoRunOutput}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Live AI Progressive Hint Preview */}
            {activePreviewTab === 'ai' && (
              <div className="rounded-2xl neo-border neo-shadow p-6 bg-[#FFF4E6] dark:bg-[#212121] max-w-3xl mx-auto space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D8EEDC] neo-border-sm flex items-center justify-center font-bold" aria-hidden="true">
                    <Brain className="w-5 h-5 text-emerald-800" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#171717] dark:text-white">
                      DsaHack AI Progressive Hint System (No Spoilers)
                    </h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Step through levels of guidance as you need them.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[1, 2, 3].map((step) => (
                    <button
                      key={step}
                      type="button"
                      aria-pressed={demoHintStep === step}
                      onClick={() => setDemoHintStep(step)}
                      className={`p-2.5 rounded-xl neo-border-sm text-center text-xs font-bold transition-all ${
                        demoHintStep === step
                          ? 'bg-[#F4A6C1] text-[#171717] neo-shadow-sm'
                          : 'bg-white dark:bg-[#1a1a1a] text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      Level {step} {step === 1 ? 'Intuition' : step === 2 ? 'Approach' : 'Pseudocode'}
                    </button>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs leading-relaxed text-[#171717] dark:text-gray-200">
                  {demoHintStep === 1 && (
                    <p>💡 <strong>Level 1 Intuition:</strong> A brute force search uses nested loops in O(N²) time. Instead, compute what complement value Y = target - X you need at index i.</p>
                  )}
                  {demoHintStep === 2 && (
                    <p>🔍 <strong>Level 2 Approach:</strong> Use a Hash Map to store previously visited elements. Since hash lookup takes $O(1)$ average time, this brings the overall complexity down to linear $O(N)$.</p>
                  )}
                  {demoHintStep === 3 && (
                    <div>
                      <p className="font-bold">📝 Level 3 Pseudocode:</p>
                      <pre className="mt-1 p-2.5 rounded bg-gray-100 dark:bg-[#252525] font-mono text-[11px] overflow-x-auto text-gray-800 dark:text-gray-200">
{`seen = {}
for i, num in enumerate(nums):
    diff = target - num
    if diff in seen:
        return [seen[diff], i]
    seen[num] = i`}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: 18 Topic Catalog Preview */}
            {activePreviewTab === 'topics' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 max-w-5xl mx-auto">
                {DSA_TOPICS.slice(0, 12).map((t) => {
                  const count = problems.filter((p) =>
                    matchesTopic(p.topics && p.topics.length > 0 ? p.topics : [p.topic], t.name)
                  ).length;

                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => {
                        if (onSelectTopic) onSelectTopic(t.name);
                        onNavigate('dsa_questions');
                      }}
                      className="w-full p-3.5 rounded-xl bg-white dark:bg-[#212121] neo-border-sm text-center cursor-pointer hover:bg-[#F4A6C1] transition-colors group"
                    >
                      <span className="block text-xs font-extrabold text-[#171717] dark:text-white group-hover:text-[#171717] truncate">
                        {t.name}
                      </span>
                      <span className="block text-[10px] text-gray-600 dark:text-gray-400 group-hover:text-[#171717] mt-0.5 font-mono">
                        {count} {count === 1 ? 'Question' : 'Questions'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tab 4: Contest Arena Preview */}
            {activePreviewTab === 'contests' && (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="space-y-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#FFF0B3] text-[#171717]">
                    Contest Track
                  </span>
                  <h3 className="text-xl font-extrabold text-[#171717] dark:text-white">
                    Scheduled Algorithmic Contests
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Register for upcoming coding rounds, practice timed problem sets, and track XP milestones.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('contests')}
                  className="px-5 py-2.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-extrabold text-xs neo-btn whitespace-nowrap"
                >
                  Open Contest Arena
                </button>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* 4. COMPANY INTERVIEW PREPARATION TAGS */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center space-y-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
          Targeted Interview Questions For Top Engineering Teams
        </p>

        <div className="flex items-center justify-center gap-3 flex-wrap">
          {['Google', 'Meta', 'Amazon', 'Microsoft', 'Apple', 'Netflix', 'Uber', 'Goldman Sachs'].map((comp) => (
            <span
              key={comp}
              className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#212121] neo-border-sm text-xs font-bold text-[#171717] dark:text-white shadow-[1.5px_1.5px_0px_0px_#171717] dark:shadow-[1.5px_1.5px_0px_0px_#383838]"
            >
              {comp}
            </span>
          ))}
        </div>
      </section>

      {/* 5. HOW DSAHACK WORKS - 3-STEP PIPELINE */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#9d2757] dark:text-[#F4A6C1]">
            Methodology
          </span>
          <h2 className="text-3xl font-extrabold text-[#171717] dark:text-white">
            How DsaHack Builds Problem-Solving Intuition
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#F4A6C1] neo-border flex items-center justify-center text-xl font-extrabold text-[#171717]">
              1
            </div>
            <h3 className="text-xl font-bold text-[#171717] dark:text-white">
              Learn Invariants, Not Code
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              Understand why Sliding Windows work on contiguous constraints and how Monotonic Stacks eliminate redundant comparison loops.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#D8EEDC] neo-border neo-shadow space-y-4 text-[#171717]">
            <div className="w-12 h-12 rounded-xl bg-[#171717] text-white neo-border-sm flex items-center justify-center text-xl font-extrabold">
              2
            </div>
            <h3 className="text-xl font-bold">
              Solve with Native Tooling
            </h3>
            <p className="text-sm text-gray-800 leading-relaxed">
              Code in your target language (Java, Python, JS, C++, C) with instant test verification and zero distraction.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#FFF0B3] neo-border neo-shadow space-y-4 text-[#171717]">
            <div className="w-12 h-12 rounded-xl bg-[#171717] text-white neo-border-sm flex items-center justify-center text-xl font-extrabold">
              3
            </div>
            <h3 className="text-xl font-bold">
              Retain via Gotcha Notebook
            </h3>
            <p className="text-sm text-gray-800 leading-relaxed">
              Save tricky test cases into your Personal Gotcha Vault so you never repeat the same algorithmic error during technical interviews.
            </p>
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION */}
      <section className="py-12 sm:py-20 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow-lg p-5 sm:p-10 lg:p-14 text-center space-y-5 sm:space-y-6 relative overflow-hidden">
          <div className="inline-block px-3 py-1 rounded-full bg-[#F4A6C1] neo-border-sm text-xs font-extrabold text-[#171717]">
            Free Student Access
          </div>

          <h2 className="text-[clamp(1.6rem,4.5vw,3rem)] font-extrabold text-[#171717] dark:text-white max-w-2xl mx-auto tracking-tight leading-tight">
            Ready to Code, Compete and Conquer?
          </h2>

          <p className="text-sm sm:text-lg text-gray-700 dark:text-gray-300 max-w-xl mx-auto">
            Join thousands of competitive programmers building real logic every day.
          </p>

          <div className="pt-2 sm:pt-4 flex flex-col sm:flex-row flex-wrap justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="w-full sm:w-auto justify-center px-5 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm sm:text-base neo-btn neo-shadow flex items-center gap-2"
            >
              <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Create Free Student Account</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dsa_questions')}
              className="w-full sm:w-auto justify-center px-5 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-white dark:bg-[#2a2a2a] text-[#171717] dark:text-white neo-border font-bold text-sm sm:text-base neo-btn neo-shadow"
            >
              Explore & Solve DSA Problems
            </button>
          </div>
        </div>
      </section>

    </div>
  );
};

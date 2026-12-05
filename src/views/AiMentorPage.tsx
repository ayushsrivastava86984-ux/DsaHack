import React, { useState, useMemo, useEffect } from 'react';
import { ScreenId, Problem, Language, HelpLevel, MistakeAnalysis } from '../types';
import { requestMentorChat, requestMistakeDetective } from '../services/aiMentorService';
import {
  Sparkles,
  Send,
  Brain,
  Clock,
  Zap,
  Code2,
  Lightbulb,
  ArrowRight,
  Bot,
  AlertTriangle,
  Search,
  ShieldAlert,
} from 'lucide-react';

interface AiMentorPageProps {
  onNavigate: (screen: ScreenId) => void;
  problems?: Problem[];
  contextProblem?: Problem;
  contextCode?: string;
  contextLanguage?: Language;
  contextVerdict?: string;
  contextErrorOutput?: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'mentor';
  text: string;
  timestamp: string;
  mode?: string;
  isError?: boolean;
}

const HELP_LEVEL_META: { level: HelpLevel; label: string; desc: string }[] = [
  { level: 1, label: 'Level 1: Small Hint', desc: 'Gentle nudge, zero spoilers' },
  { level: 2, label: 'Level 2: Concept', desc: 'Explain underlying invariant' },
  { level: 3, label: 'Level 3: Debug Guide', desc: 'Trace failing inputs step-by-step' },
  { level: 4, label: 'Level 4: Full Walkthrough', desc: 'Complete fix & complexity' },
];

export const AiMentorPage: React.FC<AiMentorPageProps> = ({
  onNavigate,
  problems = [],
  contextProblem,
  contextCode = '',
  contextLanguage = 'python',
  contextVerdict = '',
  contextErrorOutput = '',
}) => {
  const availableProblems = useMemo(() => problems, [problems]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-0',
      sender: 'mentor',
      text: `Hello! I'm your **DsaHack AI Mentor & Mistake Detective**. 🤖\n\nChoose your **Help Level (1–4)** below:\n- 💡 **Level 1 (Small Hint):** Conceptual nudge without spoiling code\n- 🧠 **Level 2 (Explain Concept):** Core programming or DSA invariant\n- 🔍 **Level 3 (Guide Debugging):** Step-by-step trace guidance\n- 📘 **Level 4 (Detailed Explanation):** Complete breakdown & complexity\n\nWhat would you like to work through today?`,
      timestamp: 'Just now',
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [helpLevel, setHelpLevel] = useState<HelpLevel>(1);
  const [activeProblem, setActiveProblem] = useState<Problem | undefined>(
    contextProblem || availableProblems[0]
  );
  const [userCodeInput, setUserCodeInput] = useState(
    contextCode || contextProblem?.starterCode[contextLanguage] || ''
  );

  useEffect(() => {
    const next = contextProblem || availableProblems[0];
    if (next && (!activeProblem || (contextProblem && activeProblem.id !== contextProblem.id))) {
      setActiveProblem(next);
      setDetectiveResult(null);
      setDetectiveError(null);
      if (contextCode) {
        setUserCodeInput(contextCode);
      } else {
        setUserCodeInput(next.starterCode[next.language || contextLanguage] || '');
      }
    } else if (contextCode && contextCode !== userCodeInput) {
      setUserCodeInput(contextCode);
    }
  }, [contextProblem, contextCode, availableProblems, contextLanguage, activeProblem, userCodeInput]);

  const [detectiveResult, setDetectiveResult] = useState<MistakeAnalysis | null>(null);
  const [detectiveError, setDetectiveError] = useState<string | null>(null);
  const [isRunningDetective, setIsRunningDetective] = useState(false);

  const sendMessageToApi = async (promptText: string, mode: string = 'general_chat') => {
    if (!promptText.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text: `[Level ${helpLevel}] ${promptText}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsLoading(true);

    const res = await requestMentorChat({
      prompt: promptText,
      mode,
      problem: activeProblem,
      userCode: userCodeInput,
      language: contextLanguage,
      helpLevel,
    });

    setIsLoading(false);

    if (!res.ok) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-error`,
          sender: 'mentor',
          text:
            res.error ||
            'AI Mentor is currently unavailable because GEMINI_API_KEY is not configured on the server.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}-mentor`,
        sender: 'mentor',
        text: res.text || '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleRunMistakeDetective = async () => {
    setIsRunningDetective(true);
    setDetectiveError(null);
    const knownVerdict =
      contextVerdict === 'Compilation Error' ||
      contextVerdict === 'Runtime Error' ||
      contextVerdict === 'Time Limit Exceeded' ||
      contextVerdict === 'Wrong Answer'
        ? contextVerdict
        : undefined;

    const res = await requestMistakeDetective({
      problem: activeProblem,
      userCode: userCodeInput,
      language: contextLanguage,
      helpLevel,
      executionResult: knownVerdict
        ? {
            mode: 'run',
            verdict: knownVerdict,
            compileOutput: contextErrorOutput || undefined,
          }
        : undefined,
    });
    setIsRunningDetective(false);
    if (!res.ok || !res.analysis) {
      setDetectiveResult(null);
      setDetectiveError(
        res.error ||
          'Mistake Detective is unavailable until GEMINI_API_KEY is configured on the server.'
      );
      return;
    }
    setDetectiveResult(res.analysis);
  };

  const handleQuickAction = (actionType: string) => {
    const probTitle = activeProblem?.title || 'this problem';
    const probTopic = activeProblem?.topic || 'Algorithms';
    let prompt = '';
    if (actionType === 'hint') {
      prompt = `Give me Level ${helpLevel} hint guidance for "${probTitle}".`;
    } else if (actionType === 'explain') {
      prompt = `Explain the problem statement and edge cases of "${probTitle}" simply.`;
    } else if (actionType === 'complexity') {
      prompt = `Analyze Time and Space Complexity of my ${contextLanguage} code for "${probTitle}".`;
    } else if (actionType === 'line_by_line') {
      prompt = `Explain my ${contextLanguage} code line by line with clear reasoning.`;
    } else if (actionType === 'optimize') {
      prompt = `How can I optimize my solution for "${probTitle}"?`;
    } else if (actionType === 'generate_practice') {
      prompt = `Generate a follow-up practice problem similar to ${probTopic}.`;
    }

    sendMessageToApi(prompt, actionType);
  };

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* Top Header Card */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl neo-border overflow-hidden bg-[#D8EEDC] shrink-0 shadow-[2px_2px_0px_0px_#171717]">
            <img
              src="/images/dsa_ai_mentor_avatar_1793517788524.jpg"
              alt="DsaHack AI Mentor Mascot"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white">
                DsaHack AI Mentor &amp; Mistake Detective
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-[#171717]">
                4-Level Progressive Help
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Analyze failing submissions, uncover edge cases, and build real intuition from Level 1 Hints up to Level 4 Walkthroughs.
            </p>
          </div>
        </div>

        {/* Current Working Problem Picker (supports full Programming + DSA pool from Supabase) */}
        <div className="flex flex-col xs:flex-row xs:items-center gap-2 w-full md:w-auto min-w-0">
          <label htmlFor="mentor-focus-problem" className="text-xs font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">
            Focus Problem:
          </label>
          <select
            id="mentor-focus-problem"
            value={activeProblem?.id || ''}
            onChange={(e) => {
              const found =
                availableProblems.find((p) => p.id === e.target.value) || availableProblems[0];
              setActiveProblem(found);
              if (found) {
                setUserCodeInput(
                  found.starterCode[found.language || contextLanguage] ||
                    found.starterCode[contextLanguage] ||
                    ''
                );
              }
              setDetectiveResult(null);
            }}
            className="px-3 py-2 rounded-xl neo-border-sm bg-[#FFF4E6] dark:bg-[#1a1a1a] text-xs font-bold text-[#171717] dark:text-white w-full min-w-0 md:w-72"
          >
            {availableProblems.length === 0 ? (
              <option value="">Loading problems from Supabase...</option>
            ) : (
              availableProblems.slice(0, 100).map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.contentType === 'programming' ? (p.language || 'PROG').toUpperCase() : 'DSA'}] {p.title} ({p.difficulty})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* 4 Progressive Help Level Selector */}
      <div className="p-4 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow space-y-2">
        <div id="help-level-heading" className="text-[11px] font-extrabold uppercase tracking-wider text-gray-700 dark:text-gray-300">
          Select Progressive Help Level
        </div>
        <div role="group" aria-labelledby="help-level-heading" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {HELP_LEVEL_META.map((item) => {
            const active = helpLevel === item.level;
            return (
              <button
                key={item.level}
                type="button"
                aria-pressed={active}
                onClick={() => setHelpLevel(item.level)}
                className={`p-3 rounded-xl neo-border-sm text-left transition-all ${
                  active
                    ? 'bg-[#F4A6C1] text-[#171717] neo-shadow-sm font-extrabold'
                    : 'bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white hover:bg-[#FFF0B3]/50'
                }`}
              >
                <div className="text-xs font-extrabold">{item.label}</div>
                <div className="text-[11px] opacity-85 mt-0.5">{item.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Layout: Left Context/Shortcuts | Right Chat Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-4 min-w-0 space-y-4">
          <div className="p-4 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow space-y-3">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-gray-600 dark:text-gray-400">Problem In Context</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-[#D8EEDC] text-[#171717]">
                {activeProblem?.topic || 'General'}
              </span>
            </div>

            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              {activeProblem?.title || 'Code & Algorithm Mentor'}
            </h2>

            <p className="text-xs text-gray-700 dark:text-gray-300 line-clamp-3 leading-relaxed">
              {activeProblem?.description || 'Paste your code below or choose a published problem from Supabase.'}
            </p>

            <div className="space-y-1">
              <label htmlFor="mentor-code-context" className="text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                Your Code Context ({contextLanguage})
              </label>
              <textarea
                id="mentor-code-context"
                value={userCodeInput}
                onChange={(e) => setUserCodeInput(e.target.value)}
                rows={5}
                placeholder="Paste your code here for Mistake Detective or Complexity review..."
                className="w-full p-2.5 rounded-xl bg-[#171717] text-gray-200 font-mono text-[11px] border border-[#383838]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRunMistakeDetective}
                disabled={isRunningDetective}
                className="flex-1 py-2 px-3 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-black neo-btn flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isRunningDetective ? 'Inspecting...' : 'Run Mistake Detective'}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('problem_detail')}
                className="py-2 px-3 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold flex items-center gap-1"
              >
                <span>Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {detectiveError && (
            <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 neo-border border-rose-600 text-rose-900 dark:text-rose-200 text-xs space-y-1">
              <div className="font-extrabold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Mistake Detective Unavailable</span>
              </div>
              <p>{detectiveError}</p>
            </div>
          )}

          {detectiveResult && (
            <div role="status" aria-live="polite" className="p-4 rounded-2xl bg-[#D8EEDC] text-[#171717] neo-border neo-shadow space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black uppercase tracking-wider">
                  Mistake Detective (Level {detectiveResult.helpLevel})
                </span>
                <span className="px-2 py-0.5 rounded bg-white neo-border-sm text-[10px] font-bold">
                  {detectiveResult.conceptInvolved}
                </span>
              </div>
              <p><strong>Error:</strong> {detectiveResult.errorExplanation}</p>
              <p><strong>Likely Cause:</strong> {detectiveResult.likelyReason}</p>
              <p><strong>Edge Case:</strong> {detectiveResult.edgeCaseMissed}</p>
              <p><strong>Hint:</strong> {detectiveResult.progressiveHint}</p>
              <p><strong>Revision Tip:</strong> {detectiveResult.recommendedRevision}</p>
            </div>
          )}

          {/* Quick Guidance Prompts */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Guided Prompts (Uses Level {helpLevel})
            </h2>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleQuickAction('hint')}
                className="w-full p-2.5 rounded-xl bg-[#FFF0B3] hover:bg-[#ffe58f] text-[#171717] neo-border-sm text-xs font-bold text-left flex items-center gap-2 transition-all"
              >
                <Lightbulb className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
                <span>Progressive Hint (Level {helpLevel})</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('explain')}
                className="w-full p-2.5 rounded-xl bg-[#D8EEDC] hover:bg-[#c6e6cb] text-[#171717] neo-border-sm text-xs font-bold text-left flex items-center gap-2 transition-all"
              >
                <Brain className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>Explain Problem &amp; Edge Cases</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('complexity')}
                className="w-full p-2.5 rounded-xl bg-[#F4A6C1] hover:bg-[#f293b2] text-[#171717] neo-border-sm text-xs font-bold text-left flex items-center gap-2 transition-all"
              >
                <Clock className="w-4 h-4 text-rose-900 shrink-0" aria-hidden="true" />
                <span>Analyze Time &amp; Space Complexity</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('line_by_line')}
                className="w-full p-2.5 rounded-xl bg-gray-100 dark:bg-[#1a1a1a] hover:bg-gray-200 text-[#171717] dark:text-white neo-border-sm text-xs font-bold text-left flex items-center gap-2 transition-all"
              >
                <Code2 className="w-4 h-4 text-gray-700 dark:text-gray-300 shrink-0" aria-hidden="true" />
                <span>Line-by-Line Code Breakdown</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('optimize')}
                className="w-full p-2.5 rounded-xl bg-[#FFF4E6] dark:bg-[#282828] text-[#171717] dark:text-white neo-border-sm text-xs font-bold text-left flex items-center gap-2 transition-all"
              >
                <Zap className="w-4 h-4 text-orange-700 dark:text-orange-400 shrink-0" aria-hidden="true" />
                <span>Suggest Algorithmic Optimizations</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('generate_practice')}
                className="w-full p-2.5 rounded-xl bg-white dark:bg-[#1e1e1e] text-[#171717] dark:text-white neo-border-sm text-xs font-bold text-left flex items-center gap-2 transition-all"
              >
                <Sparkles className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" aria-hidden="true" />
                <span>Generate Similar Practice Problem</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Chat Stream & Message Input */}
        <div className="lg:col-span-8 min-w-0 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col h-[500px] sm:h-[600px] lg:h-[680px] overflow-hidden">
          <div className="p-3 sm:p-4 bg-[#FFF4E6] dark:bg-[#1e1e1e] border-b-2 border-[#171717] dark:border-[#383838] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#9d2757] dark:text-[#F4A6C1]" aria-hidden="true" />
              <span className="text-[#171717] dark:text-white">Interactive Session</span>
            </div>
            <span className="text-gray-600 dark:text-gray-400 font-mono text-[11px]">
              Active Help Mode: Level {helpLevel}
            </span>
          </div>

          <div aria-live="polite" aria-label="AI Mentor conversation" className="flex-1 p-3 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 sm:gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'mentor' && (
                  <div
                    className={`w-8 h-8 rounded-lg neo-border-sm flex items-center justify-center font-bold text-[#171717] shrink-0 ${
                      msg.isError ? 'bg-rose-200' : 'bg-[#D8EEDC]'
                    }`}
                  >
                    {msg.isError ? (
                      <AlertTriangle className="w-4 h-4 text-rose-800" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[92%] sm:max-w-xl min-w-0 overflow-hidden p-3 sm:p-4 rounded-2xl neo-border-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#F4A6C1] text-[#171717] shadow-[2px_2px_0px_0px_#171717]'
                      : msg.isError
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-500'
                      : 'bg-[#FFF4E6]/60 dark:bg-[#282828] text-[#171717] dark:text-gray-100'
                  }`}
                >
                  <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm whitespace-pre-wrap break-words overflow-x-auto">
                    {msg.text}
                  </div>
                  <span className="block text-[10px] text-gray-600 dark:text-gray-400 mt-2 text-right font-mono">
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div role="status" aria-live="polite" className="flex gap-3 justify-start items-center">
                <div className="w-8 h-8 rounded-lg bg-[#D8EEDC] neo-border-sm flex items-center justify-center font-bold text-[#171717] shrink-0">
                  <Sparkles className="w-4 h-4 text-emerald-800 animate-spin" aria-hidden="true" />
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-[#FFF4E6] dark:bg-[#282828] text-xs font-bold text-gray-700 dark:text-gray-300">
                  AI Mentor is analyzing at Help Level {helpLevel}...
                </div>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 bg-[#FFF4E6]/30 dark:bg-[#1a1a1a] border-t-2 border-[#171717] dark:border-[#383838]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessageToApi(inputPrompt);
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="mentor-chat-input" className="sr-only">
                Ask AI Mentor at Help Level {helpLevel}
              </label>
              <input
                id="mentor-chat-input"
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder={`Ask at Help Level ${helpLevel} or paste code/errors...`}
                className="flex-1 min-w-0 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl neo-border-sm bg-white dark:bg-[#262626] text-xs font-medium text-[#171717] dark:text-white focus:ring-2 focus:ring-[#F4A6C1]"
              />

              <button
                type="submit"
                disabled={isLoading || !inputPrompt.trim()}
                className="px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-extrabold text-xs neo-btn flex items-center gap-1.5 shrink-0 shadow-[2px_2px_0px_0px_#171717] disabled:opacity-50"
              >
                <span>Ask</span>
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

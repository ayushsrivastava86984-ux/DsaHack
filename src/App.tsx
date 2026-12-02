import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScreenId, Language, TopicName, Problem, UserProfile } from './types';
import {
  fetchPublishedProblems,
  fetchProblemByIdOrSlug,
} from './services/problemsService';
import { syncLanguageTopicsFromSupabase } from './services/topicsService';

// Views
import { LandingPage } from './views/LandingPage';
import { AuthPage } from './views/AuthPage';
import { StudentDashboard } from './views/StudentDashboard';
import { DsaTopicSelectionPage } from './views/DsaTopicSelectionPage';
import { DsaQuestionListingPage } from './views/DsaQuestionListingPage';
import { LanguageSelectionPage } from './views/LanguageSelectionPage';
import { LanguagePracticePage } from './views/LanguagePracticePage';
import { CodingWorkspace } from './views/CodingWorkspace';
import { AiMentorPage } from './views/AiMentorPage';
import { DailyChallengePage } from './views/DailyChallengePage';
import { ContestsPage } from './views/ContestsPage';
import { LeaderboardPage } from './views/LeaderboardPage';
import { StudentProfilePage } from './views/StudentProfilePage';
import { AchievementsPage } from './views/AchievementsPage';
import { PersonalNotesPage } from './views/PersonalNotesPage';
import { SettingsPage } from './views/SettingsPage';
import { AdminTopicManagerModal } from './components/AdminTopicManagerModal';
import { AdminContentStudioModal } from './components/AdminContentStudioModal';
import { VisualCodeLabPage } from './views/VisualCodeLabPage';
import { MultiLanguagePlaygroundPage } from './views/MultiLanguagePlaygroundPage';
import { SkillMapPage } from './views/SkillMapPage';
import { SmartRevisionPage } from './views/SmartRevisionPage';
import { getAllUserSubmissions, ExtendedSubmission } from './services/submissionsService';
import { touchTopicPracticed } from './services/learningProgressService';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('landing');
  const [workspaceReturnScreen, setWorkspaceReturnScreen] = useState<ScreenId>('dsa_questions');

  // Topic Manager & Content Studio Modal State
  const [isTopicManagerOpen, setIsTopicManagerOpen] = useState(false);
  const [topicManagerMode, setTopicManagerMode] = useState<'programming' | 'dsa'>('programming');
  const [topicManagerLang, setTopicManagerLang] = useState<Language>('java');
  const [topicsRefreshKey, setTopicsRefreshKey] = useState(0);

  const [isContentStudioOpen, setIsContentStudioOpen] = useState(false);
  const [contentStudioTab, setContentStudioTab] = useState<
    'lessons' | 'assessments' | 'visual_lab' | 'playground'
  >('lessons');
  const [studioRefreshKey, setStudioRefreshKey] = useState(0);

  const handleOpenManageTopics = (mode: 'programming' | 'dsa', lang?: Language) => {
    setTopicManagerMode(mode);
    if (lang) setTopicManagerLang(lang);
    setIsTopicManagerOpen(true);
  };

  // Supabase problems repository: fetched from public.problems where is_published = true
  const [problems, setProblems] = useState<Problem[]>([]);
  const [isLoadingProblems, setIsLoadingProblems] = useState<boolean>(true);
  const [problemsError, setProblemsError] = useState<string | null>(null);

  const loadPublishedProblems = useCallback(async () => {
    setIsLoadingProblems(true);
    setProblemsError(null);
    try {
      const { problems: fetched, error } = await fetchPublishedProblems();
      if (error) {
        setProblemsError(error.message);
      } else {
        setProblems(fetched);
        if (fetched.length > 0) {
          setSelectedProblem((prev) => {
            if (!prev) return fetched[0];
            const found = fetched.find(
              (p) => p.id === prev.id || p.problemId === prev.problemId || p.slug === prev.slug
            );
            return found || fetched[0];
          });
        }
      }
    } catch (err) {
      setProblemsError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoadingProblems(false);
    }
  }, []);

  useEffect(() => {
    loadPublishedProblems();
    syncLanguageTopicsFromSupabase().then(() => {
      setTopicsRefreshKey((k) => k + 1);
    });
  }, [loadPublishedProblems]);

  // User profile state - restored from localStorage if available, starts null for first-time visitors
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('dsahack_user');
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [selectedLanguage, setSelectedLanguage] = useState<Language>('python');
  const [selectedTopic, setSelectedTopic] = useState<TopicName | 'All'>('All');
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [isDailySolved, setIsDailySolved] = useState<boolean>(false);
  const [recentSubmissions, setRecentSubmissions] = useState<ExtendedSubmission[]>(() =>
    getAllUserSubmissions(user?.id || 'guest')
  );

  useEffect(() => {
    setRecentSubmissions(getAllUserSubmissions(user?.id || 'guest'));
  }, [user?.id]);

  // Track pending destination and notice when an unauthenticated visitor attempts to access learning/coding
  const [pendingDestination, setPendingDestination] = useState<{
    screen: ScreenId;
    language?: Language;
    topic?: TopicName | 'All';
    problem?: Problem;
  } | null>(null);
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null);

  // AI Mentor specific context
  const [mentorContext, setMentorContext] = useState<{
    problem?: Problem;
    code?: string;
    lang?: Language;
  }>({
    lang: 'python',
  });

  // Protected screens that require account signup/login
  const PROTECTED_SCREENS: ScreenId[] = [
    'languages',
    'programming',
    'language_practice',
    'dsa_topics',
    'dsa_questions',
    'problem_detail',
    'ai_mentor',
    'daily_challenge',
    'dashboard',
    'profile',
    'notes',
    'settings',
    'contests',
    'leaderboard',
    'achievements',
    'skill_map',
    'smart_revision',
  ];

  // Centralized navigation handler with auth guarding
  const handleNavigate = (screen: ScreenId) => {
    if (!user && PROTECTED_SCREENS.includes(screen)) {
      let notice = 'Please create a free account or sign in to continue!';
      if (screen === 'languages' || screen === 'programming' || screen === 'language_practice') {
        notice = '⚡ Please sign up or log in to practise Programming topics from Basic to Advanced!';
      } else if (screen === 'dsa_questions') {
        notice = '⚡ Please sign up or log in to solve questions in Java, Python, C, C++, or JavaScript!';
      } else if (screen === 'problem_detail') {
        notice = '⚡ Please sign up or log in to solve problems in the interactive code workspace!';
      } else if (screen === 'daily_challenge') {
        notice = '⚡ Please sign up or log in to solve today\'s challenge and build your streak!';
      } else if (screen === 'ai_mentor') {
        notice = '⚡ Please sign up or log in to get non-spoiler hints from AI Mentor!';
      } else if (screen === 'dashboard') {
        notice = '⚡ Please sign up or log in to access your student dashboard!';
      } else if (screen === 'contests') {
        notice = '⚡ Please sign up or log in to register for contests and compete in the arena!';
      } else if (screen === 'leaderboard') {
        notice = '⚡ Please sign up or log in to view rankings and join the global leaderboard!';
      } else if (screen === 'achievements') {
        notice = '⚡ Please sign up or log in to view achievements, unlock badges, and earn XP!';
      } else if (screen === 'notes') {
        notice = '⚡ Please sign up or log in to access your personal notebook and revision notes!';
      } else if (screen === 'skill_map') {
        notice = '⚡ Please sign up or log in to view your Personal Skill Map and mastery analytics!';
      } else if (screen === 'smart_revision') {
        notice = '⚡ Please sign up or log in to access your Smart Revision Queue!';
      }

      const targetScreen: ScreenId = screen === 'programming' ? 'languages' : screen;

      setRedirectNotice(notice);
      setPendingDestination({ screen: targetScreen });
      setCurrentScreen('signup');
      return;
    }

    if (screen === 'landing') {
      setRedirectNotice(null);
    }
    if (screen === 'programming') {
      setCurrentScreen('languages');
      return;
    }
    setCurrentScreen(screen);
  };

  // Language preference selection -> opens that language's dedicated topic-wise Programming library
  const handleSelectLanguage = (lang: Language | string) => {
    const raw = lang.toLowerCase().trim();
    const normalizedLang = (raw === 'c++' ? 'cpp' : raw) as Language;
    setSelectedLanguage(normalizedLang);

    if (!user) {
      const langNames: Record<string, string> = {
        java: 'Java',
        python: 'Python',
        javascript: 'JavaScript',
        cpp: 'C++',
        c: 'C',
      };
      const name = langNames[normalizedLang] || lang;
      setRedirectNotice(`⚡ Please sign up or log in to practise ${name} topics and solve problems!`);
      setPendingDestination({
        screen: 'language_practice',
        language: normalizedLang,
      });
      setCurrentScreen('signup');
      return;
    }

    setCurrentScreen('language_practice');
  };

  // DSA Topic selection with auth guard
  const handleSelectTopic = (topic: TopicName | 'All' | string) => {
    setSelectedTopic(topic as TopicName | 'All');

    if (!user) {
      setRedirectNotice(`⚡ Please sign up or log in to solve ${topic} DSA questions!`);
      setPendingDestination({
        screen: 'dsa_questions',
        topic: topic as TopicName | 'All',
      });
      setCurrentScreen('signup');
      return;
    }

    setCurrentScreen('dsa_questions');
  };

  // Problem selection with auth guard - supports object, DB uuid (id), or problem_id
  const handleSelectProblem = (problemOrId: Problem | string) => {
    let problem: Problem | undefined;
    const lookupKey = typeof problemOrId === 'string' ? problemOrId : problemOrId.id || problemOrId.problemId;

    if (typeof problemOrId === 'string') {
      problem =
        problems.find(
          (p) => p.id === problemOrId || p.problemId === problemOrId || p.slug === problemOrId
        ) ||
        (selectedProblem &&
        (selectedProblem.id === problemOrId || selectedProblem.problemId === problemOrId)
          ? selectedProblem
          : undefined);
    } else {
      problem = problemOrId;
    }

    if (!problem) return;

    setSelectedProblem(problem);
    const isProgramming =
      problem.contentType === 'programming' ||
      currentScreen === 'languages' ||
      currentScreen === 'programming' ||
      currentScreen === 'language_practice';
    if (problem.contentType === 'programming' && problem.language) {
      setSelectedLanguage(problem.language);
    }
    setWorkspaceReturnScreen(isProgramming ? 'language_practice' : 'dsa_questions');

    // Fetch full question detail from Supabase in background to ensure up-to-date content
    if (lookupKey) {
      const selectedId = problem.id;
      fetchProblemByIdOrSlug(lookupKey).then(({ problem: fullProblem }) => {
        if (fullProblem) {
          setSelectedProblem((prev) =>
            !prev || prev.id === selectedId || prev.id === fullProblem.id ? fullProblem : prev
          );
        }
      }).catch((err) => {
        console.warn('Could not fetch updated question details:', err);
      });
    }

    if (!user) {
      setRedirectNotice(`⚡ Please sign up or log in to solve "${problem.title}" in the code workspace!`);
      setPendingDestination({
        screen: 'problem_detail',
        problem,
      });
      setCurrentScreen('signup');
      return;
    }

    setCurrentScreen('problem_detail');
  };

  // Login / Signup success handler with state restoration
  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    try {
      localStorage.setItem('dsahack_user', JSON.stringify(loggedInUser));
    } catch (e) {
      console.warn('Could not persist session', e);
    }

    // If visitor was redirected while trying to access a specific feature, route them there
    if (pendingDestination) {
      const dest = pendingDestination;
      setPendingDestination(null);
      setRedirectNotice(null);
      if (dest.language) setSelectedLanguage(dest.language);
      if (dest.topic) setSelectedTopic(dest.topic);
      if (dest.problem) setSelectedProblem(dest.problem);
      setCurrentScreen(dest.screen);
    } else {
      setRedirectNotice(null);
      setCurrentScreen('dashboard');
    }
  };

  // Logout handler
  const handleLogout = () => {
    setUser(null);
    try {
      localStorage.removeItem('dsahack_user');
    } catch (e) {
      console.warn('Could not clear session', e);
    }
    setPendingDestination(null);
    setRedirectNotice(null);
    setCurrentScreen('landing');
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleProblemSolved = (id: string) => {
    if (!solvedIds.includes(id)) {
      setSolvedIds((prev) => [...prev, id]);
      if (user) {
        const updated = {
          ...user,
          solvedCount: user.solvedCount + 1,
          xp: user.xp + 50,
          solvedProblemIds: [...user.solvedProblemIds, id],
        };
        setUser(updated);
        try {
          localStorage.setItem('dsahack_user', JSON.stringify(updated));
        } catch {
          // ignore
        }
      }
    }
  };

  const handleSolveDaily = () => {
    setIsDailySolved(true);
    const targetId = problems[0]?.id || selectedProblem?.id;
    if (targetId) {
      handleProblemSolved(targetId);
    }
    if (user) {
      const updated = {
        ...user,
        streak: user.streak + 1,
        xp: user.xp + 50,
      };
      setUser(updated);
      try {
        localStorage.setItem('dsahack_user', JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  };

  const handleOpenAiMentorWithContext = (problem: Problem, code: string, lang: Language) => {
    setMentorContext({ problem, code, lang });
  };

  return (
    <ThemeProvider>
      <div className="min-h-screen flex flex-col bg-[#FFF4E6] dark:bg-[#171717] text-[#171717] dark:text-[#FFFFFF] transition-colors">
        
        {/* Navigation Bar */}
        <Navbar
          currentScreen={currentScreen}
          onNavigate={handleNavigate}
          user={user}
          onLogout={handleLogout}
        />

        {/* Dynamic Main Body Content */}
        <main className="flex-1 w-full min-w-0 max-w-full overflow-x-hidden">
          {currentScreen === 'landing' && (
            <LandingPage
              onNavigate={handleNavigate}
              onSelectLanguage={handleSelectLanguage}
              onSelectTopic={handleSelectTopic}
            />
          )}

          {currentScreen === 'login' && (
            <AuthPage
              initialMode="login"
              onNavigate={handleNavigate}
              onLoginSuccess={handleLoginSuccess}
              redirectNotice={redirectNotice}
            />
          )}

          {currentScreen === 'signup' && (
            <AuthPage
              initialMode="signup"
              onNavigate={handleNavigate}
              onLoginSuccess={handleLoginSuccess}
              redirectNotice={redirectNotice}
            />
          )}

          {currentScreen === 'forgot_password' && (
            <AuthPage
              initialMode="forgot_password"
              onNavigate={handleNavigate}
              onLoginSuccess={handleLoginSuccess}
              redirectNotice={redirectNotice}
            />
          )}

          {currentScreen === 'dashboard' && (
            user ? (
              <StudentDashboard
                user={user}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
                problems={problems}
                recentSubmissions={recentSubmissions}
                onOpenContentStudio={() => {
                  setContentStudioTab('lessons');
                  setIsContentStudioOpen(true);
                }}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || 'Please sign up or log in to access your dashboard.'}
              />
            )
          )}

          {currentScreen === 'dsa_topics' && (
            <DsaTopicSelectionPage
              onNavigate={handleNavigate}
              onSelectTopic={handleSelectTopic}
              problems={problems}
              solvedIds={solvedIds}
              topicsRefreshKey={topicsRefreshKey}
              onOpenManageTopics={handleOpenManageTopics}
            />
          )}

          {(currentScreen === 'languages' || currentScreen === 'programming') && (
            <LanguageSelectionPage
              onNavigate={handleNavigate}
              onSelectLanguage={handleSelectLanguage}
              problems={problems}
              solvedIds={solvedIds}
              topicsRefreshKey={topicsRefreshKey}
              onOpenManageTopics={handleOpenManageTopics}
            />
          )}

          {currentScreen === 'language_practice' && (
            <LanguagePracticePage
              key={`lang-${studioRefreshKey}`}
              userId={user?.id || 'guest'}
              selectedLanguage={selectedLanguage}
              onSelectLanguage={setSelectedLanguage}
              onNavigate={handleNavigate}
              onSelectProblem={handleSelectProblem}
              bookmarkedIds={bookmarkedIds}
              solvedIds={solvedIds}
              onToggleBookmark={handleToggleBookmark}
              problems={problems}
              isLoading={isLoadingProblems}
              error={problemsError}
              onRetry={loadPublishedProblems}
              topicsRefreshKey={topicsRefreshKey}
              onOpenManageTopics={handleOpenManageTopics}
            />
          )}

          {currentScreen === 'dsa_questions' && (
            <DsaQuestionListingPage
              key={`dsa-${studioRefreshKey}`}
              userId={user?.id || 'guest'}
              selectedTopic={selectedTopic}
              onSelectTopic={handleSelectTopic}
              onNavigate={handleNavigate}
              onSelectProblem={handleSelectProblem}
              bookmarkedIds={bookmarkedIds}
              solvedIds={solvedIds}
              onToggleBookmark={handleToggleBookmark}
              problems={problems}
              isLoading={isLoadingProblems}
              error={problemsError}
              onRetry={loadPublishedProblems}
              topicsRefreshKey={topicsRefreshKey}
            />
          )}

          {currentScreen === 'problem_detail' && (
            selectedProblem ? (
              <CodingWorkspace
                key={selectedProblem.id}
                problem={selectedProblem}
                workspaceMode={selectedProblem.contentType === 'programming' ? 'programming' : 'dsa'}
                userId={user?.id || 'guest'}
                initialLanguage={
                  selectedProblem.contentType === 'programming' && selectedProblem.language
                    ? selectedProblem.language
                    : selectedLanguage
                }
                onLanguageChange={setSelectedLanguage}
                onNavigate={handleNavigate}
                backScreen={workspaceReturnScreen}
                isBookmarked={bookmarkedIds.includes(selectedProblem.id)}
                isSolved={solvedIds.includes(selectedProblem.id)}
                onToggleBookmark={handleToggleBookmark}
                onProblemSolved={handleProblemSolved}
                onSubmissionRecorded={(sub) => {
                  setRecentSubmissions((prev) => [sub, ...prev]);
                  const section = selectedProblem.contentType === 'programming' ? 'programming' : 'dsa';
                  touchTopicPracticed(
                    user?.id || 'guest',
                    section,
                    selectedProblem.topic,
                    section === 'programming' ? (selectedProblem.language || selectedLanguage) : undefined
                  );
                }}
                onOpenAiMentorWithContext={handleOpenAiMentorWithContext}
              />
            ) : (
              <div className="max-w-3xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow text-center space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717] dark:text-white">
                  {isLoadingProblems ? 'Loading question from Supabase...' : 'Select a question to start coding'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  All published Programming and DSA problems are loaded dynamically from your Supabase database.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigate('languages')}
                    className="px-4 py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
                  >
                    Browse Programming
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('dsa_topics')}
                    className="px-4 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
                  >
                    Browse DSA Topics
                  </button>
                </div>
              </div>
            )
          )}

          {currentScreen === 'ai_mentor' && (
            <AiMentorPage
              onNavigate={handleNavigate}
              problems={problems}
              contextProblem={mentorContext.problem || selectedProblem || undefined}
              contextCode={mentorContext.code || ''}
              contextLanguage={mentorContext.lang || selectedLanguage}
            />
          )}

          {currentScreen === 'visual_lab' && (
            <VisualCodeLabPage
              key={`vis-${studioRefreshKey}`}
              onNavigate={handleNavigate}
              isAdmin={user?.role === 'admin'}
              onOpenContentStudio={() => {
                setContentStudioTab('visual_lab');
                setIsContentStudioOpen(true);
              }}
            />
          )}

          {currentScreen === 'playground' && (
            <MultiLanguagePlaygroundPage
              key={`pg-${studioRefreshKey}`}
              onNavigate={handleNavigate}
              isAdmin={user?.role === 'admin'}
              onOpenContentStudio={() => {
                setContentStudioTab('playground');
                setIsContentStudioOpen(true);
              }}
            />
          )}

          {currentScreen === 'skill_map' && (
            user ? (
              <SkillMapPage
                userId={user.id}
                problems={problems}
                solvedIds={solvedIds}
                onNavigate={handleNavigate}
                onSelectLanguage={handleSelectLanguage}
                onSelectTopic={handleSelectTopic}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to view your Personal Skill Map!'}
              />
            )
          )}

          {currentScreen === 'smart_revision' && (
            user ? (
              <SmartRevisionPage
                userId={user.id}
                problems={problems}
                solvedIds={solvedIds}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
                onSelectLanguage={handleSelectLanguage}
                onSelectTopic={handleSelectTopic}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to access your Smart Revision Queue!'}
              />
            )
          )}

          {currentScreen === 'daily_challenge' && (
            <DailyChallengePage
              user={user || {
                id: 'guest',
                name: 'Guest Coder',
                username: 'guest',
                email: 'guest@dsahack.dev',
                role: 'student',
                avatar: '',
                bio: 'Ready to learn algorithms',
                joinedDate: 'Today',
                streak: 1,
                maxStreak: 1,
                xp: 0,
                level: 1,
                rating: 1200,
                solvedCount: 0,
                solvedByDifficulty: { easy: 0, medium: 0, hard: 0 },
                totalSubmissions: 0,
                accuracy: 100,
                solvedProblemIds: [],
                bookmarkedProblemIds: [],
                wrongAnswerIds: [],
              }}
              problems={problems}
              onNavigate={handleNavigate}
              onSelectProblem={handleSelectProblem}
              isDailySolved={isDailySolved}
              onSolveDaily={handleSolveDaily}
            />
          )}

          {currentScreen === 'contests' && (
            user ? (
              <ContestsPage onNavigate={handleNavigate} />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to enter the contest arena.'}
              />
            )
          )}

          {currentScreen === 'leaderboard' && (
            user ? (
              <LeaderboardPage onNavigate={handleNavigate} />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to view the competitive leaderboard.'}
              />
            )
          )}

          {currentScreen === 'profile' && (
            user ? (
              <StudentProfilePage
                user={user}
                problems={problems}
                bookmarkedIds={bookmarkedIds}
                onUpdateUser={(updated) => {
                  const newUser = { ...user, ...updated };
                  setUser(newUser);
                  try {
                    localStorage.setItem('dsahack_user', JSON.stringify(newUser));
                  } catch {
                    // ignore
                  }
                }}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || 'Please sign up or log in to view your profile.'}
              />
            )
          )}

          {currentScreen === 'achievements' && (
            user ? (
              <AchievementsPage
                user={user}
                onNavigate={handleNavigate}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to view achievements, unlock badges, and earn XP!'}
              />
            )
          )}

          {currentScreen === 'notes' && (
            user ? (
              <PersonalNotesPage
                problems={problems}
                bookmarkedIds={bookmarkedIds}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to access your personal notebook and notes.'}
              />
            )
          )}

          {currentScreen === 'settings' && (
            user ? (
              <SettingsPage
                user={user}
                onUpdateUser={(updated) => {
                  const newUser = { ...user, ...updated };
                  setUser(newUser);
                  try {
                    localStorage.setItem('dsahack_user', JSON.stringify(newUser));
                  } catch {
                    // ignore
                  }
                }}
                onNavigate={handleNavigate}
                onLogout={handleLogout}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || 'Please sign up or log in to manage settings.'}
              />
            )
          )}
        </main>

        {/* Global Footer (omitted on full-height coding workspace to maximize editor viewport) */}
        {currentScreen !== 'problem_detail' && (
          <Footer onNavigate={handleNavigate} />
        )}

        {/* Admin Topic & Syllabus Manager Modal */}
        <AdminTopicManagerModal
          isOpen={isTopicManagerOpen}
          onClose={() => setIsTopicManagerOpen(false)}
          initialMode={topicManagerMode}
          initialLanguage={topicManagerLang}
          onTopicsChanged={() => setTopicsRefreshKey((k) => k + 1)}
        />

        {/* Admin Content Studio Modal (Lessons, Quizzes, Threshold, Visual Lab, Playground) */}
        <AdminContentStudioModal
          isOpen={isContentStudioOpen}
          onClose={() => setIsContentStudioOpen(false)}
          initialTab={contentStudioTab}
          onContentChanged={() => setStudioRefreshKey((k) => k + 1)}
        />

      </div>
    </ThemeProvider>
  );
}


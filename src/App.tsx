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
import { supabase } from './lib/supabase';
import {
  buildDemoUserProfile,
  buildUserProfileFromSupabase,
  clearDemoSession,
  DemoSessionPayload,
  ensureStudentProfile,
  getTodayIsoDate,
  getUserBookmarkedIds,
  getUserDailyDates,
  readDemoSession,
  recordUserDailyDate,
  saveUserBookmarkedIds,
  saveUserSolvedIds,
  StudentProfileRecord,
  updateDemoSessionProfile,
} from './utils/userData';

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

const ACTIVE_SCREEN_KEY = 'dsahack_active_screen';
const RESTORABLE_AUTH_SCREENS: ScreenId[] = [
  'landing',
  'dashboard',
  'languages',
  'dsa_topics',
  'dsa_questions',
  'daily_challenge',
  'contests',
  'leaderboard',
  'profile',
  'achievements',
  'notes',
  'settings',
  'skill_map',
  'smart_revision',
  'ai_mentor',
  'visual_lab',
  'playground',
];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('landing');
  const [workspaceReturnScreen, setWorkspaceReturnScreen] = useState<ScreenId>('dsa_questions');
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState(false);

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

  // Supabase problems repository: fetched from public.problems where is_published = true
  const [problems, setProblems] = useState<Problem[]>([]);
  const [isLoadingProblems, setIsLoadingProblems] = useState<boolean>(true);
  const [problemsError, setProblemsError] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<'none' | 'real' | 'demo'>('none');
  const [realUser, setRealUser] = useState<UserProfile | null>(null);
  const [demoUser, setDemoUser] = useState<UserProfile | null>(null);
  const user: UserProfile | null =
    authMode === 'demo' ? demoUser : authMode === 'real' ? realUser : null;

  const [selectedLanguage, setSelectedLanguage] = useState<Language>('python');
  const [selectedTopic, setSelectedTopic] = useState<TopicName | 'All'>('All');
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [dailySolvedDates, setDailySolvedDates] = useState<string[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<ExtendedSubmission[]>([]);

  // Clear legacy unauthenticated mock user storage if present
  useEffect(() => {
    try {
      const legacy = localStorage.getItem('dsahack_user');
      if (legacy) {
        localStorage.removeItem('dsahack_user');
      }
    } catch {
      // ignore
    }
  }, []);

  const authModeRef = React.useRef<'none' | 'real' | 'demo'>('none');
  const activeAuthUserIdRef = React.useRef<string | null>(null);
  const profileCacheRef = React.useRef<{ userId: string; record: StudentProfileRecord | null } | null>(null);

  const applyActiveUserCollections = useCallback((profile: UserProfile | null) => {
    if (!profile) {
      setBookmarkedIds([]);
      setSolvedIds([]);
      setDailySolvedDates([]);
      setRecentSubmissions([]);
      return;
    }
    setBookmarkedIds(getUserBookmarkedIds(profile.id));
    setSolvedIds(profile.solvedProblemIds);
    setDailySolvedDates(getUserDailyDates(profile.id));
    setRecentSubmissions(getAllUserSubmissions(profile.id));
  }, []);

  const syncDemoState = useCallback(
    (demoSession: DemoSessionPayload | null, problemList: Problem[], activate: boolean) => {
      if (!demoSession) {
        setDemoUser(null);
        if (authModeRef.current === 'demo') {
          authModeRef.current = 'none';
          setAuthMode('none');
          applyActiveUserCollections(null);
        }
        return;
      }

      const subs = getAllUserSubmissions(demoSession.id);
      const profile = buildDemoUserProfile(demoSession, problemList, subs);
      setDemoUser(profile);

      if (activate || authModeRef.current === 'demo') {
        authModeRef.current = 'demo';
        setAuthMode('demo');
        applyActiveUserCollections(profile);
      }
    },
    [applyActiveUserCollections]
  );

  const syncRealUserState = useCallback(
    (
      authUser: Parameters<typeof buildUserProfileFromSupabase>[0] | null,
      problemList: Problem[],
      forceActivateReal: boolean = false
    ) => {
      if (!authUser) {
        activeAuthUserIdRef.current = null;
        profileCacheRef.current = null;
        setRealUser(null);
        if (authModeRef.current === 'real') {
          authModeRef.current = 'none';
          setAuthMode('none');
          applyActiveUserCollections(null);
        }
        return;
      }

      activeAuthUserIdRef.current = authUser.id;
      const subs = getAllUserSubmissions(authUser.id);
      const cachedRecord =
        profileCacheRef.current?.userId === authUser.id ? profileCacheRef.current.record : null;
      const profile = buildUserProfileFromSupabase(authUser, problemList, subs, cachedRecord);
      setRealUser(profile);

      // Preserve active Demo Mode if user entered Demo Mode while a real session sits untouched
      const shouldActivate = forceActivateReal || authModeRef.current !== 'demo';
      if (shouldActivate) {
        authModeRef.current = 'real';
        setAuthMode('real');
        applyActiveUserCollections(profile);
      }

      if (profileCacheRef.current?.userId !== authUser.id) {
        ensureStudentProfile(authUser).then((record) => {
          if (activeAuthUserIdRef.current !== authUser.id) return;
          profileCacheRef.current = { userId: authUser.id, record };
          if (record) {
            const hydratedProfile = buildUserProfileFromSupabase(authUser, problemList, subs, record);
            setRealUser(hydratedProfile);
            if (authModeRef.current === 'real') {
              setSolvedIds(hydratedProfile.solvedProblemIds);
            }
          }
        });
      }
    },
    [applyActiveUserCollections]
  );

  // Hydrate separate Demo session (sessionStorage) & Real Supabase session on load + auth events
  useEffect(() => {
    let active = true;

    const { session: existingDemo, expired: demoExpired } = readDemoSession();
    if (existingDemo) {
      syncDemoState(existingDemo, problems, true);
      try {
        const saved = sessionStorage.getItem(ACTIVE_SCREEN_KEY) as ScreenId | null;
        if (saved && RESTORABLE_AUTH_SCREENS.includes(saved)) {
          setCurrentScreen((curr) =>
            curr === 'landing' || curr === 'login' || curr === 'signup' ? saved : curr
          );
        } else {
          setCurrentScreen((curr) => (curr === 'login' || curr === 'signup' ? 'dashboard' : curr));
        }
      } catch {
        // ignore
      }
    } else if (demoExpired) {
      setRedirectNotice(
        'Your temporary demo session has expired. Click "Continue as Demo User" or sign in.'
      );
      setCurrentScreen('login');
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      const hasDemo = Boolean(readDemoSession().session);
      syncRealUserState(sessionUser, problems, false);

      if (sessionUser && !hasDemo && !demoExpired) {
        try {
          const saved = sessionStorage.getItem(ACTIVE_SCREEN_KEY) as ScreenId | null;
          if (saved && RESTORABLE_AUTH_SCREENS.includes(saved)) {
            setCurrentScreen((curr) =>
              curr === 'landing' || curr === 'login' || curr === 'signup' ? saved : curr
            );
          } else {
            setCurrentScreen((curr) => (curr === 'login' || curr === 'signup' ? 'dashboard' : curr));
          }
        } catch {
          // ignore storage access issues
        }
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        clearDemoSession();
        setDemoUser(null);
        authModeRef.current = session?.user ? 'real' : 'none';
        setAuthMode(session?.user ? 'real' : 'none');
        setIsPasswordRecoveryMode(true);
        setCurrentScreen('forgot_password');
      }
      if (event === 'SIGNED_OUT' && authModeRef.current === 'demo') {
        // Do not tear down an active demo session if external Supabase state changes
        setRealUser(null);
        return;
      }
      syncRealUserState(session?.user ?? null, problems, false);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [problems, syncDemoState, syncRealUserState]);

  // Persist current safe top-level screen while signed in so browser refresh restores position
  useEffect(() => {
    if (!user) return;
    if (!RESTORABLE_AUTH_SCREENS.includes(currentScreen)) return;
    try {
      sessionStorage.setItem(ACTIVE_SCREEN_KEY, currentScreen);
    } catch {
      // ignore
    }
  }, [user, currentScreen]);

  const handleOpenManageTopics = (mode: 'programming' | 'dsa', lang?: Language) => {
    if (user?.role !== 'admin') return;
    setTopicManagerMode(mode);
    if (lang) setTopicManagerLang(lang);
    setIsTopicManagerOpen(true);
  };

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
    verdict?: string;
    errorOutput?: string;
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

  const verifyActiveDemoFresh = (): boolean => {
    if (authModeRef.current !== 'demo') return true;
    const { session, expired } = readDemoSession();
    if (session && !expired) return true;
    setDemoUser(null);
    authModeRef.current = 'none';
    setAuthMode('none');
    applyActiveUserCollections(null);
    setRedirectNotice(
      'Your temporary demo session has expired. Click "Continue as Demo User" or sign in.'
    );
    setCurrentScreen('login');
    return false;
  };

  // Centralized navigation handler with auth guarding (permits both verified real & active demo users)
  const handleNavigate = (screen: ScreenId) => {
    if (screen !== 'forgot_password') {
      setIsPasswordRecoveryMode(false);
    }

    if (authModeRef.current === 'demo' && PROTECTED_SCREENS.includes(screen)) {
      if (!verifyActiveDemoFresh()) return;
    }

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
        notice = '⚡ Please sign up or log in to view rankings and join the leaderboard!';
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
    if (authModeRef.current === 'demo' && !verifyActiveDemoFresh()) return;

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
    if (authModeRef.current === 'demo' && !verifyActiveDemoFresh()) return;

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
    if (authModeRef.current === 'demo' && !verifyActiveDemoFresh()) return;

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
      fetchProblemByIdOrSlug(lookupKey)
        .then(({ problem: fullProblem }) => {
          if (fullProblem) {
            setSelectedProblem((prev) =>
              !prev || prev.id === selectedId || prev.id === fullProblem.id ? fullProblem : prev
            );
          }
        })
        .catch((err) => {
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

  // Login / Signup success handler with strict Real vs Demo state separation
  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    setIsPasswordRecoveryMode(false);

    if (loggedInUser.isDemo) {
      // Demo Mode never creates, modifies, or overwrites any real Supabase session
      authModeRef.current = 'demo';
      setAuthMode('demo');
      setDemoUser(loggedInUser);
      applyActiveUserCollections(loggedInUser);
    } else {
      // Real verified Supabase session takes priority over any temporary demo session
      clearDemoSession();
      setDemoUser(null);
      authModeRef.current = 'real';
      setAuthMode('real');
      setRealUser(loggedInUser);
      applyActiveUserCollections(loggedInUser);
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

  // Separated Logout: Demo Logout clears ONLY demo session and returns to login without touching Supabase
  const handleLogout = async () => {
    const exitingDemo = authModeRef.current === 'demo' || Boolean(user?.isDemo);

    if (exitingDemo) {
      clearDemoSession();
      setDemoUser(null);
      authModeRef.current = 'none';
      setAuthMode('none');
      applyActiveUserCollections(null);
      setPendingDestination(null);
      setRedirectNotice('You have exited Demo Mode.');
      setIsPasswordRecoveryMode(false);
      try {
        sessionStorage.removeItem(ACTIVE_SCREEN_KEY);
      } catch {
        // ignore
      }
      setCurrentScreen('login');
      return;
    }

    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase signOut warning:', e);
    }
    setRealUser(null);
    authModeRef.current = 'none';
    setAuthMode('none');
    activeAuthUserIdRef.current = null;
    profileCacheRef.current = null;
    applyActiveUserCollections(null);
    setPendingDestination(null);
    setRedirectNotice(null);
    setIsPasswordRecoveryMode(false);
    try {
      sessionStorage.removeItem(ACTIVE_SCREEN_KEY);
    } catch {
      // ignore
    }
    setCurrentScreen('landing');
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      if (user) {
        saveUserBookmarkedIds(user.id, next);
      }
      return next;
    });
  };

  const handleProblemSolved = (id: string) => {
    if (!user) return;
    const nextSolved = solvedIds.includes(id) ? solvedIds : [...solvedIds, id];
    setSolvedIds(nextSolved);
    saveUserSolvedIds(user.id, nextSolved);

    const dailyProblem =
      problems.find((p) => p.contentType !== 'programming' && p.isPublished !== false) || problems[0];
    if (dailyProblem && dailyProblem.id === id) {
      const nextDates = recordUserDailyDate(user.id, getTodayIsoDate());
      setDailySolvedDates(nextDates);
    }

    if (user.isDemo) {
      const { session } = readDemoSession();
      if (session) {
        syncDemoState(session, problems, true);
      }
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        syncRealUserState(data.user, problems);
      }
    });
  };

  const handleUpdateUser = async (updated: Partial<UserProfile>) => {
    if (!user) return;
    const safeUpdate: Partial<UserProfile> = { ...updated };
    delete safeUpdate.role; // Never allow client profile forms to escalate role
    delete safeUpdate.isDemo; // Never allow switching demo/real flag via form

    if (user.isDemo) {
      // Demo mode never writes to Supabase Auth or public.profiles; email stays fixed to demo session
      delete safeUpdate.email;
      const updatedDemo = updateDemoSessionProfile({
        name: safeUpdate.name,
        username: safeUpdate.username,
        bio: safeUpdate.bio,
        college: safeUpdate.college,
      });
      if (updatedDemo) {
        syncDemoState(updatedDemo, problems, true);
      } else {
        setDemoUser((prev) => (prev ? { ...prev, ...safeUpdate } : prev));
      }
      return;
    }

    setRealUser((prev) => (prev ? { ...prev, ...safeUpdate } : prev));

    try {
      const metadataPayload: Record<string, string> = {};
      if (typeof safeUpdate.name === 'string') metadataPayload.full_name = safeUpdate.name;
      if (typeof safeUpdate.username === 'string') metadataPayload.username = safeUpdate.username;
      if (typeof safeUpdate.bio === 'string') metadataPayload.bio = safeUpdate.bio;
      if (typeof safeUpdate.college === 'string') metadataPayload.college = safeUpdate.college;

      await supabase.auth.updateUser({
        data: metadataPayload,
        ...(typeof safeUpdate.email === 'string' && safeUpdate.email.trim() && safeUpdate.email !== user.email
          ? { email: safeUpdate.email.trim() }
          : {}),
      });

      if (typeof safeUpdate.name === 'string' && safeUpdate.name.trim()) {
        await supabase
          .from('profiles')
          .update({ full_name: safeUpdate.name.trim() })
          .eq('id', user.id);
      }
    } catch (err) {
      console.warn('Could not sync profile updates to Supabase:', err);
    }
  };

  const handleOpenAiMentorWithContext = (
    problem: Problem,
    code: string,
    lang: Language,
    verdict?: string,
    errorOutput?: string
  ) => {
    setMentorContext({ problem, code, lang, verdict, errorOutput });
  };

  const isDailySolvedToday = dailySolvedDates.includes(getTodayIsoDate());

  return (
    <ThemeProvider>
      <div className="min-h-screen flex flex-col bg-[#FFF4E6] dark:bg-[#171717] text-[#171717] dark:text-[#FFFFFF] transition-colors">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#FFF0B3] focus:text-[#171717] focus:font-extrabold focus:neo-border-sm"
        >
          Skip to main content
        </a>

        {/* Navigation Bar */}
        <Navbar
          currentScreen={currentScreen}
          onNavigate={handleNavigate}
          user={user}
          onLogout={handleLogout}
        />

        {/* Dynamic Main Body Content */}
        <main id="main-content" tabIndex={-1} className="flex-1 w-full min-w-0 max-w-full overflow-x-hidden focus:outline-none">
          {currentScreen === 'landing' && (
            <LandingPage
              onNavigate={handleNavigate}
              onSelectLanguage={handleSelectLanguage}
              onSelectTopic={handleSelectTopic}
              problems={problems}
            />
          )}

          {currentScreen === 'login' && (
            <AuthPage
              initialMode="login"
              onNavigate={handleNavigate}
              onLoginSuccess={handleLoginSuccess}
              redirectNotice={redirectNotice}
              problems={problems}
            />
          )}

          {currentScreen === 'signup' && (
            <AuthPage
              initialMode="signup"
              onNavigate={handleNavigate}
              onLoginSuccess={handleLoginSuccess}
              redirectNotice={redirectNotice}
              problems={problems}
            />
          )}

          {currentScreen === 'forgot_password' && (
            <AuthPage
              initialMode={isPasswordRecoveryMode ? 'reset_password' : 'forgot_password'}
              onNavigate={handleNavigate}
              onLoginSuccess={handleLoginSuccess}
              redirectNotice={redirectNotice}
              problems={problems}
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
                onOpenContentStudio={
                  user.role === 'admin'
                    ? () => {
                        setContentStudioTab('lessons');
                        setIsContentStudioOpen(true);
                      }
                    : undefined
                }
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || 'Please sign up or log in to access your dashboard.'}
                problems={problems}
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
              onOpenManageTopics={user?.role === 'admin' ? handleOpenManageTopics : undefined}
            />
          )}

          {(currentScreen === 'languages' || currentScreen === 'programming') && (
            <LanguageSelectionPage
              onNavigate={handleNavigate}
              onSelectLanguage={handleSelectLanguage}
              problems={problems}
              solvedIds={solvedIds}
              topicsRefreshKey={topicsRefreshKey}
              onOpenManageTopics={user?.role === 'admin' ? handleOpenManageTopics : undefined}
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
              onOpenManageTopics={user?.role === 'admin' ? handleOpenManageTopics : undefined}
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
                <h1 className="text-xl font-extrabold text-[#171717] dark:text-white">
                  {isLoadingProblems ? 'Loading question from Supabase...' : 'Select a question to start coding'}
                </h1>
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
              contextVerdict={mentorContext.verdict || ''}
              contextErrorOutput={mentorContext.errorOutput || ''}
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
                problems={problems}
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
                problems={problems}
              />
            )
          )}

          {currentScreen === 'daily_challenge' && (
            user ? (
              <DailyChallengePage
                user={user}
                problems={problems}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
                isDailySolved={isDailySolvedToday}
                solvedDates={dailySolvedDates}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to solve today\'s challenge and build your streak!'}
                problems={problems}
              />
            )
          )}

          {currentScreen === 'contests' && (
            user ? (
              <ContestsPage userId={user.id} onNavigate={handleNavigate} />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to enter the contest arena.'}
                problems={problems}
              />
            )
          )}

          {currentScreen === 'leaderboard' && (
            user ? (
              <LeaderboardPage user={user} onNavigate={handleNavigate} />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to view rankings.'}
                problems={problems}
              />
            )
          )}

          {currentScreen === 'profile' && (
            user ? (
              <StudentProfilePage
                user={user}
                problems={problems}
                bookmarkedIds={bookmarkedIds}
                recentSubmissions={recentSubmissions}
                onUpdateUser={handleUpdateUser}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || 'Please sign up or log in to view your profile.'}
                problems={problems}
              />
            )
          )}

          {currentScreen === 'achievements' && (
            user ? (
              <AchievementsPage
                user={user}
                submissions={recentSubmissions}
                problems={problems}
                onNavigate={handleNavigate}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to view achievements, unlock badges, and earn XP!'}
                problems={problems}
              />
            )
          )}

          {currentScreen === 'notes' && (
            user ? (
              <PersonalNotesPage
                userId={user.id}
                problems={problems}
                bookmarkedIds={bookmarkedIds}
                wrongAnswerIds={user.wrongAnswerIds}
                onNavigate={handleNavigate}
                onSelectProblem={handleSelectProblem}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || '⚡ Please sign up or log in to access your personal notebook and notes.'}
                problems={problems}
              />
            )
          )}

          {currentScreen === 'settings' && (
            user ? (
              <SettingsPage
                user={user}
                onUpdateUser={handleUpdateUser}
                onNavigate={handleNavigate}
                onLogout={handleLogout}
              />
            ) : (
              <AuthPage
                initialMode="signup"
                onNavigate={handleNavigate}
                onLoginSuccess={handleLoginSuccess}
                redirectNotice={redirectNotice || 'Please sign up or log in to manage settings.'}
                problems={problems}
              />
            )
          )}
        </main>

        {/* Global Footer (omitted on full-height coding workspace to maximize editor viewport) */}
        {currentScreen !== 'problem_detail' && (
          <Footer onNavigate={handleNavigate} />
        )}

        {/* Admin Topic & Syllabus Manager Modal (strictly restricted to verified admins) */}
        {user?.role === 'admin' && (
          <AdminTopicManagerModal
            isOpen={isTopicManagerOpen}
            onClose={() => setIsTopicManagerOpen(false)}
            initialMode={topicManagerMode}
            initialLanguage={topicManagerLang}
            onTopicsChanged={() => setTopicsRefreshKey((k) => k + 1)}
          />
        )}

        {/* Admin Content Studio Modal (strictly restricted to verified admins) */}
        {user?.role === 'admin' && (
          <AdminContentStudioModal
            isOpen={isContentStudioOpen}
            onClose={() => setIsContentStudioOpen(false)}
            initialTab={contentStudioTab}
            onContentChanged={() => setStudioRefreshKey((k) => k + 1)}
          />
        )}

      </div>
    </ThemeProvider>
  );
}


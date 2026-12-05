import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { PersonalNote, Problem, UserProfile } from '../types';
import { ExtendedSubmission } from '../services/submissionsService';
import { supabase } from '../lib/supabase';

const SOLVED_KEY_PREFIX = 'dsahack_solved_ids_v1:';
const BOOKMARK_KEY_PREFIX = 'dsahack_bookmarked_ids_v1:';
const DAILY_DATES_KEY_PREFIX = 'dsahack_daily_dates_v1:';
const NOTES_KEY_PREFIX = 'dsahack_notes_v1:';
const CONTEST_REG_KEY_PREFIX = 'dsahack_contest_reg_v1:';
const PREFS_KEY_PREFIX = 'dsahack_user_prefs_v1:';
const EDITOR_FONT_KEY = 'dsahack_editor_font_size_v1';

export function getTodayIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function readStoredIds(prefix: string, userId: string): string[] {
  if (!userId || userId === 'guest') return [];
  try {
    const raw = localStorage.getItem(`${prefix}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeStoredIds(prefix: string, userId: string, ids: string[]): void {
  if (!userId || userId === 'guest') return;
  try {
    localStorage.setItem(`${prefix}${userId}`, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore quota errors
  }
}

export const getUserSolvedIds = (userId: string): string[] => readStoredIds(SOLVED_KEY_PREFIX, userId);
export const saveUserSolvedIds = (userId: string, ids: string[]): void =>
  writeStoredIds(SOLVED_KEY_PREFIX, userId, ids);

export const getUserBookmarkedIds = (userId: string): string[] =>
  readStoredIds(BOOKMARK_KEY_PREFIX, userId);
export const saveUserBookmarkedIds = (userId: string, ids: string[]): void =>
  writeStoredIds(BOOKMARK_KEY_PREFIX, userId, ids);

export const getUserDailyDates = (userId: string): string[] =>
  readStoredIds(DAILY_DATES_KEY_PREFIX, userId);
export const recordUserDailyDate = (userId: string, isoDate = getTodayIsoDate()): string[] => {
  const existing = getUserDailyDates(userId);
  const next = Array.from(new Set([...existing, isoDate])).sort();
  writeStoredIds(DAILY_DATES_KEY_PREFIX, userId, next);
  return next;
};

export const getUserContestRegistrations = (userId: string): string[] =>
  readStoredIds(CONTEST_REG_KEY_PREFIX, userId);
export const saveUserContestRegistrations = (userId: string, ids: string[]): void =>
  writeStoredIds(CONTEST_REG_KEY_PREFIX, userId, ids);

export function getUserNotes(userId: string): PersonalNote[] {
  if (!userId || userId === 'guest') return [];
  try {
    const raw = localStorage.getItem(`${NOTES_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PersonalNote[]) : [];
  } catch {
    return [];
  }
}

export function saveUserNotes(userId: string, notes: PersonalNote[]): void {
  if (!userId || userId === 'guest') return;
  try {
    localStorage.setItem(`${NOTES_KEY_PREFIX}${userId}`, JSON.stringify(notes));
  } catch {
    // ignore quota errors
  }
}

export function getSavedEditorFontSize(): number {
  try {
    const raw = localStorage.getItem(EDITOR_FONT_KEY);
    const num = Number(raw);
    if (num >= 11 && num <= 22) return num;
  } catch {
    // ignore
  }
  return 13;
}

export function saveEditorFontSize(size: number): void {
  try {
    if (Number.isFinite(size) && size >= 11 && size <= 22) {
      localStorage.setItem(EDITOR_FONT_KEY, String(size));
    }
  } catch {
    // ignore
  }
}

export interface UserNotificationPrefs {
  dailyReminders: boolean;
  contestAlerts: boolean;
}

export function getUserPrefs(userId: string): UserNotificationPrefs {
  const fallback: UserNotificationPrefs = { dailyReminders: true, contestAlerts: true };
  if (!userId || userId === 'guest') return fallback;
  try {
    const raw = localStorage.getItem(`${PREFS_KEY_PREFIX}${userId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserNotificationPrefs>;
    return {
      dailyReminders: typeof parsed.dailyReminders === 'boolean' ? parsed.dailyReminders : true,
      contestAlerts: typeof parsed.contestAlerts === 'boolean' ? parsed.contestAlerts : true,
    };
  } catch {
    return fallback;
  }
}

export function saveUserPrefs(userId: string, prefs: UserNotificationPrefs): void {
  if (!userId || userId === 'guest') return;
  try {
    localStorage.setItem(`${PREFS_KEY_PREFIX}${userId}`, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

function computeStreakMetrics(
  submissions: ExtendedSubmission[],
  dailyDates: string[]
): { streak: number; maxStreak: number } {
  const activeDates = new Set<string>(dailyDates);
  submissions.forEach((sub) => {
    if (sub.createdAt) {
      const parsed = new Date(sub.createdAt);
      if (!Number.isNaN(parsed.getTime())) {
        activeDates.add(getTodayIsoDate(parsed));
      }
    }
  });

  if (activeDates.size === 0) {
    return { streak: 0, maxStreak: 0 };
  }

  const sorted = Array.from(activeDates).sort();
  let maxStreak = 1;
  let running = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${sorted[i]}T00:00:00Z`).getTime();
    if (Math.round((curr - prev) / 86400000) === 1) {
      running += 1;
      if (running > maxStreak) maxStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak counts backwards from today or yesterday
  const today = getTodayIsoDate();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getTodayIsoDate(yesterdayDate);

  let streak = 0;
  let cursor: Date | null = activeDates.has(today)
    ? new Date(`${today}T00:00:00Z`)
    : activeDates.has(yesterday)
    ? new Date(`${yesterday}T00:00:00Z`)
    : null;

  while (cursor) {
    const iso = cursor.toISOString().slice(0, 10);
    if (!activeDates.has(iso)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return { streak, maxStreak: Math.max(maxStreak, streak) };
}

export interface StudentProfileRecord {
  id: string;
  full_name?: string | null;
  email?: string | null;
  role?: string | null;
  avatar_url?: string | null;
  xp?: number | null;
  streak?: number | null;
}

const PROFILE_SELECT_COLUMNS = 'id, full_name, email, role, avatar_url, xp, streak';

export async function ensureStudentProfile(
  authUser: SupabaseAuthUser
): Promise<StudentProfileRecord | null> {
  if (!authUser?.id) return null;

  try {
    const { data: existing, error: selectError } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .eq('id', authUser.id)
      .maybeSingle();

    if (!selectError && existing) {
      return existing as StudentProfileRecord;
    }

    const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
    const email = authUser.email || '';
    const emailHandle = email.split('@')[0] || 'Student';
    const derivedName =
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : typeof meta.name === 'string' && meta.name.trim()
        ? meta.name.trim()
        : emailHandle;

    const { data: created, error: upsertError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: authUser.id,
          email,
          full_name: derivedName,
          role: 'student',
        },
        { onConflict: 'id' }
      )
      .select(PROFILE_SELECT_COLUMNS)
      .maybeSingle();

    if (!upsertError && created) {
      return created as StudentProfileRecord;
    }

    if (upsertError) {
      console.warn('Could not persist student profile row:', upsertError.message);
    }
    return null;
  } catch (err) {
    console.warn('Profile sync skipped:', err instanceof Error ? err.message : String(err));
    return null;
  }
}

export function buildUserProfileFromSupabase(
  authUser: SupabaseAuthUser,
  problems: Problem[],
  submissions: ExtendedSubmission[],
  profileMeta?: StudentProfileRecord | null
): UserProfile {
  const email = authUser.email || profileMeta?.email || '';
  const emailHandle = email.split('@')[0] || 'coder';
  const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
  const appMeta = (authUser.app_metadata || {}) as Record<string, unknown>;

  const name =
    typeof profileMeta?.full_name === 'string' && profileMeta.full_name.trim()
      ? profileMeta.full_name.trim()
      : typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta.name === 'string' && meta.name.trim()
      ? meta.name.trim()
      : emailHandle.charAt(0).toUpperCase() + emailHandle.slice(1);

  const username =
    typeof meta.username === 'string' && meta.username.trim()
      ? meta.username.trim()
      : emailHandle.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'coder';

  const bio =
    typeof meta.bio === 'string' && meta.bio.trim()
      ? meta.bio.trim()
      : 'Learning Data Structures, Algorithms, and problem solving on DsaHack.';

  const college =
    typeof meta.college === 'string' ? meta.college.trim() : '';

  const avatar =
    typeof profileMeta?.avatar_url === 'string' && profileMeta.avatar_url.trim()
      ? profileMeta.avatar_url.trim()
      : typeof meta.avatar_url === 'string'
      ? meta.avatar_url.trim()
      : '';

  // Admin access comes strictly from verified server metadata or verified DB role
  const role: 'student' | 'admin' =
    appMeta.role === 'admin' || profileMeta?.role === 'admin' ? 'admin' : 'student';

  const joinedDate = authUser.created_at
    ? new Date(authUser.created_at).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : 'Today';

  const acceptedFromSubs = submissions
    .filter((s) => s.status === 'Accepted')
    .map((s) => s.problemId);
  const storedSolved = getUserSolvedIds(authUser.id);
  const solvedProblemIds = Array.from(new Set([...storedSolved, ...acceptedFromSubs]));
  const bookmarkedProblemIds = getUserBookmarkedIds(authUser.id);
  const dailyDates = getUserDailyDates(authUser.id);

  const wrongAnswerIds = Array.from(
    new Set(
      submissions
        .filter((s) => s.status !== 'Accepted' && !solvedProblemIds.includes(s.problemId))
        .map((s) => s.problemId)
    )
  );

  const problemById = new Map(problems.map((p) => [p.id, p]));
  let easy = 0;
  let medium = 0;
  let hard = 0;
  solvedProblemIds.forEach((id) => {
    const p = problemById.get(id);
    if (!p) return;
    if (p.difficulty === 'Easy') easy += 1;
    else if (p.difficulty === 'Medium') medium += 1;
    else if (p.difficulty === 'Hard') hard += 1;
  });

  const totalSubmissions = submissions.length;
  const acceptedSubmissions = submissions.filter((s) => s.status === 'Accepted').length;
  const accuracy =
    totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 1000) / 10 : 0;

  const computedXp = solvedProblemIds.length * 50 + dailyDates.length * 25;
  const xp = Math.max(computedXp, typeof profileMeta?.xp === 'number' ? profileMeta.xp : 0);
  const level = Math.floor(xp / 250) + 1;
  const rating = 1200 + solvedProblemIds.length * 15;
  const { streak: computedStreak, maxStreak } = computeStreakMetrics(submissions, dailyDates);
  const streak = Math.max(
    computedStreak,
    typeof profileMeta?.streak === 'number' ? profileMeta.streak : 0
  );

  return {
    id: authUser.id,
    name,
    username,
    email,
    role,
    isDemo: false,
    avatar,
    bio,
    college,
    joinedDate,
    streak,
    maxStreak: Math.max(maxStreak, streak),
    xp,
    level,
    rating,
    solvedCount: solvedProblemIds.length,
    solvedByDifficulty: { easy, medium, hard },
    totalSubmissions,
    accuracy,
    solvedProblemIds,
    bookmarkedProblemIds,
    wrongAnswerIds,
  };
}

// ==================== DEMO MODE SESSION (SEPARATE FROM SUPABASE AUTH) ====================

const DEMO_SESSION_STORAGE_KEY = 'dsahack_demo_session_v1';
const DEMO_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2-hour temporary carnival demo session

export interface DemoSessionPayload {
  id: string;
  name: string;
  username: string;
  email: string;
  bio: string;
  college?: string;
  createdAt: number;
  expiresAt: number;
}

export function isDemoUserId(userId?: string | null): boolean {
  return Boolean(userId && userId.startsWith('demo-'));
}

export function readDemoSession(): { session: DemoSessionPayload | null; expired: boolean } {
  if (typeof window === 'undefined') return { session: null, expired: false };
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
    if (!raw) return { session: null, expired: false };
    const parsed = JSON.parse(raw) as Partial<DemoSessionPayload>;
    if (!parsed || typeof parsed.id !== 'string' || !parsed.id.startsWith('demo-')) {
      sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      return { session: null, expired: false };
    }
    if (typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      return { session: null, expired: true };
    }
    return {
      session: {
        id: parsed.id,
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Demo Coder',
        username:
          typeof parsed.username === 'string' && parsed.username.trim()
            ? parsed.username.trim()
            : 'demo_coder',
        email:
          typeof parsed.email === 'string' && parsed.email.trim()
            ? parsed.email.trim()
            : 'demo@dsahack.dev',
        bio:
          typeof parsed.bio === 'string' && parsed.bio.trim()
            ? parsed.bio.trim()
            : 'Exploring DsaHack in temporary Demo Mode for Innovation Carnival.',
        college: typeof parsed.college === 'string' ? parsed.college.trim() : '',
        createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
        expiresAt: parsed.expiresAt,
      },
      expired: false,
    };
  } catch {
    try {
      sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    return { session: null, expired: false };
  }
}

export function isDemoSessionActive(): boolean {
  return Boolean(readDemoSession().session);
}

export function createDemoSession(input?: { fullName?: string; email?: string }): DemoSessionPayload {
  const now = Date.now();
  const rawName = input?.fullName?.trim();
  const rawEmail = input?.email?.trim().toLowerCase();

  const isCustom = Boolean(rawName && rawEmail);
  const emailHandle = (rawEmail ? rawEmail.split('@')[0] : 'demo_coder')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '') || 'demo_coder';

  const idSlug = isCustom
    ? rawEmail!.replace(/[^a-z0-9]/g, '').slice(0, 24) || 'custom'
    : 'carnival-guest';

  const payload: DemoSessionPayload = {
    id: `demo-${idSlug}`,
    name: rawName || 'Demo Student',
    username: isCustom ? `${emailHandle}_demo` : 'demo_student',
    email: rawEmail || 'demo@dsahack.dev',
    bio: 'Exploring DSA patterns, programming tracks, and AI Mentor in Demo Mode.',
    college: 'Innovation Carnival Showcase',
    createdAt: now,
    expiresAt: now + DEMO_SESSION_TTL_MS,
  };

  try {
    sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore sessionStorage write errors
  }

  return payload;
}

export function updateDemoSessionProfile(
  updates: Partial<Pick<DemoSessionPayload, 'name' | 'username' | 'bio' | 'college'>>
): DemoSessionPayload | null {
  const { session } = readDemoSession();
  if (!session) return null;

  const updated: DemoSessionPayload = {
    ...session,
    ...(typeof updates.name === 'string' && updates.name.trim() ? { name: updates.name.trim() } : {}),
    ...(typeof updates.username === 'string' && updates.username.trim()
      ? { username: updates.username.trim() }
      : {}),
    ...(typeof updates.bio === 'string' ? { bio: updates.bio.trim() } : {}),
    ...(typeof updates.college === 'string' ? { college: updates.college.trim() } : {}),
  };

  try {
    sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function clearDemoSession(): void {
  try {
    sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function buildDemoUserProfile(
  demo: DemoSessionPayload,
  problems: Problem[],
  submissions: ExtendedSubmission[]
): UserProfile {
  const acceptedFromSubs = submissions
    .filter((s) => s.status === 'Accepted')
    .map((s) => s.problemId);
  const storedSolved = getUserSolvedIds(demo.id);
  const solvedProblemIds = Array.from(new Set([...storedSolved, ...acceptedFromSubs]));
  const bookmarkedProblemIds = getUserBookmarkedIds(demo.id);
  const dailyDates = getUserDailyDates(demo.id);

  const wrongAnswerIds = Array.from(
    new Set(
      submissions
        .filter((s) => s.status !== 'Accepted' && !solvedProblemIds.includes(s.problemId))
        .map((s) => s.problemId)
    )
  );

  const problemById = new Map(problems.map((p) => [p.id, p]));
  let easy = 0;
  let medium = 0;
  let hard = 0;
  solvedProblemIds.forEach((id) => {
    const p = problemById.get(id);
    if (!p) return;
    if (p.difficulty === 'Easy') easy += 1;
    else if (p.difficulty === 'Medium') medium += 1;
    else if (p.difficulty === 'Hard') hard += 1;
  });

  const totalSubmissions = submissions.length;
  const acceptedSubmissions = submissions.filter((s) => s.status === 'Accepted').length;
  const accuracy =
    totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 1000) / 10 : 0;

  const xp = solvedProblemIds.length * 50 + dailyDates.length * 25;
  const level = Math.floor(xp / 250) + 1;
  const rating = 1200 + solvedProblemIds.length * 15;
  const { streak, maxStreak } = computeStreakMetrics(submissions, dailyDates);

  return {
    id: demo.id,
    name: demo.name,
    username: demo.username,
    email: demo.email,
    role: 'student',
    isDemo: true,
    avatar: '',
    bio: demo.bio,
    college: demo.college || '',
    joinedDate: 'Demo Session',
    streak,
    maxStreak: Math.max(maxStreak, streak),
    xp,
    level,
    rating,
    solvedCount: solvedProblemIds.length,
    solvedByDifficulty: { easy, medium, hard },
    totalSubmissions,
    accuracy,
    solvedProblemIds,
    bookmarkedProblemIds,
    wrongAnswerIds,
  };
}

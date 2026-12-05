import { Language, Submission } from '../types';
import { supabase } from '../lib/supabase';
import { isDemoSessionActive, isDemoUserId } from '../utils/userData';

const STORAGE_KEY = 'dsahack_submissions_v1';

export interface ExtendedSubmission extends Submission {
  userId: string;
  problemKey: string;
  passedCount?: number;
  totalCount?: number;
  createdAt?: string;
}

function readLocalSubmissions(): ExtendedSubmission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExtendedSubmission[]) : [];
  } catch {
    return [];
  }
}

function writeLocalSubmissions(list: ExtendedSubmission[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSubmissionsForProblem(
  userId: string,
  problemId: string,
  problemKey?: string
): ExtendedSubmission[] {
  const all = readLocalSubmissions();
  return all.filter(
    (s) =>
      s.userId === (userId || 'guest') &&
      (s.problemId === problemId || (problemKey && s.problemKey === problemKey))
  );
}

export function getAllUserSubmissions(userId: string): ExtendedSubmission[] {
  const all = readLocalSubmissions();
  return all.filter((s) => s.userId === (userId || 'guest'));
}

export async function recordSubmission(params: {
  userId: string;
  problemId: string;
  problemKey: string;
  problemTitle: string;
  language: Language;
  status: Submission['status'];
  runtimeMs?: number;
  memoryKb?: number;
  passedCount?: number;
  totalCount?: number;
  code: string;
}): Promise<ExtendedSubmission> {
  const now = new Date();
  const formattedTime = now.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const memoryMb =
    params.memoryKb && params.memoryKb > 0
      ? `${(params.memoryKb / 1024).toFixed(1)} MB`
      : '—';
  const runtimeLabel =
    typeof params.runtimeMs === 'number' && params.runtimeMs >= 0
      ? `${params.runtimeMs} ms`
      : '—';

  const entry: ExtendedSubmission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: params.userId || 'guest',
    problemId: params.problemId,
    problemKey: params.problemKey,
    problemTitle: params.problemTitle,
    language: params.language,
    status: params.status,
    runtime: runtimeLabel,
    memory: memoryMb,
    passedCount: params.passedCount,
    totalCount: params.totalCount,
    createdAt: now.toISOString(),
    timestamp: formattedTime,
    code: params.code,
  };

  const existing = readLocalSubmissions();
  writeLocalSubmissions([entry, ...existing]);

  // Also attempt best-effort Supabase sync ONLY for real authenticated sessions (never Demo Mode)
  if (!isDemoUserId(params.userId) && !isDemoSessionActive()) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUid = sessionData?.session?.user?.id;
      if (authUid) {
        await supabase.from('submissions').insert([
          {
            user_id: authUid,
            problem_id: params.problemId,
            language: params.language,
            code: params.code,
            status: params.status,
            runtime_ms: params.runtimeMs ?? 0,
            memory_kb: params.memoryKb ?? 0,
            passed_count: params.passedCount ?? 0,
            total_count: params.totalCount ?? 0,
          },
        ]);
      }
    } catch {
      // Graceful fallback: local persistence already saved
    }
  }

  return entry;
}

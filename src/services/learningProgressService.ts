import {
  AssessmentAttempt,
  Language,
  TopicAssessment,
  TopicLearningProgress,
  TopicLesson,
} from '../types';
import { getDefaultAssessmentForTopic, getDefaultLessons, resolveLessonForTopic } from '../data/learningData';
import { supabase } from '../lib/supabase';
import { isDemoSessionActive } from '../utils/userData';

const PROGRESS_STORAGE_KEY = 'dsahack_topic_progress_v1';
const ATTEMPTS_STORAGE_KEY = 'dsahack_assessment_attempts_v1';
const CUSTOM_LESSONS_KEY = 'dsahack_admin_lessons_v1';
const CUSTOM_ASSESSMENTS_KEY = 'dsahack_admin_assessments_v1';
const MASTERY_THRESHOLD_KEY = 'dsahack_mastery_threshold_v1';

export function buildTopicProgressKey(
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language
): string {
  const safeTopic = topic.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return section === 'programming'
    ? `programming:${language || 'java'}:${safeTopic}`
    : `dsa:${safeTopic}`;
}

export function getMasteryThreshold(): number {
  try {
    const raw = localStorage.getItem(MASTERY_THRESHOLD_KEY);
    if (!raw) return 70;
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 40 && num <= 100) return Math.round(num);
  } catch {
    // ignore
  }
  return 70;
}

export function setMasteryThreshold(threshold: number): number {
  const clamped = Math.min(100, Math.max(40, Math.round(threshold)));
  try {
    localStorage.setItem(MASTERY_THRESHOLD_KEY, String(clamped));
  } catch {
    // ignore
  }
  return clamped;
}

// ==================== ADMIN LESSONS & ASSESSMENTS ====================

export function getCustomLessons(): TopicLesson[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LESSONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TopicLesson[]) : [];
  } catch {
    return [];
  }
}

export function getAllAdminLessons(): TopicLesson[] {
  const custom = getCustomLessons();
  const defaults = getDefaultLessons();
  const customIds = new Set(custom.map((l) => l.id));
  return [...custom, ...defaults.filter((d) => !customIds.has(d.id))];
}

export function saveAdminLesson(lesson: TopicLesson): TopicLesson[] {
  const existing = getCustomLessons();
  const idx = existing.findIndex((l) => l.id === lesson.id);
  const next = idx >= 0 ? existing.map((l, i) => (i === idx ? lesson : l)) : [lesson, ...existing];
  try {
    localStorage.setItem(CUSTOM_LESSONS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteAdminLesson(lessonId: string): TopicLesson[] {
  const next = getCustomLessons().filter((l) => l.id !== lessonId);
  try {
    localStorage.setItem(CUSTOM_LESSONS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getCustomAssessments(): TopicAssessment[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ASSESSMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TopicAssessment[]) : [];
  } catch {
    return [];
  }
}

export function saveAdminAssessment(assessment: TopicAssessment): TopicAssessment[] {
  const existing = getCustomAssessments();
  const idx = existing.findIndex((a) => a.id === assessment.id);
  const next =
    idx >= 0 ? existing.map((a, i) => (i === idx ? assessment : a)) : [assessment, ...existing];
  try {
    localStorage.setItem(CUSTOM_ASSESSMENTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteAdminAssessment(assessmentId: string): TopicAssessment[] {
  const next = getCustomAssessments().filter((a) => a.id !== assessmentId);
  try {
    localStorage.setItem(CUSTOM_ASSESSMENTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getLessonForTopic(
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language
): TopicLesson {
  return resolveLessonForTopic(getCustomLessons(), section, topic, language);
}

export function getAssessmentForTopic(
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language
): TopicAssessment {
  return getDefaultAssessmentForTopic(
    getCustomAssessments(),
    section,
    topic,
    language,
    getMasteryThreshold()
  );
}

// ==================== USER PROGRESS & ASSESSMENT ATTEMPTS ====================

function readProgressStore(): Record<string, Record<string, TopicLearningProgress>> {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeProgressStore(store: Record<string, Record<string, TopicLearningProgress>>): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getAllUserTopicProgress(userId: string): TopicLearningProgress[] {
  const uid = userId || 'guest';
  const store = readProgressStore();
  return Object.values(store[uid] || {});
}

export function getTopicProgress(
  userId: string,
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language
): TopicLearningProgress {
  const uid = userId || 'guest';
  const key = buildTopicProgressKey(section, topic, language);
  const store = readProgressStore();
  const existing = store[uid]?.[key];
  if (existing) return existing;

  return {
    progressKey: key,
    section,
    language,
    topic,
    learnCompleted: false,
    completedCheckIds: [],
    masterBestScore: 0,
    masterPassed: false,
    lastPracticedAt: new Date(0).toISOString(),
  };
}

export function markTopicLearnCompleted(
  userId: string,
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language,
  completedCheckIds?: string[]
): TopicLearningProgress {
  const uid = userId || 'guest';
  const key = buildTopicProgressKey(section, topic, language);
  const store = readProgressStore();
  const prev = getTopicProgress(uid, section, topic, language);
  const updated: TopicLearningProgress = {
    ...prev,
    learnCompleted: true,
    completedCheckIds: completedCheckIds
      ? Array.from(new Set([...prev.completedCheckIds, ...completedCheckIds]))
      : prev.completedCheckIds,
    lastPracticedAt: new Date().toISOString(),
  };

  store[uid] = { ...(store[uid] || {}), [key]: updated };
  writeProgressStore(store);

  // Best-effort Supabase sync when authenticated
  void syncProgressToSupabase(updated);
  return updated;
}

export function recordKnowledgeCheckPass(
  userId: string,
  section: 'programming' | 'dsa',
  topic: string,
  checkId: string,
  language?: Language
): TopicLearningProgress {
  const uid = userId || 'guest';
  const key = buildTopicProgressKey(section, topic, language);
  const store = readProgressStore();
  const prev = getTopicProgress(uid, section, topic, language);
  const updated: TopicLearningProgress = {
    ...prev,
    completedCheckIds: Array.from(new Set([...prev.completedCheckIds, checkId])),
    lastPracticedAt: new Date().toISOString(),
  };
  store[uid] = { ...(store[uid] || {}), [key]: updated };
  writeProgressStore(store);
  return updated;
}

export function touchTopicPracticed(
  userId: string,
  section: 'programming' | 'dsa',
  topic: string,
  language?: Language
): void {
  const uid = userId || 'guest';
  const key = buildTopicProgressKey(section, topic, language);
  const store = readProgressStore();
  const prev = getTopicProgress(uid, section, topic, language);
  const updated: TopicLearningProgress = {
    ...prev,
    lastPracticedAt: new Date().toISOString(),
  };
  store[uid] = { ...(store[uid] || {}), [key]: updated };
  writeProgressStore(store);
}

function readAttemptsStore(): Record<string, AssessmentAttempt[]> {
  try {
    const raw = localStorage.getItem(ATTEMPTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAttemptsStore(store: Record<string, AssessmentAttempt[]>): void {
  try {
    localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getUserAssessmentAttempts(userId: string): AssessmentAttempt[] {
  const uid = userId || 'guest';
  return readAttemptsStore()[uid] || [];
}

export async function submitTopicAssessmentAttempt(params: {
  userId: string;
  assessment: TopicAssessment;
  selectedAnswers: Record<string, number>;
}): Promise<AssessmentAttempt> {
  const { userId, assessment, selectedAnswers } = params;
  const uid = userId || 'guest';
  const threshold = getMasteryThreshold();

  let correctCount = 0;
  const weakConcepts: string[] = [];

  assessment.questions.forEach((q) => {
    const chosen = selectedAnswers[q.id];
    if (chosen === q.correctIndex) {
      correctCount += 1;
    } else if (q.conceptTag) {
      weakConcepts.push(q.conceptTag);
    } else {
      weakConcepts.push(assessment.topic);
    }
  });

  const totalCount = Math.max(1, assessment.questions.length);
  const scorePct = Math.round((correctCount / totalCount) * 100);
  const passed = scorePct >= threshold;

  const attempt: AssessmentAttempt = {
    id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    assessmentId: assessment.id,
    section: assessment.section,
    language: assessment.language,
    topic: assessment.topic,
    scorePct,
    correctCount,
    totalCount,
    passed,
    weakConcepts: Array.from(new Set(weakConcepts)),
    timestamp: new Date().toISOString(),
  };

  const attemptsStore = readAttemptsStore();
  attemptsStore[uid] = [attempt, ...(attemptsStore[uid] || [])].slice(0, 100);
  writeAttemptsStore(attemptsStore);

  // Update topic progress mastery status
  const progressStore = readProgressStore();
  const key = buildTopicProgressKey(assessment.section, assessment.topic, assessment.language);
  const prev = getTopicProgress(uid, assessment.section, assessment.topic, assessment.language);
  const updatedProgress: TopicLearningProgress = {
    ...prev,
    masterBestScore: Math.max(prev.masterBestScore, scorePct),
    masterPassed: prev.masterPassed || passed,
    lastPracticedAt: new Date().toISOString(),
  };
  progressStore[uid] = { ...(progressStore[uid] || {}), [key]: updatedProgress };
  writeProgressStore(progressStore);

  void syncProgressToSupabase(updatedProgress);
  void syncAssessmentAttemptToSupabase(attempt);

  return attempt;
}

async function syncProgressToSupabase(progress: TopicLearningProgress): Promise<void> {
  if (isDemoSessionActive()) return;
  try {
    const { data } = await supabase.auth.getSession();
    const authUid = data?.session?.user?.id;
    if (!authUid) return;
    await supabase.from('user_topic_progress').upsert(
      {
        user_id: authUid,
        progress_key: progress.progressKey,
        section: progress.section,
        language: progress.language || null,
        topic: progress.topic,
        learn_completed: progress.learnCompleted,
        completed_check_ids: progress.completedCheckIds,
        master_best_score: progress.masterBestScore,
        master_passed: progress.masterPassed,
        last_practiced_at: progress.lastPracticedAt,
      },
      { onConflict: 'user_id,progress_key' }
    );
  } catch {
    // Graceful local-first fallback when table is not yet created
  }
}

async function syncAssessmentAttemptToSupabase(attempt: AssessmentAttempt): Promise<void> {
  if (isDemoSessionActive()) return;
  try {
    const { data } = await supabase.auth.getSession();
    const authUid = data?.session?.user?.id;
    if (!authUid) return;
    await supabase.from('user_assessment_attempts').insert([
      {
        user_id: authUid,
        assessment_key: attempt.assessmentId,
        section: attempt.section,
        language: attempt.language || null,
        topic: attempt.topic,
        score_pct: attempt.scorePct,
        correct_count: attempt.correctCount,
        total_count: attempt.totalCount,
        passed: attempt.passed,
        weak_concepts: attempt.weakConcepts,
      },
    ]);
  } catch {
    // Graceful local-first fallback
  }
}

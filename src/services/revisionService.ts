import {
  Language,
  Problem,
  RevisionActionType,
  RevisionReasonType,
  SmartRevisionItem,
} from '../types';
import { getAllUserSubmissions, ExtendedSubmission } from './submissionsService';
import { getAllUserTopicProgress, getMasteryThreshold } from './learningProgressService';
import { computeStudentSkillMap } from './skillAnalyticsService';
import { matchesTopic } from './problemsService';
import { supabase } from '../lib/supabase';
import { isDemoSessionActive } from '../utils/userData';

const REVISION_STORAGE_KEY = 'dsahack_revision_queue_v1';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function readRevisionStore(): Record<string, SmartRevisionItem[]> {
  try {
    const raw = localStorage.getItem(REVISION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRevisionStore(store: Record<string, SmartRevisionItem[]>): void {
  try {
    localStorage.setItem(REVISION_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

function calcSubmissionAccuracyPct(subs: ExtendedSubmission[]): number | undefined {
  if (subs.length === 0) return undefined;
  const accepted = subs.filter((s) => s.status === 'Accepted').length;
  return Math.round((accepted / subs.length) * 100);
}

export function buildAndSyncSmartRevisionQueue(
  userId: string,
  problems: Problem[],
  solvedIds: string[]
): SmartRevisionItem[] {
  const uid = userId || 'guest';
  const submissions = getAllUserSubmissions(uid);
  const topicProgress = getAllUserTopicProgress(uid);
  const skillMap = computeStudentSkillMap(uid, problems, solvedIds);
  const threshold = getMasteryThreshold();

  const store = readRevisionStore();
  const previousList = store[uid] || [];
  const prevByKey = new Map<string, SmartRevisionItem>(
    previousList.map((item) => [item.itemKey, item])
  );

  const publishedProblems = problems.filter((p) => p.isPublished !== false);
  const problemById = new Map<string, Problem>();
  publishedProblems.forEach((p) => {
    problemById.set(p.id, p);
    if (p.problemId) problemById.set(p.problemId, p);
  });

  const isProblemSolved = (p: Problem): boolean =>
    solvedIds.includes(p.id) ||
    submissions.some(
      (s) =>
        s.status === 'Accepted' &&
        (s.problemId === p.id || (p.problemId && s.problemKey === p.problemId))
    );

  const nextMap = new Map<string, SmartRevisionItem>();
  const nowIso = new Date().toISOString();

  // Preserve already resolved historical items so improvement tracking remains visible
  previousList.forEach((item) => {
    if (item.status === 'resolved') {
      nextMap.set(item.itemKey, item);
    }
  });

  // 1. Analyze per-problem submissions for failed attempts / repeated mistakes
  const subsByProblem = new Map<string, ExtendedSubmission[]>();
  submissions.forEach((sub) => {
    const resolvedProb = problemById.get(sub.problemId) || problemById.get(sub.problemKey);
    const key = resolvedProb?.id || sub.problemId || sub.problemKey;
    const arr = subsByProblem.get(key) || [];
    arr.push(sub);
    subsByProblem.set(key, arr);
  });

  subsByProblem.forEach((probSubs, probKey) => {
    const prob = problemById.get(probKey);
    const failedSubs = probSubs.filter((s) => s.status !== 'Accepted');
    if (failedSubs.length === 0) return;

    const solvedNow = prob ? isProblemSolved(prob) : probSubs.some((s) => s.status === 'Accepted');
    const itemKey = `prob:${probKey}`;
    const existing = prevByKey.get(itemKey);
    const accPct = calcSubmissionAccuracyPct(probSubs);

    const section: 'programming' | 'dsa' =
      prob?.contentType === 'programming' ? 'programming' : 'dsa';
    const language: Language | undefined =
      section === 'programming' ? prob?.language || probSubs[0]?.language : undefined;
    const topicName = prob?.topic || 'General';
    const title = prob?.title || probSubs[0]?.problemTitle || 'Coding Problem';

    const repeated = failedSubs.length >= 2;
    const reasonType: RevisionReasonType = repeated ? 'repeated_mistake' : 'wrong_answer';
    const reasonDetail = repeated
      ? `${failedSubs.length} non-accepted attempts (latest: ${failedSubs[0].status}) on "${title}".`
      : `Latest failed verdict "${failedSubs[0].status}" on "${title}".`;

    if (solvedNow) {
      // Auto-resolve if previously flagged (or solved after failures)
      if (existing) {
        nextMap.set(itemKey, {
          ...existing,
          status: 'resolved',
          postAccuracy: accPct,
          resolvedAt: existing.resolvedAt || nowIso,
        });
      }
      return;
    }

    const recommendedAction: RevisionActionType = repeated ? 'revise_concept' : 'retry_question';
    const item: SmartRevisionItem = {
      id: existing?.id || `rev-${itemKey}`,
      itemKey,
      section,
      language,
      topic: topicName,
      problemId: prob?.id || probKey,
      problemTitle: title,
      reasonType,
      reasonDetail,
      recommendedAction,
      priority: repeated ? 'high' : 'medium',
      status: existing?.status === 'resolved' ? 'resolved' : 'pending',
      preAccuracy: existing?.preAccuracy ?? accPct,
      postAccuracy: existing?.postAccuracy,
      resolvedAt: existing?.resolvedAt,
      flaggedAt: existing?.flaggedAt || nowIso,
    };
    nextMap.set(itemKey, item);
  });

  // 2. Analyze weak topics and below-mastery assessments
  const allTopics = [...skillMap.programmingTopics, ...skillMap.dsaTopics];
  allTopics.forEach((stat) => {
    const itemKey = `topic:${stat.section}:${stat.language || 'all'}:${stat.topic.toLowerCase()}`;
    const existing = prevByKey.get(itemKey);
    const currentMetric =
      stat.accuracyPct !== null
        ? stat.accuracyPct
        : stat.masterBestScore > 0
        ? stat.masterBestScore
        : undefined;

    if (stat.status === 'weak') {
      const belowMastery = stat.masterBestScore > 0 && stat.masterBestScore < threshold;
      const reasonType: RevisionReasonType = belowMastery ? 'below_mastery' : 'weak_topic';
      const reasonDetail = belowMastery
        ? `Master quiz best score is ${stat.masterBestScore}%, below the ${threshold}% mastery target.`
        : `Topic accuracy is ${stat.accuracyPct}% across ${stat.submissions} submission(s).`;

      nextMap.set(itemKey, {
        id: existing?.id || `rev-${itemKey}`,
        itemKey,
        section: stat.section,
        language: stat.language,
        topic: stat.topic,
        reasonType,
        reasonDetail,
        recommendedAction: belowMastery ? 'take_quiz' : 'revise_concept',
        priority: 'high',
        status: existing?.status === 'resolved' ? 'resolved' : 'pending',
        preAccuracy: existing?.preAccuracy ?? currentMetric,
        postAccuracy: existing?.postAccuracy,
        resolvedAt: existing?.resolvedAt,
        flaggedAt: existing?.flaggedAt || nowIso,
      });
    } else if (existing && existing.status === 'pending' && stat.status === 'strong') {
      nextMap.set(itemKey, {
        ...existing,
        status: 'resolved',
        postAccuracy: currentMetric,
        resolvedAt: nowIso,
      });
    }
  });

  // 3. Stale topics (> 7 days since last practice, ignoring epoch 0 unstarted records)
  const nowMs = Date.now();
  topicProgress.forEach((tp) => {
    const practicedMs = new Date(tp.lastPracticedAt).getTime();
    if (!Number.isFinite(practicedMs) || practicedMs < 86400000) return;

    const ageMs = nowMs - practicedMs;
    const itemKey = `stale:${tp.section}:${tp.language || 'all'}:${tp.topic.toLowerCase()}`;
    const existing = prevByKey.get(itemKey);

    if (ageMs > SEVEN_DAYS_MS) {
      const daysAgo = Math.floor(ageMs / (24 * 60 * 60 * 1000));
      nextMap.set(itemKey, {
        id: existing?.id || `rev-${itemKey}`,
        itemKey,
        section: tp.section,
        language: tp.language,
        topic: tp.topic,
        reasonType: 'stale_topic',
        reasonDetail: `Last practiced ${daysAgo} days ago — short refresh keeps recall sharp.`,
        recommendedAction: 'solve_similar',
        priority: 'low',
        status: existing?.status === 'resolved' ? 'resolved' : 'pending',
        preAccuracy: existing?.preAccuracy ?? (tp.masterBestScore > 0 ? tp.masterBestScore : undefined),
        postAccuracy: existing?.postAccuracy,
        resolvedAt: existing?.resolvedAt,
        flaggedAt: existing?.flaggedAt || nowIso,
      });
    } else if (existing && existing.status === 'pending') {
      nextMap.set(itemKey, {
        ...existing,
        status: 'resolved',
        postAccuracy: tp.masterBestScore > 0 ? tp.masterBestScore : existing.preAccuracy,
        resolvedAt: nowIso,
      });
    }
  });

  const priorityRank: Record<SmartRevisionItem['priority'], number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  const result = Array.from(nextMap.values()).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    if (a.priority !== b.priority) return priorityRank[a.priority] - priorityRank[b.priority];
    return new Date(b.flaggedAt).getTime() - new Date(a.flaggedAt).getTime();
  });

  store[uid] = result;
  writeRevisionStore(store);

  return result;
}

export function updateRevisionItemStatus(
  userId: string,
  itemId: string,
  status: 'pending' | 'resolved',
  problems: Problem[],
  solvedIds: string[]
): SmartRevisionItem[] {
  const uid = userId || 'guest';
  const store = readRevisionStore();
  const list = store[uid] || [];
  const skillMap = computeStudentSkillMap(uid, problems, solvedIds);
  const submissions = getAllUserSubmissions(uid);
  const nowIso = new Date().toISOString();

  const updated = list.map((item) => {
    if (item.id !== itemId) return item;
    if (status === 'pending') {
      return {
        ...item,
        status: 'pending' as const,
        resolvedAt: undefined,
      };
    }

    let postAccuracy: number | undefined = item.postAccuracy;
    if (item.problemId) {
      const pSubs = submissions.filter(
        (s) => s.problemId === item.problemId || s.problemKey === item.problemId
      );
      postAccuracy = calcSubmissionAccuracyPct(pSubs) ?? (solvedIds.includes(item.problemId) ? 100 : item.preAccuracy);
    } else {
      const topicStat = [...skillMap.programmingTopics, ...skillMap.dsaTopics].find(
        (t) =>
          t.section === item.section &&
          t.topic.toLowerCase() === item.topic.toLowerCase() &&
          (item.section === 'dsa' || t.language === item.language)
      );
      postAccuracy =
        topicStat?.accuracyPct ??
        (topicStat && topicStat.masterBestScore > 0 ? topicStat.masterBestScore : item.preAccuracy);
    }

    const nextItem: SmartRevisionItem = {
      ...item,
      status: 'resolved',
      postAccuracy,
      resolvedAt: nowIso,
    };
    void syncRevisionItemToSupabase(nextItem);
    return nextItem;
  });

  store[uid] = updated;
  writeRevisionStore(store);
  return updated;
}

export function findSimilarProblemForRevision(
  item: SmartRevisionItem,
  problems: Problem[],
  solvedIds: string[]
): Problem | null {
  const pool = problems.filter((p) => {
    if (p.isPublished === false) return false;
    if (item.section === 'programming') {
      if (p.contentType !== 'programming') return false;
      if (item.language && p.language !== item.language) return false;
    } else {
      if (p.contentType === 'programming') return false;
    }
    return true;
  });

  const topicMatches = pool.filter((p) =>
    matchesTopic(p.topics && p.topics.length > 0 ? p.topics : [p.topic], item.topic)
  );

  const differentUnsolved = topicMatches.find(
    (p) => p.id !== item.problemId && !solvedIds.includes(p.id)
  );
  if (differentUnsolved) return differentUnsolved;

  const differentAny = topicMatches.find((p) => p.id !== item.problemId);
  if (differentAny) return differentAny;

  return pool.find((p) => p.id !== item.problemId && !solvedIds.includes(p.id)) || pool[0] || null;
}

async function syncRevisionItemToSupabase(item: SmartRevisionItem): Promise<void> {
  if (isDemoSessionActive()) return;
  try {
    const { data } = await supabase.auth.getSession();
    const authUid = data?.session?.user?.id;
    if (!authUid) return;
    await supabase.from('revision_items').upsert(
      {
        user_id: authUid,
        item_key: item.itemKey,
        section: item.section,
        language: item.language || null,
        topic: item.topic,
        problem_id: item.problemId || null,
        reason_type: item.reasonType,
        reason_detail: item.reasonDetail,
        recommended_action: item.recommendedAction,
        status: item.status,
        pre_accuracy: item.preAccuracy ?? null,
        post_accuracy: item.postAccuracy ?? null,
        resolved_at: item.resolvedAt || null,
      },
      { onConflict: 'user_id,item_key' }
    );
  } catch {
    // Best-effort Supabase sync; local state already saved
  }
}

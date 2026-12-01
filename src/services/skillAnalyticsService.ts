import { AssessmentAttempt, Difficulty, Language, Problem, ScreenId } from '../types';
import { getAllUserSubmissions, ExtendedSubmission } from './submissionsService';
import {
  getAllUserTopicProgress,
  getMasteryThreshold,
  getUserAssessmentAttempts,
} from './learningProgressService';
import { getDsaTopicsList, getLanguageTopics } from './topicsService';
import { matchesTopic } from './problemsService';

export interface LanguageSkillStat {
  language: Language;
  solved: number;
  totalProblems: number;
  submissions: number;
  acceptedSubmissions: number;
  accuracyPct: number | null;
  topicsLearnDone: number;
  topicsMastered: number;
  totalTopics: number;
}

export interface TopicSkillStat {
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  solved: number;
  totalProblems: number;
  submissions: number;
  accepted: number;
  accuracyPct: number | null;
  learnCompleted: boolean;
  masterBestScore: number;
  masterPassed: boolean;
  status: 'strong' | 'developing' | 'weak' | 'unstarted';
}

export interface RecommendedNextStep {
  title: string;
  reason: string;
  actionLabel: string;
  targetScreen: ScreenId;
  targetLanguage?: Language;
  targetTopic?: string;
}

export interface StudentSkillMap {
  hasActivity: boolean;
  totalSubmissions: number;
  overallAccuracyPct: number | null;
  recentImprovementDeltaPct: number | null;
  assessmentAveragePct: number | null;
  recentAttempts: AssessmentAttempt[];
  masteryThreshold: number;
  programmingSummary: {
    solved: number;
    total: number;
    submissions: number;
    accuracyPct: number | null;
    learnCompleted: number;
    masterPassed: number;
  };
  dsaSummary: {
    solved: number;
    total: number;
    submissions: number;
    accuracyPct: number | null;
    learnCompleted: number;
    masterPassed: number;
  };
  languageStats: LanguageSkillStat[];
  difficultyStats: Record<Difficulty, { solved: number; total: number }>;
  programmingTopics: TopicSkillStat[];
  dsaTopics: TopicSkillStat[];
  strongTopics: TopicSkillStat[];
  weakTopics: TopicSkillStat[];
  recommendedNextStep: RecommendedNextStep;
}

const LANGUAGES: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export function computeStudentSkillMap(
  userId: string,
  problems: Problem[],
  solvedIds: string[]
): StudentSkillMap {
  const submissions: ExtendedSubmission[] = getAllUserSubmissions(userId);
  const topicProgress = getAllUserTopicProgress(userId);
  const attempts = getUserAssessmentAttempts(userId);
  const masteryThreshold = getMasteryThreshold();

  const publishedProblems = problems.filter((p) => p.isPublished !== false);
  const programmingProblems = publishedProblems.filter((p) => p.contentType === 'programming');
  const dsaProblems = publishedProblems.filter((p) => p.contentType !== 'programming');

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

  const acceptedTotal = submissions.filter((s) => s.status === 'Accepted').length;
  const overallAccuracyPct =
    submissions.length > 0 ? Math.round((acceptedTotal / submissions.length) * 100) : null;

  // Real improvement calculation: compare latest half of submissions vs older half (only if >= 4 submissions)
  let recentImprovementDeltaPct: number | null = null;
  if (submissions.length >= 4) {
    const mid = Math.floor(submissions.length / 2);
    const newer = submissions.slice(0, mid);
    const older = submissions.slice(mid);
    const newAcc = (newer.filter((s) => s.status === 'Accepted').length / newer.length) * 100;
    const oldAcc = (older.filter((s) => s.status === 'Accepted').length / older.length) * 100;
    recentImprovementDeltaPct = Math.round(newAcc - oldAcc);
  }

  const assessmentAveragePct =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.scorePct, 0) / attempts.length)
      : null;

  // Language-wise stats
  const languageStats: LanguageSkillStat[] = LANGUAGES.map((lang) => {
    const langProbs = programmingProblems.filter((p) => p.language === lang);
    const solved = langProbs.filter(isProblemSolved).length;
    const langSubs = submissions.filter((s) => {
      const p = problemById.get(s.problemId) || problemById.get(s.problemKey);
      return p?.contentType === 'programming' && p.language === lang;
    });
    const langAcc = langSubs.filter((s) => s.status === 'Accepted').length;
    const langTopics = getLanguageTopics(lang);
    const progRecords = topicProgress.filter(
      (tp) => tp.section === 'programming' && tp.language === lang
    );

    return {
      language: lang,
      solved,
      totalProblems: langProbs.length,
      submissions: langSubs.length,
      acceptedSubmissions: langAcc,
      accuracyPct: langSubs.length > 0 ? Math.round((langAcc / langSubs.length) * 100) : null,
      topicsLearnDone: progRecords.filter((r) => r.learnCompleted).length,
      topicsMastered: progRecords.filter((r) => r.masterPassed).length,
      totalTopics: langTopics.length,
    };
  });

  // Difficulty breakdown
  const difficultyStats: Record<Difficulty, { solved: number; total: number }> = {
    Easy: {
      solved: publishedProblems.filter((p) => p.difficulty === 'Easy' && isProblemSolved(p)).length,
      total: publishedProblems.filter((p) => p.difficulty === 'Easy').length,
    },
    Medium: {
      solved: publishedProblems.filter((p) => p.difficulty === 'Medium' && isProblemSolved(p)).length,
      total: publishedProblems.filter((p) => p.difficulty === 'Medium').length,
    },
    Hard: {
      solved: publishedProblems.filter((p) => p.difficulty === 'Hard' && isProblemSolved(p)).length,
      total: publishedProblems.filter((p) => p.difficulty === 'Hard').length,
    },
  };

  // Topic-level metrics helper
  const buildTopicStat = (
    section: 'programming' | 'dsa',
    topicName: string,
    matchingProblems: Problem[],
    language?: Language
  ): TopicSkillStat => {
    const solved = matchingProblems.filter(isProblemSolved).length;
    const matchingProblemIds = new Set(
      matchingProblems.flatMap((p) => [p.id, p.problemId || ''].filter(Boolean))
    );
    const topicSubs = submissions.filter(
      (s) => matchingProblemIds.has(s.problemId) || matchingProblemIds.has(s.problemKey)
    );
    const accepted = topicSubs.filter((s) => s.status === 'Accepted').length;
    const accuracyPct =
      topicSubs.length > 0 ? Math.round((accepted / topicSubs.length) * 100) : null;

    const tp = topicProgress.find(
      (rec) =>
        rec.section === section &&
        rec.topic.toLowerCase() === topicName.toLowerCase() &&
        (section === 'dsa' || rec.language === language)
    );

    const masterBestScore = tp?.masterBestScore ?? 0;
    const masterPassed = tp?.masterPassed ?? false;
    const learnCompleted = tp?.learnCompleted ?? false;

    let status: TopicSkillStat['status'] = 'unstarted';
    const hasTopicActivity =
      solved > 0 || topicSubs.length > 0 || learnCompleted || masterBestScore > 0;
    if (hasTopicActivity) {
      if (
        (accuracyPct !== null && accuracyPct < 60) ||
        (masterBestScore > 0 && masterBestScore < masteryThreshold)
      ) {
        status = 'weak';
      } else if (masterPassed || (accuracyPct !== null && accuracyPct >= 75 && solved > 0)) {
        status = 'strong';
      } else {
        status = 'developing';
      }
    }

    return {
      section,
      language,
      topic: topicName,
      solved,
      totalProblems: matchingProblems.length,
      submissions: topicSubs.length,
      accepted,
      accuracyPct,
      learnCompleted,
      masterBestScore,
      masterPassed,
      status,
    };
  };

  const programmingTopics: TopicSkillStat[] = [];
  LANGUAGES.forEach((lang) => {
    const langProbs = programmingProblems.filter((p) => p.language === lang);
    getLanguageTopics(lang).forEach((lt) => {
      const matching = langProbs.filter((p) =>
        matchesTopic(p.topics && p.topics.length > 0 ? p.topics : [p.topic], lt.name)
      );
      const stat = buildTopicStat('programming', lt.name, matching, lang);
      if (stat.totalProblems > 0 || stat.learnCompleted || stat.masterBestScore > 0) {
        programmingTopics.push(stat);
      }
    });
  });

  const dsaTopics: TopicSkillStat[] = getDsaTopicsList().map((dt) => {
    const matching = dsaProblems.filter((p) =>
      matchesTopic(p.topics && p.topics.length > 0 ? p.topics : [p.topic], dt.name)
    );
    return buildTopicStat('dsa', dt.name, matching);
  });

  const allTopicStats = [...programmingTopics, ...dsaTopics];
  const strongTopics = allTopicStats.filter((t) => t.status === 'strong');
  const weakTopics = allTopicStats.filter((t) => t.status === 'weak');

  const progSolved = programmingProblems.filter(isProblemSolved).length;
  const progSubs = submissions.filter((s) => {
    const p = problemById.get(s.problemId) || problemById.get(s.problemKey);
    return p?.contentType === 'programming';
  });
  const progAcc = progSubs.filter((s) => s.status === 'Accepted').length;

  const dsaSolved = dsaProblems.filter(isProblemSolved).length;
  const dsaSubs = submissions.filter((s) => {
    const p = problemById.get(s.problemId) || problemById.get(s.problemKey);
    return p ? p.contentType !== 'programming' : true;
  });
  const dsaAcc = dsaSubs.filter((s) => s.status === 'Accepted').length;

  const hasActivity =
    submissions.length > 0 ||
    solvedIds.length > 0 ||
    topicProgress.some((t) => t.learnCompleted || t.masterBestScore > 0) ||
    attempts.length > 0;

  let recommendedNextStep: RecommendedNextStep;
  if (!hasActivity) {
    recommendedNextStep = {
      title: 'Start with Language Foundations & Visual Code Lab',
      reason:
        'You have not recorded any coding submissions or topic assessments yet. Begin with Stage 1 (Learn) in your preferred language or trace a Visual Code Lab example.',
      actionLabel: 'Open 5 Language Tracks',
      targetScreen: 'languages',
    };
  } else if (weakTopics.length > 0) {
    const weakest = weakTopics[0];
    recommendedNextStep = {
      title: `Strengthen ${weakest.topic}${weakest.language ? ` (${weakest.language.toUpperCase()})` : ''}`,
      reason:
        weakest.accuracyPct !== null
          ? `Your submission accuracy in ${weakest.topic} is ${weakest.accuracyPct}%, or your assessment score (${weakest.masterBestScore}%) is below the ${masteryThreshold}% mastery goal.`
          : `Recent assessment results flagged ${weakest.topic} for targeted revision.`,
      actionLabel: 'Launch Smart Revision',
      targetScreen: 'smart_revision',
      targetLanguage: weakest.language,
      targetTopic: weakest.topic,
    };
  } else if (progSolved === 0 && programmingProblems.length > 0) {
    recommendedNextStep = {
      title: 'Complete a Programming Track Lesson & Problem',
      reason: 'All your progress so far is in DSA—balance your core syntax speed in one of the 5 language tracks.',
      actionLabel: 'Explore Programming Tracks',
      targetScreen: 'languages',
    };
  } else {
    const nextDsa = dsaTopics.find((t) => !t.masterPassed && t.totalProblems > 0) || dsaTopics[0];
    recommendedNextStep = {
      title: `Advance to ${nextDsa?.topic || 'Arrays'} Mastery`,
      reason: `Keep momentum going by completing Learn → Practise → Master for ${nextDsa?.topic || 'Arrays'}.`,
      actionLabel: `Open ${nextDsa?.topic || 'DSA'} Track`,
      targetScreen: 'dsa_questions',
      targetTopic: nextDsa?.topic,
    };
  }

  return {
    hasActivity,
    totalSubmissions: submissions.length,
    overallAccuracyPct,
    recentImprovementDeltaPct,
    assessmentAveragePct,
    recentAttempts: attempts.slice(0, 8),
    masteryThreshold,
    programmingSummary: {
      solved: progSolved,
      total: programmingProblems.length,
      submissions: progSubs.length,
      accuracyPct: progSubs.length > 0 ? Math.round((progAcc / progSubs.length) * 100) : null,
      learnCompleted: topicProgress.filter((t) => t.section === 'programming' && t.learnCompleted).length,
      masterPassed: topicProgress.filter((t) => t.section === 'programming' && t.masterPassed).length,
    },
    dsaSummary: {
      solved: dsaSolved,
      total: dsaProblems.length,
      submissions: dsaSubs.length,
      accuracyPct: dsaSubs.length > 0 ? Math.round((dsaAcc / dsaSubs.length) * 100) : null,
      learnCompleted: topicProgress.filter((t) => t.section === 'dsa' && t.learnCompleted).length,
      masterPassed: topicProgress.filter((t) => t.section === 'dsa' && t.masterPassed).length,
    },
    languageStats,
    difficultyStats,
    programmingTopics,
    dsaTopics,
    strongTopics,
    weakTopics,
    recommendedNextStep,
  };
}

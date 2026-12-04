import { AchievementBadge, Problem, UserProfile } from '../types';
import { ExtendedSubmission } from '../services/submissionsService';

export function computeAchievements(
  user: UserProfile,
  submissions: ExtendedSubmission[],
  problems: Problem[]
): AchievementBadge[] {
  const solvedSet = new Set(user.solvedProblemIds);
  const problemById = new Map(problems.map((p) => [p.id, p]));

  let graphTreeSolved = 0;
  let dpSolved = 0;
  solvedSet.forEach((id) => {
    const p = problemById.get(id);
    if (!p) return;
    const topics = (p.topics && p.topics.length > 0 ? p.topics : [p.topic]).map((t) =>
      t.toLowerCase()
    );
    if (topics.some((t) => t.includes('graph') || t.includes('tree'))) {
      graphTreeSolved += 1;
    }
    if (topics.some((t) => t.includes('dynamic programming') || t === 'dp')) {
      dpSolved += 1;
    }
  });

  const uniqueLanguages = new Set(submissions.map((s) => s.language)).size;
  const todayLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return [
    {
      id: 'ach-1',
      title: 'First Blood',
      description: 'Solve your very first coding problem on DsaHack.',
      category: 'solved',
      icon: 'code',
      unlocked: user.solvedCount >= 1,
      progress: Math.min(1, user.solvedCount),
      maxProgress: 1,
      rewardXp: 50,
      dateUnlocked: user.solvedCount >= 1 ? todayLabel : undefined,
    },
    {
      id: 'ach-2',
      title: 'Steady Rhythm (3-Day Streak)',
      description: 'Practice coding across 3 consecutive days.',
      category: 'streak',
      icon: 'flame',
      unlocked: user.maxStreak >= 3,
      progress: Math.min(3, user.maxStreak),
      maxProgress: 3,
      rewardXp: 100,
      dateUnlocked: user.maxStreak >= 3 ? todayLabel : undefined,
    },
    {
      id: 'ach-3',
      title: 'Firekeeper (10-Day Streak)',
      description: 'Maintain an unbroken practice streak for 10 consecutive days.',
      category: 'streak',
      icon: 'flame',
      unlocked: user.maxStreak >= 10,
      progress: Math.min(10, user.maxStreak),
      maxProgress: 10,
      rewardXp: 200,
      dateUnlocked: user.maxStreak >= 10 ? todayLabel : undefined,
    },
    {
      id: 'ach-4',
      title: 'Century Club (100 Solved)',
      description: 'Conquer 100 unique programming and DSA problems.',
      category: 'solved',
      icon: 'award',
      unlocked: user.solvedCount >= 100,
      progress: Math.min(100, user.solvedCount),
      maxProgress: 100,
      rewardXp: 500,
      dateUnlocked: user.solvedCount >= 100 ? todayLabel : undefined,
    },
    {
      id: 'ach-5',
      title: 'Graph Gladiator',
      description: 'Solve 15 Graph & Tree problems with DFS/BFS traversals.',
      category: 'topic',
      icon: 'network',
      unlocked: graphTreeSolved >= 15,
      progress: Math.min(15, graphTreeSolved),
      maxProgress: 15,
      rewardXp: 300,
      dateUnlocked: graphTreeSolved >= 15 ? todayLabel : undefined,
    },
    {
      id: 'ach-6',
      title: 'DP Alchemist',
      description: 'Solve 20 Dynamic Programming challenges with optimal states.',
      category: 'topic',
      icon: 'cpu',
      unlocked: dpSolved >= 20,
      progress: Math.min(20, dpSolved),
      maxProgress: 20,
      rewardXp: 400,
      dateUnlocked: dpSolved >= 20 ? todayLabel : undefined,
    },
    {
      id: 'ach-7',
      title: 'Polyglot Explorer',
      description: 'Record code submissions in at least 3 different languages.',
      category: 'special',
      icon: 'zap',
      unlocked: uniqueLanguages >= 3,
      progress: Math.min(3, uniqueLanguages),
      maxProgress: 3,
      rewardXp: 150,
      dateUnlocked: uniqueLanguages >= 3 ? todayLabel : undefined,
    },
    {
      id: 'ach-8',
      title: 'Dedicated Learner (500 XP)',
      description: 'Reach 500 cumulative XP points through solved challenges.',
      category: 'special',
      icon: 'trophy',
      unlocked: user.xp >= 500,
      progress: Math.min(500, user.xp),
      maxProgress: 500,
      rewardXp: 150,
      dateUnlocked: user.xp >= 500 ? todayLabel : undefined,
    },
  ];
}

export type ContentType = 'dsa' | 'programming' | 'language';

export type ProgrammingLevel = 'Basic' | 'Intermediate' | 'Advanced';

export type Language = 'java' | 'python' | 'javascript' | 'cpp' | 'c';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type TopicName =
  | 'Arrays'
  | 'Strings'
  | 'Two Pointers'
  | 'Sliding Window'
  | 'Linked List'
  | 'Linked Lists'
  | 'Stack'
  | 'Stacks'
  | 'Queue'
  | 'Queues'
  | 'Hashing'
  | 'Binary Search'
  | 'Sorting'
  | 'Recursion'
  | 'Backtracking'
  | 'Trees'
  | 'Binary Search Trees'
  | 'Heaps'
  | 'Graphs'
  | 'Greedy'
  | 'Greedy Algorithms'
  | 'Dynamic Programming'
  | 'Trie'
  | 'Tries'
  | 'Bit Manipulation';

export interface LanguageTopic {
  id: string;
  language: Language;
  name: string;
  level: ProgrammingLevel;
  description?: string;
  order: number;
}

export interface DsaTopicMeta {
  id: string;
  name: string;
  description: string;
  order: number;
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCase {
  input: string;
  expectedOutput: string;
}

export type ExecutionMode = 'stdin' | 'function';

export interface Problem {
  id: string;
  problemId?: string;
  contentType?: ContentType; // 'dsa' (algorithmic) | 'programming' (language-specific)
  language?: Language;      // Required for programming questions: 'java' | 'python' | 'javascript' | 'cpp' | 'c'
  level?: ProgrammingLevel; // 'Basic' | 'Intermediate' | 'Advanced'
  executionMode?: ExecutionMode; // 'stdin' (standard input/output) | 'function' (LeetCode-style function harness)
  functionName?: string;         // Target function/method name for function-based DSA questions
  number: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  topic: TopicName | string;
  topics?: string[];
  languageTags: Language[];
  acceptance: string;
  description: string;
  inputFormat?: string;
  outputFormat?: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  starterCode: Record<Language, string>;
  testCases: TestCase[];
  companyTags: string[];
  isDaily?: boolean;
  isPublished?: boolean;
  hiddenTestCases?: TestCase[];
}

export interface Submission {
  id: string;
  problemId: string;
  problemTitle: string;
  language: Language;
  status: 'Accepted' | 'Wrong Answer' | 'Time Limit Exceeded' | 'Runtime Error';
  runtime: string;
  memory: string;
  timestamp: string;
  code: string;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'student' | 'admin';
  isDemo?: boolean;
  avatar: string;
  bio: string;
  college?: string;
  joinedDate: string;
  streak: number;
  maxStreak: number;
  xp: number;
  level: number;
  rating: number;
  solvedCount: number;
  solvedByDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  totalSubmissions: number;
  accuracy: number;
  solvedProblemIds: string[];
  bookmarkedProblemIds: string[];
  wrongAnswerIds: string[];
}

export interface Contest {
  id: string;
  title: string;
  number: number;
  status: 'upcoming' | 'active' | 'past';
  startTime: string;
  duration: string;
  problemsCount: number;
  participantsCount: number;
  prizeXp: number;
  registered: boolean;
  themeColor: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'streak' | 'solved' | 'topic' | 'special';
  icon: string;
  unlocked: boolean;
  progress: number;
  maxProgress: number;
  rewardXp: number;
  dateUnlocked?: string;
}

export interface PersonalNote {
  id: string;
  problemId: string;
  problemTitle: string;
  topic: TopicName | string;
  content: string;
  isGotcha: boolean;
  lastUpdated: string;
  tags: string[];
}

export type ScreenId =
  | 'landing'
  | 'login'
  | 'signup'
  | 'forgot_password'
  | 'dashboard'
  | 'programming'
  | 'languages'
  | 'language_practice'
  | 'dsa_topics'
  | 'dsa_questions'
  | 'problem_detail'
  | 'ai_mentor'
  | 'daily_challenge'
  | 'contests'
  | 'leaderboard'
  | 'profile'
  | 'achievements'
  | 'notes'
  | 'settings'
  | 'visual_lab'
  | 'playground'
  | 'skill_map'
  | 'smart_revision';

// ==================== LEARN -> PRACTISE -> MASTER ====================

export interface KnowledgeCheck {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag?: string;
}

export interface LessonCodeExample {
  title: string;
  code: string;
  output: string;
  walkthrough: string[];
}

export interface TopicLesson {
  id: string;
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  level?: ProgrammingLevel;
  title: string;
  summary: string;
  explanation: string;
  syntaxRules: string[];
  codeExamples: LessonCodeExample[];
  analogy: string;
  commonMistakes: string[];
  knowledgeChecks: KnowledgeCheck[];
  isPublished?: boolean;
}

export interface TopicAssessment {
  id: string;
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  title: string;
  masteryThreshold: number;
  questions: KnowledgeCheck[];
  isPublished?: boolean;
}

export interface TopicLearningProgress {
  progressKey: string;
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  learnCompleted: boolean;
  completedCheckIds: string[];
  masterBestScore: number;
  masterPassed: boolean;
  lastPracticedAt: string;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  scorePct: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  weakConcepts: string[];
  timestamp: string;
}

// ==================== VISUAL CODE LAB ====================

export type VisualConceptCategory =
  | 'variables'
  | 'conditionals'
  | 'loops'
  | 'arrays'
  | 'sorting'
  | 'searching'
  | 'recursion'
  | 'stack'
  | 'queue';

export interface VisualCallFrame {
  fnName: string;
  args: Record<string, string>;
  depth: number;
  returnVal?: string;
}

export interface VisualTraceStep {
  stepNumber: number;
  lineNumber: number;
  lineText: string;
  explanation: string;
  status: 'Running' | 'Comparing' | 'Swapping' | 'Returning' | 'Complete';
  variables: Record<string, string>;
  changedVars: string[];
  arrayState?: {
    name: string;
    values: (number | string)[];
    activeIndices: number[];
    compareIndices?: number[];
    swappedIndices?: number[];
    sortedIndices?: number[];
    pointers?: Record<string, number>;
  };
  stackState?: (number | string)[];
  queueState?: (number | string)[];
  callStack: VisualCallFrame[];
  stdout: string;
}

export interface VisualLabPreset {
  id: string;
  category: VisualConceptCategory;
  title: string;
  subtitle: string;
  language: Language;
  code: string;
  defaultParams: Record<string, string>;
  paramLabels: Record<string, string>;
  isPublished?: boolean;
}

// ==================== MULTI-LANGUAGE PLAYGROUND ====================

export interface PlaygroundConcept {
  id: string;
  slug: string;
  title: string;
  description: string;
  sampleInput: string;
  expectedOutput: string;
  codes: Record<Language, string>;
  differenceNotes: Record<Language, string>;
  isPublished?: boolean;
}

// ==================== MISTAKE DETECTIVE ====================

export type HelpLevel = 1 | 2 | 3 | 4;

export interface MistakeAnalysis {
  helpLevel: HelpLevel;
  errorExplanation: string;
  likelyReason: string;
  conceptInvolved: string;
  edgeCaseMissed: string;
  progressiveHint: string;
  recommendedRevision: string;
  similarPracticeTopic: string;
}

// ==================== SMART REVISION SYSTEM ====================

export type RevisionReasonType =
  | 'wrong_answer'
  | 'repeated_mistake'
  | 'weak_topic'
  | 'stale_topic'
  | 'below_mastery';

export type RevisionActionType =
  | 'revise_concept'
  | 'retry_question'
  | 'take_quiz'
  | 'solve_similar';

export interface SmartRevisionItem {
  id: string;
  itemKey: string;
  section: 'programming' | 'dsa';
  language?: Language;
  topic: string;
  problemId?: string;
  problemTitle?: string;
  reasonType: RevisionReasonType;
  reasonDetail: string;
  recommendedAction: RevisionActionType;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'resolved';
  preAccuracy?: number;
  postAccuracy?: number;
  resolvedAt?: string;
  flaggedAt: string;
}


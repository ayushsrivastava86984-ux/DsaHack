import React, { useEffect, useState } from 'react';
import {
  KnowledgeCheck,
  Language,
  PlaygroundConcept,
  ProgrammingLevel,
  TopicAssessment,
  TopicLesson,
  VisualConceptCategory,
  VisualLabPreset,
} from '../types';
import {
  deleteAdminAssessment,
  deleteAdminLesson,
  getAllAdminLessons,
  getCustomAssessments,
  getMasteryThreshold,
  saveAdminAssessment,
  saveAdminLesson,
  setMasteryThreshold,
} from '../services/learningProgressService';
import {
  deleteAdminVisualPreset,
  getAllVisualPresetsAdmin,
  saveAdminVisualPreset,
  VISUAL_CATEGORIES,
} from '../data/visualLabData';
import {
  deleteAdminPlaygroundConcept,
  getAllPlaygroundConceptsAdmin,
  saveAdminPlaygroundConcept,
} from '../data/playgroundData';
import {
  BookOpen,
  ClipboardCheck,
  Eye,
  EyeOff,
  FlaskConical,
  GitCompare,
  Layers,
  Plus,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';

interface AdminContentStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'lessons' | 'assessments' | 'visual_lab' | 'playground';
  onContentChanged?: () => void;
}

const LANGUAGES: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export const AdminContentStudioModal: React.FC<AdminContentStudioModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'lessons',
  onContentChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'lessons' | 'assessments' | 'visual_lab' | 'playground'>(
    initialTab
  );
  const [notice, setNotice] = useState<string | null>(null);

  // Lessons state
  const [lessons, setLessons] = useState<TopicLesson[]>([]);
  const [lessonSection, setLessonSection] = useState<'programming' | 'dsa'>('programming');
  const [lessonLang, setLessonLang] = useState<Language>('python');
  const [lessonTopic, setLessonTopic] = useState('Arrays');
  const [lessonLevel, setLessonLevel] = useState<ProgrammingLevel>('Basic');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonExplanation, setLessonExplanation] = useState('');
  const [lessonAnalogy, setLessonAnalogy] = useState('');
  const [lessonMistakesRaw, setLessonMistakesRaw] = useState('');

  // Assessments & Mastery Threshold state
  const [threshold, setThreshold] = useState<number>(70);
  const [assessments, setAssessments] = useState<TopicAssessment[]>([]);
  const [assessSection, setAssessSection] = useState<'programming' | 'dsa'>('programming');
  const [assessLang, setAssessLang] = useState<Language>('python');
  const [assessTopic, setAssessTopic] = useState('Arrays');
  const [assessTitle, setAssessTitle] = useState('');
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizOptA, setQuizOptA] = useState('');
  const [quizOptB, setQuizOptB] = useState('');
  const [quizOptC, setQuizOptC] = useState('');
  const [quizOptD, setQuizOptD] = useState('');
  const [quizCorrectIdx, setQuizCorrectIdx] = useState<number>(0);
  const [quizExplanation, setQuizExplanation] = useState('');

  // Visual Lab state
  const [visualPresets, setVisualPresets] = useState<VisualLabPreset[]>([]);
  const [visCategory, setVisCategory] = useState<VisualConceptCategory>('loops');
  const [visTitle, setVisTitle] = useState('');
  const [visSubtitle, setVisSubtitle] = useState('');
  const [visLang, setVisLang] = useState<Language>('python');
  const [visCode, setVisCode] = useState('');

  // Playground state
  const [pgConcepts, setPgConcepts] = useState<PlaygroundConcept[]>([]);
  const [pgTitle, setPgTitle] = useState('');
  const [pgDesc, setPgDesc] = useState('');
  const [pgJava, setPgJava] = useState('');
  const [pgPython, setPgPython] = useState('');
  const [pgC, setPgC] = useState('');
  const [pgCpp, setPgCpp] = useState('');
  const [pgJs, setPgJs] = useState('');

  const refreshAll = () => {
    setLessons(getAllAdminLessons());
    setAssessments(getCustomAssessments());
    setThreshold(getMasteryThreshold());
    setVisualPresets(getAllVisualPresetsAdmin());
    setPgConcepts(getAllPlaygroundConceptsAdmin());
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      refreshAll();
      setNotice(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const flash = (msg: string) => {
    setNotice(msg);
    onContentChanged?.();
    setTimeout(() => setNotice(null), 2500);
  };

  const handleCreateLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !lessonTopic.trim()) return;
    const id = `lesson-custom-${Date.now()}`;
    const newLesson: TopicLesson = {
      id,
      section: lessonSection,
      language: lessonSection === 'programming' ? lessonLang : undefined,
      topic: lessonTopic.trim(),
      level: lessonSection === 'programming' ? lessonLevel : undefined,
      title: lessonTitle.trim(),
      summary: lessonSummary.trim() || `Core concepts for ${lessonTopic.trim()}.`,
      explanation: lessonExplanation.trim() || `Detailed guide for ${lessonTopic.trim()}.`,
      syntaxRules: [],
      codeExamples: [],
      analogy: lessonAnalogy.trim() || 'Think of it as a step-by-step recipe.',
      commonMistakes: lessonMistakesRaw
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      knowledgeChecks: [],
      isPublished: true,
    };
    saveAdminLesson(newLesson);
    setLessons(getAllAdminLessons());
    setLessonTitle('');
    setLessonSummary('');
    setLessonExplanation('');
    setLessonAnalogy('');
    setLessonMistakesRaw('');
    flash(`Saved lesson "${newLesson.title}".`);
  };

  const handleToggleLessonPublish = (lesson: TopicLesson) => {
    saveAdminLesson({ ...lesson, isPublished: lesson.isPublished === false });
    setLessons(getAllAdminLessons());
    flash(`${lesson.isPublished === false ? 'Published' : 'Unpublished'} "${lesson.title}".`);
  };

  const handleSaveThreshold = () => {
    const saved = setMasteryThreshold(threshold);
    setThreshold(saved);
    flash(`Mastery pass threshold set to ${saved}%.`);
  };

  const handleCreateAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessTitle.trim() || !quizQuestion.trim() || !quizOptA.trim() || !quizOptB.trim()) return;
    const options = [quizOptA, quizOptB, quizOptC, quizOptD].map((s) => s.trim()).filter(Boolean);
    const check: KnowledgeCheck = {
      id: `q-${Date.now()}`,
      question: quizQuestion.trim(),
      options,
      correctIndex: Math.min(quizCorrectIdx, options.length - 1),
      explanation: quizExplanation.trim() || 'Review the topic lesson to verify this rule.',
      conceptTag: assessTopic.trim(),
    };
    const newAssessment: TopicAssessment = {
      id: `assess-custom-${Date.now()}`,
      section: assessSection,
      language: assessSection === 'programming' ? assessLang : undefined,
      topic: assessTopic.trim(),
      title: assessTitle.trim(),
      masteryThreshold: threshold,
      questions: [check],
      isPublished: true,
    };
    setAssessments(saveAdminAssessment(newAssessment));
    setAssessTitle('');
    setQuizQuestion('');
    setQuizOptA('');
    setQuizOptB('');
    setQuizOptC('');
    setQuizOptD('');
    setQuizExplanation('');
    flash(`Created assessment "${newAssessment.title}".`);
  };

  const handleCreateVisualPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visTitle.trim() || !visCode.trim()) return;
    const preset: VisualLabPreset = {
      id: `vis-custom-${Date.now()}`,
      category: visCategory,
      title: visTitle.trim(),
      subtitle: visSubtitle.trim() || 'Custom interactive visual preset.',
      language: visLang,
      code: visCode,
      defaultParams: {},
      paramLabels: {},
      isPublished: true,
    };
    saveAdminVisualPreset(preset);
    setVisualPresets(getAllVisualPresetsAdmin());
    setVisTitle('');
    setVisSubtitle('');
    setVisCode('');
    flash(`Added Visual Lab preset "${preset.title}".`);
  };

  const handleCreatePlaygroundConcept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pgTitle.trim()) return;
    const slug = pgTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const concept: PlaygroundConcept = {
      id: `pg-custom-${Date.now()}`,
      slug: slug || `concept-${Date.now()}`,
      title: pgTitle.trim(),
      description: pgDesc.trim() || 'Compare syntax across all 5 languages.',
      sampleInput: '',
      expectedOutput: '',
      codes: {
        java: pgJava || '// Java implementation',
        python: pgPython || '# Python implementation',
        c: pgC || '// C implementation',
        cpp: pgCpp || '// C++ implementation',
        javascript: pgJs || '// JavaScript implementation',
      },
      differenceNotes: {
        java: 'Static types with explicit class entry point.',
        python: 'Concise indentation-based syntax.',
        c: 'Procedural headers and manual memory control.',
        cpp: 'STL containers and stream I/O.',
        javascript: 'Dynamic scripting with Node.js output.',
      },
      isPublished: true,
    };
    saveAdminPlaygroundConcept(concept);
    setPgConcepts(getAllPlaygroundConceptsAdmin());
    setPgTitle('');
    setPgDesc('');
    setPgJava('');
    setPgPython('');
    setPgC('');
    setPgCpp('');
    setPgJs('');
    flash(`Added Playground concept "${concept.title}".`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-studio-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl bg-white dark:bg-[#1e1e1e] rounded-2xl neo-border neo-shadow p-4 sm:p-6 my-4 sm:my-6 text-[#171717] dark:text-white space-y-5 max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b-2 border-[#171717] dark:border-[#383838]">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F4A6C1] text-[#171717] text-[10px] font-mono font-bold neo-border-sm">
              <Layers className="w-3 h-3" aria-hidden="true" />
              <span>Admin Content Studio</span>
            </div>
            <h2 id="content-studio-title" className="text-lg sm:text-2xl font-black">
              Manage Lessons, Assessments, Visual Lab &amp; Playground
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Publish or update learning tracks and configure the mastery threshold while keeping Programming and DSA strictly independent.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2c2c2c] shrink-0"
            aria-label="Close Studio"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
          </button>
        </div>

        {/* Studio Tabs */}
        <div role="tablist" aria-label="Content studio sections" className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-extrabold">
          {[
            { id: 'lessons' as const, label: 'Lessons', icon: BookOpen },
            { id: 'assessments' as const, label: 'Quizzes & Mastery', icon: ClipboardCheck },
            { id: 'visual_lab' as const, label: 'Visual Lab', icon: FlaskConical },
            { id: 'playground' as const, label: 'Playground', icon: GitCompare },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`p-2.5 rounded-xl neo-border-sm flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#171717] text-white'
                    : 'bg-[#FFF4E6] dark:bg-[#262626] text-[#171717] dark:text-gray-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {notice && (
          <div role="status" aria-live="polite" className="p-2.5 rounded-xl bg-[#D8EEDC] text-emerald-950 neo-border-sm text-xs font-bold">
            {notice}
          </div>
        )}

        {/* TAB 1: LESSONS */}
        {activeTab === 'lessons' && (
          <div role="tabpanel" aria-label="Lessons" className="space-y-4">
            <form
              onSubmit={handleCreateLesson}
              className="p-4 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#252525] neo-border-sm space-y-3 text-xs"
            >
              <div className="font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Add Custom Learn-Stage Lesson
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select
                  value={lessonSection}
                  onChange={(e) => setLessonSection(e.target.value as 'programming' | 'dsa')}
                  aria-label="Lesson section"
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                >
                  <option value="programming">Programming</option>
                  <option value="dsa">DSA Academy</option>
                </select>
                {lessonSection === 'programming' && (
                  <select
                    value={lessonLang}
                    onChange={(e) => setLessonLang(e.target.value as Language)}
                    aria-label="Lesson language"
                    className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l.toUpperCase()}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={lessonTopic}
                  onChange={(e) => setLessonTopic(e.target.value)}
                  aria-label="Lesson topic"
                  placeholder="Topic (e.g. Arrays)"
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  required
                />
                {lessonSection === 'programming' && (
                  <select
                    value={lessonLevel}
                    onChange={(e) => setLessonLevel(e.target.value as ProgrammingLevel)}
                    aria-label="Lesson difficulty level"
                    className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  >
                    <option value="Basic">Basic</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                )}
              </div>
              <input
                type="text"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                aria-label="Lesson title"
                placeholder="Lesson title..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                required
              />
              <input
                type="text"
                value={lessonSummary}
                onChange={(e) => setLessonSummary(e.target.value)}
                aria-label="Lesson summary"
                placeholder="One-sentence summary..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
              />
              <textarea
                value={lessonExplanation}
                onChange={(e) => setLessonExplanation(e.target.value)}
                rows={2}
                aria-label="Lesson explanation"
                placeholder="Beginner-friendly concept explanation..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={lessonAnalogy}
                  onChange={(e) => setLessonAnalogy(e.target.value)}
                  aria-label="Real-world analogy"
                  placeholder="Real-world analogy..."
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                />
                <input
                  type="text"
                  value={lessonMistakesRaw}
                  onChange={(e) => setLessonMistakesRaw(e.target.value)}
                  aria-label="Common beginner mistakes"
                  placeholder="Common mistake note..."
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-black flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Lesson</span>
              </button>
            </form>

            <div className="rounded-xl neo-border-sm divide-y divide-gray-200 dark:divide-gray-800 max-h-60 overflow-y-auto">
              {lessons.map((l) => (
                <div
                  key={l.id}
                  className="p-3 bg-white dark:bg-[#1a1a1a] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold truncate">{l.title}</div>
                    <div className="text-[11px] text-gray-600 dark:text-gray-400">
                      {l.section.toUpperCase()}
                      {l.language ? ` · ${l.language.toUpperCase()}` : ''} · {l.topic}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleLessonPublish(l)}
                      aria-label={`${l.isPublished === false ? 'Publish' : 'Hide'} ${l.title}`}
                      className={`px-2 py-1 rounded neo-border-sm font-bold flex items-center gap-1 ${
                        l.isPublished === false ? 'bg-gray-200 text-gray-800' : 'bg-[#D8EEDC] text-[#171717]'
                      }`}
                    >
                      {l.isPublished === false ? <EyeOff className="w-3 h-3" aria-hidden="true" /> : <Eye className="w-3 h-3" aria-hidden="true" />}
                      <span>{l.isPublished === false ? 'Hidden' : 'Published'}</span>
                    </button>
                    {l.id.startsWith('lesson-custom-') && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteAdminLesson(l.id);
                          setLessons(getAllAdminLessons());
                          flash('Deleted custom lesson.');
                        }}
                        aria-label={`Delete lesson ${l.title}`}
                        className="p-1.5 rounded bg-rose-100 text-rose-800"
                        title="Delete custom lesson"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: ASSESSMENTS & MASTERY THRESHOLD */}
        {activeTab === 'assessments' && (
          <div role="tabpanel" aria-label="Quizzes and Mastery" className="space-y-4">
            <div className="p-4 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-black flex items-center gap-1.5">
                  <Sliders className="w-4 h-4" aria-hidden="true" />
                  <span>Configurable Mastery Pass Threshold</span>
                </div>
                <p className="text-[11px] text-emerald-950/90">
                  Students must score at least this percentage on Stage 3 Master Quizzes to unlock Topic Mastery.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min={40}
                  max={100}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  aria-label="Mastery pass threshold percentage"
                  className="w-20 px-2.5 py-1.5 rounded-lg neo-border-sm bg-white font-mono font-black text-center"
                />
                <span className="font-bold">%</span>
                <button
                  type="button"
                  onClick={handleSaveThreshold}
                  className="px-3.5 py-1.5 rounded-lg bg-[#171717] text-white font-extrabold"
                >
                  Apply Goal
                </button>
              </div>
            </div>

            <form
              onSubmit={handleCreateAssessment}
              className="p-4 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#252525] neo-border-sm space-y-3 text-xs"
            >
              <div className="font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Add Custom Topic Mastery Quiz Question
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={assessSection}
                  onChange={(e) => setAssessSection(e.target.value as 'programming' | 'dsa')}
                  aria-label="Assessment section"
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                >
                  <option value="programming">Programming</option>
                  <option value="dsa">DSA Academy</option>
                </select>
                {assessSection === 'programming' && (
                  <select
                    value={assessLang}
                    onChange={(e) => setAssessLang(e.target.value as Language)}
                    aria-label="Assessment language"
                    className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l.toUpperCase()}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={assessTopic}
                  onChange={(e) => setAssessTopic(e.target.value)}
                  aria-label="Assessment topic"
                  placeholder="Topic (e.g. Arrays)"
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  required
                />
              </div>
              <input
                type="text"
                value={assessTitle}
                onChange={(e) => setAssessTitle(e.target.value)}
                aria-label="Assessment title"
                placeholder="Assessment Title..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                required
              />
              <input
                type="text"
                value={quizQuestion}
                onChange={(e) => setQuizQuestion(e.target.value)}
                aria-label="Multiple-choice question"
                placeholder="Multiple-choice question..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={quizOptA}
                  onChange={(e) => setQuizOptA(e.target.value)}
                  aria-label="Quiz option 1"
                  placeholder="Option 1"
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                  required
                />
                <input
                  type="text"
                  value={quizOptB}
                  onChange={(e) => setQuizOptB(e.target.value)}
                  aria-label="Quiz option 2"
                  placeholder="Option 2"
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                  required
                />
                <input
                  type="text"
                  value={quizOptC}
                  onChange={(e) => setQuizOptC(e.target.value)}
                  aria-label="Quiz option 3"
                  placeholder="Option 3 (optional)"
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                />
                <input
                  type="text"
                  value={quizOptD}
                  onChange={(e) => setQuizOptD(e.target.value)}
                  aria-label="Quiz option 4"
                  placeholder="Option 4 (optional)"
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={quizCorrectIdx}
                  onChange={(e) => setQuizCorrectIdx(Number(e.target.value))}
                  aria-label="Correct option index"
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                >
                  <option value={0}>Correct: Option 1</option>
                  <option value={1}>Correct: Option 2</option>
                  <option value={2}>Correct: Option 3</option>
                  <option value={3}>Correct: Option 4</option>
                </select>
                <input
                  type="text"
                  value={quizExplanation}
                  onChange={(e) => setQuizExplanation(e.target.value)}
                  aria-label="Answer explanation"
                  placeholder="Answer explanation..."
                  className="sm:col-span-2 px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm font-black flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create Quiz Assessment</span>
              </button>
            </form>

            {assessments.length > 0 && (
              <div className="rounded-xl neo-border-sm divide-y divide-gray-200 dark:divide-gray-800 max-h-44 overflow-y-auto">
                {assessments.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 bg-white dark:bg-[#1a1a1a] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold truncate">{a.title}</div>
                      <div className="text-[11px] text-gray-600 dark:text-gray-400">
                        {a.section.toUpperCase()} {a.language ? `(${a.language})` : ''} · {a.topic} ·{' '}
                        {a.questions.length} question(s)
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete assessment ${a.title}`}
                      onClick={() => {
                        setAssessments(deleteAdminAssessment(a.id));
                        flash('Removed custom assessment.');
                      }}
                      className="p-1.5 rounded bg-rose-100 text-rose-800 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: VISUAL LAB EXAMPLES */}
        {activeTab === 'visual_lab' && (
          <div role="tabpanel" aria-label="Visual Lab" className="space-y-4">
            <form
              onSubmit={handleCreateVisualPreset}
              className="p-4 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#252525] neo-border-sm space-y-3 text-xs"
            >
              <div className="font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Add Visual Code Lab Example
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={visCategory}
                  onChange={(e) => setVisCategory(e.target.value as VisualConceptCategory)}
                  aria-label="Visual preset category"
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                >
                  {VISUAL_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <select
                  value={visLang}
                  onChange={(e) => setVisLang(e.target.value as Language)}
                  aria-label="Visual preset language"
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l.toUpperCase()}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={visTitle}
                  onChange={(e) => setVisTitle(e.target.value)}
                  aria-label="Visual preset title"
                  placeholder="Preset title..."
                  className="px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  required
                />
              </div>
              <input
                type="text"
                value={visSubtitle}
                onChange={(e) => setVisSubtitle(e.target.value)}
                aria-label="Visual preset subtitle"
                placeholder="Short subtitle..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
              />
              <textarea
                value={visCode}
                onChange={(e) => setVisCode(e.target.value)}
                rows={4}
                aria-label="Visual preset code snippet"
                placeholder="Code snippet to display alongside tracer..."
                className="w-full px-3 py-2 rounded-lg neo-border-sm bg-[#171717] text-gray-200 font-mono"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm font-black flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Visual Example</span>
              </button>
            </form>

            <div className="rounded-xl neo-border-sm divide-y divide-gray-200 dark:divide-gray-800 max-h-52 overflow-y-auto">
              {visualPresets.map((p) => (
                <div
                  key={p.id}
                  className="p-3 bg-white dark:bg-[#1a1a1a] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold truncate">{p.title}</div>
                    <div className="text-[11px] text-gray-600 dark:text-gray-400">
                      {p.category.toUpperCase()} · {p.language.toUpperCase()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        saveAdminVisualPreset({ ...p, isPublished: p.isPublished === false });
                        setVisualPresets(getAllVisualPresetsAdmin());
                        flash('Updated preset visibility.');
                      }}
                      className={`px-2 py-1 rounded neo-border-sm font-bold ${
                        p.isPublished === false ? 'bg-gray-200 text-gray-800' : 'bg-[#D8EEDC] text-[#171717]'
                      }`}
                    >
                      {p.isPublished === false ? 'Hidden' : 'Published'}
                    </button>
                    {p.id.startsWith('vis-custom-') && (
                      <button
                        type="button"
                        aria-label={`Delete visual preset ${p.title}`}
                        onClick={() => {
                          deleteAdminVisualPreset(p.id);
                          setVisualPresets(getAllVisualPresetsAdmin());
                          flash('Deleted custom preset.');
                        }}
                        className="p-1.5 rounded bg-rose-100 text-rose-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: PLAYGROUND CONCEPTS */}
        {activeTab === 'playground' && (
          <div role="tabpanel" aria-label="Playground" className="space-y-4">
            <form
              onSubmit={handleCreatePlaygroundConcept}
              className="p-4 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#252525] neo-border-sm space-y-3 text-xs"
            >
              <div className="font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Add Multi-Language Playground Concept
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={pgTitle}
                  onChange={(e) => setPgTitle(e.target.value)}
                  aria-label="Playground concept title"
                  placeholder="Concept Title (e.g. Recursion Factorial)"
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] font-bold"
                  required
                />
                <input
                  type="text"
                  value={pgDesc}
                  onChange={(e) => setPgDesc(e.target.value)}
                  aria-label="Playground concept description"
                  placeholder="Short description..."
                  className="px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono">
                <textarea
                  value={pgJava}
                  onChange={(e) => setPgJava(e.target.value)}
                  rows={2}
                  aria-label="Java starter code"
                  placeholder="Java starter..."
                  className="px-2.5 py-1.5 rounded-lg neo-border-sm bg-[#171717] text-gray-200"
                />
                <textarea
                  value={pgPython}
                  onChange={(e) => setPgPython(e.target.value)}
                  rows={2}
                  aria-label="Python starter code"
                  placeholder="Python starter..."
                  className="px-2.5 py-1.5 rounded-lg neo-border-sm bg-[#171717] text-gray-200"
                />
                <textarea
                  value={pgC}
                  onChange={(e) => setPgC(e.target.value)}
                  rows={2}
                  aria-label="C starter code"
                  placeholder="C starter..."
                  className="px-2.5 py-1.5 rounded-lg neo-border-sm bg-[#171717] text-gray-200"
                />
                <textarea
                  value={pgCpp}
                  onChange={(e) => setPgCpp(e.target.value)}
                  rows={2}
                  aria-label="C++ starter code"
                  placeholder="C++ starter..."
                  className="px-2.5 py-1.5 rounded-lg neo-border-sm bg-[#171717] text-gray-200"
                />
              </div>
              <textarea
                value={pgJs}
                onChange={(e) => setPgJs(e.target.value)}
                rows={2}
                aria-label="JavaScript starter code"
                placeholder="JavaScript starter..."
                className="w-full px-2.5 py-1.5 rounded-lg neo-border-sm bg-[#171717] text-gray-200 font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-black flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Playground Concept</span>
              </button>
            </form>

            <div className="rounded-xl neo-border-sm divide-y divide-gray-200 dark:divide-gray-800 max-h-52 overflow-y-auto">
              {pgConcepts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 bg-white dark:bg-[#1a1a1a] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold truncate">{c.title}</div>
                    <div className="text-[11px] text-gray-600 dark:text-gray-400 truncate">{c.description}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        saveAdminPlaygroundConcept({ ...c, isPublished: c.isPublished === false });
                        setPgConcepts(getAllPlaygroundConceptsAdmin());
                        flash('Updated concept visibility.');
                      }}
                      className={`px-2 py-1 rounded neo-border-sm font-bold ${
                        c.isPublished === false ? 'bg-gray-200 text-gray-800' : 'bg-[#D8EEDC] text-[#171717]'
                      }`}
                    >
                      {c.isPublished === false ? 'Hidden' : 'Published'}
                    </button>
                    {c.id.startsWith('pg-custom-') && (
                      <button
                        type="button"
                        aria-label={`Delete playground concept ${c.title}`}
                        onClick={() => {
                          deleteAdminPlaygroundConcept(c.id);
                          setPgConcepts(getAllPlaygroundConceptsAdmin());
                          flash('Deleted custom concept.');
                        }}
                        className="p-1.5 rounded bg-rose-100 text-rose-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-gray-200 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-extrabold neo-border-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

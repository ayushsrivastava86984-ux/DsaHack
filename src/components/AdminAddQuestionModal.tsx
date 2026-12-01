import React, { useState, useEffect } from 'react';
import {
  Difficulty,
  Language,
  Problem,
  ProblemExample,
  ProgrammingLevel,
  TestCase,
} from '../types';
import { LANGUAGE_METADATA } from '../data/programmingData';
import { getDsaTopicsList, getLanguageTopics } from '../services/topicsService';
import {
  generateDefaultDsaStarterCode,
  generateDefaultProgrammingStarter,
  insertProblemToSupabase,
  saveProblemToLocalAdminStore,
} from '../services/problemsService';
import {
  X,
  Plus,
  Check,
  Copy,
  AlertCircle,
  CheckCircle2,
  Database,
  Save,
} from 'lucide-react';

interface AdminAddQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProblemAdded: (problem: Problem) => void;
  initialCategory?: 'dsa' | 'programming';
  initialLanguage?: Language;
  initialTopic?: string;
  initialLevel?: ProgrammingLevel;
  editingProblem?: Problem | null;
}

const LANG_PREFIX: Record<Language, string> = {
  java: 'JAVA',
  python: 'PY',
  c: 'C',
  cpp: 'CPP',
  javascript: 'JS',
};

const LANGUAGE_ORDER: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export const AdminAddQuestionModal: React.FC<AdminAddQuestionModalProps> = ({
  isOpen,
  onClose,
  onProblemAdded,
  initialCategory = 'programming',
  initialLanguage = 'java',
  initialTopic,
  initialLevel = 'Basic',
  editingProblem = null,
}) => {
  const [section, setSection] = useState<'programming' | 'dsa'>(initialCategory);
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [programmingTopic, setProgrammingTopic] = useState<string>('');
  const [level, setLevel] = useState<ProgrammingLevel>(initialLevel);
  const [dsaTopic, setDsaTopic] = useState<string>('Arrays');

  const [problemId, setProblemId] = useState('');
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [description, setDescription] = useState('');
  const [inputFormat, setInputFormat] = useState('');
  const [outputFormat, setOutputFormat] = useState('');
  const [constraintsText, setConstraintsText] = useState('1 <= n <= 10^5');

  const [exampleInput, setExampleInput] = useState('');
  const [exampleOutput, setExampleOutput] = useState('');
  const [exampleExplanation, setExampleExplanation] = useState('');
  const [hiddenTestsText, setHiddenTestsText] = useState('');
  const [hintsText, setHintsText] = useState('');

  const [starterTab, setStarterTab] = useState<Language>('java');
  const [starterMap, setStarterMap] = useState<Record<Language, string>>({
    java: '',
    python: '',
    c: '',
    cpp: '',
    javascript: '',
  });
  const [isPublished, setIsPublished] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [rlsBlockedInfo, setRlsBlockedInfo] = useState<{
    sql: string;
    json: string;
  } | null>(null);
  const [copiedType, setCopiedType] = useState<'sql' | 'json' | null>(null);

  const langTopics = getLanguageTopics(language);
  const dsaTopics = getDsaTopicsList();

  // Initialize fields when opening for Create vs Edit
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setRlsBlockedInfo(null);

    if (editingProblem) {
      const isProg = editingProblem.contentType === 'programming';
      const targetLang = editingProblem.language || initialLanguage || 'java';
      setSection(isProg ? 'programming' : 'dsa');
      setLanguage(targetLang);
      setStarterTab(targetLang);
      if (isProg) {
        setProgrammingTopic(editingProblem.topic || getLanguageTopics(targetLang)[0]?.name || 'Basics');
        setLevel(editingProblem.level || 'Basic');
      } else {
        setDsaTopic(editingProblem.topic || 'Arrays');
      }
      setProblemId(editingProblem.problemId || '');
      setTitle(editingProblem.title || '');
      setDifficulty(editingProblem.difficulty || 'Easy');
      setDescription(editingProblem.description || '');
      setInputFormat(editingProblem.inputFormat || '');
      setOutputFormat(editingProblem.outputFormat || '');
      setConstraintsText((editingProblem.constraints || []).join('\n'));
      setExampleInput(editingProblem.examples?.[0]?.input || '');
      setExampleOutput(editingProblem.examples?.[0]?.output || '');
      setExampleExplanation(editingProblem.examples?.[0]?.explanation || '');
      setHiddenTestsText(
        (editingProblem.hiddenTestCases || [])
          .map((tc) => `${tc.input} => ${tc.expectedOutput}`)
          .join('\n')
      );
      setHintsText((editingProblem.hints || []).join('\n'));
      setStarterMap({
        java: editingProblem.starterCode?.java || '',
        python: editingProblem.starterCode?.python || '',
        c: editingProblem.starterCode?.c || '',
        cpp: editingProblem.starterCode?.cpp || '',
        javascript: editingProblem.starterCode?.javascript || '',
      });
      setIsPublished(editingProblem.isPublished !== false);
      return;
    }

    // Create Mode defaults
    setSection(initialCategory);
    const lang = initialLanguage || 'java';
    setLanguage(lang);
    setStarterTab(lang);
    const topicsForLang = getLanguageTopics(lang);
    const firstTopic = initialTopic || topicsForLang[0]?.name || 'Basics';
    setProgrammingTopic(firstTopic);
    const matchedTopic = topicsForLang.find((t) => t.name === firstTopic);
    setLevel(initialLevel || matchedTopic?.level || 'Basic');
    setDsaTopic(initialTopic && initialCategory === 'dsa' ? initialTopic : 'Arrays');
    setProblemId(
      initialCategory === 'programming'
        ? `${LANG_PREFIX[lang]}-005`
        : 'ARR-026'
    );
    setTitle('');
    setDifficulty('Easy');
    setDescription('');
    setInputFormat('');
    setOutputFormat('');
    setConstraintsText('1 <= n <= 10^5');
    setExampleInput('');
    setExampleOutput('');
    setExampleExplanation('');
    setHiddenTestsText('');
    setHintsText('');
    setStarterMap({
      java: generateDefaultProgrammingStarter('New Problem', 'java'),
      python: generateDefaultProgrammingStarter('New Problem', 'python'),
      c: generateDefaultProgrammingStarter('New Problem', 'c'),
      cpp: generateDefaultProgrammingStarter('New Problem', 'cpp'),
      javascript: generateDefaultProgrammingStarter('New Problem', 'javascript'),
    });
    setIsPublished(true);
  }, [isOpen, editingProblem, initialCategory, initialLanguage, initialTopic, initialLevel]);

  // Keep programming topic list synchronized when switching language in Create mode
  const handleLanguageSwitch = (nextLang: Language) => {
    setLanguage(nextLang);
    setStarterTab(nextLang);
    const topics = getLanguageTopics(nextLang);
    if (!topics.some((t) => t.name === programmingTopic)) {
      setProgrammingTopic(topics[0]?.name || 'Basics');
      if (topics[0]) setLevel(topics[0].level);
    }
    if (!editingProblem && (!problemId || /^(JAVA|PY|C|CPP|JS)-/i.test(problemId))) {
      setProblemId(`${LANG_PREFIX[nextLang]}-005`);
    }
  };

  if (!isOpen) return null;

  const parseHiddenTests = (raw: string): TestCase[] => {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('=>');
        return {
          input: (parts[0] || '').trim(),
          expectedOutput: (parts[1] || '').trim(),
        };
      })
      .filter((tc) => tc.input || tc.expectedOutput);
  };

  const handleCopy = (text: string, type: 'sql' | 'json') => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setRlsBlockedInfo(null);

    if (!problemId.trim() || !title.trim() || !description.trim()) {
      setErrorMsg('Please fill in Problem ID, Title, and Description.');
      return;
    }

    const constraints = constraintsText
      .split('\n')
      .map((c) => c.trim())
      .filter(Boolean);

    const examples: ProblemExample[] = [
      {
        input: exampleInput.trim() || 'Sample input',
        output: exampleOutput.trim() || 'Sample output',
        explanation: exampleExplanation.trim() || undefined,
      },
    ];

    const hints = hintsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    const hiddenTestCases = parseHiddenTests(hiddenTestsText);

    setIsSubmitting(true);

    try {
      if (editingProblem) {
        const isProg = section === 'programming';
        const slug =
          title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || editingProblem.slug;

        const updated: Problem = {
          ...editingProblem,
          problemId: problemId.trim(),
          contentType: isProg ? 'programming' : 'dsa',
          language: isProg ? language : undefined,
          level: isProg ? level : undefined,
          title: title.trim(),
          slug,
          difficulty,
          topic: isProg ? programmingTopic : dsaTopic,
          topics: [isProg ? programmingTopic : dsaTopic],
          languageTags: isProg ? [language] : ['java', 'python', 'c', 'cpp', 'javascript'],
          description: description.trim(),
          inputFormat: inputFormat.trim() || undefined,
          outputFormat: outputFormat.trim() || undefined,
          examples,
          constraints: constraints.length > 0 ? constraints : ['No constraints specified.'],
          hints,
          starterCode: isProg
            ? {
                java: '',
                python: '',
                c: '',
                cpp: '',
                javascript: '',
                [language]: starterMap[language] || generateDefaultProgrammingStarter(title, language),
              }
            : {
                ...generateDefaultDsaStarterCode(title, slug),
                ...starterMap,
              },
          testCases: examples.map((ex) => ({ input: ex.input, expectedOutput: ex.output })),
          hiddenTestCases: hiddenTestCases.length > 0 ? hiddenTestCases : undefined,
          isPublished,
        };

        saveProblemToLocalAdminStore(updated);
        onProblemAdded(updated);
        setSuccessMsg(`Updated "${updated.title}".`);
        setTimeout(() => onClose(), 800);
        return;
      }

      const res = await insertProblemToSupabase({
        contentType: section,
        language: section === 'programming' ? language : undefined,
        programmingTopic: section === 'programming' ? programmingTopic : undefined,
        level: section === 'programming' ? level : undefined,
        dsaTopic: section === 'dsa' ? dsaTopic : undefined,
        problemId: problemId.trim(),
        title: title.trim(),
        difficulty,
        description: description.trim(),
        inputFormat: inputFormat.trim() || undefined,
        outputFormat: outputFormat.trim() || undefined,
        constraints: constraints.length > 0 ? constraints : ['No constraints specified.'],
        examples,
        hiddenTestCases,
        hints,
        starterCode:
          section === 'programming'
            ? { [language]: starterMap[language] }
            : starterMap,
        isPublished,
      });

      if (res.problem) {
        onProblemAdded(res.problem);
      }

      if (res.success && res.problem) {
        setSuccessMsg(`Published "${res.problem.title}"!`);
        setTimeout(() => onClose(), 1000);
      } else if (res.rlsBlocked) {
        setRlsBlockedInfo({
          sql: res.sqlSnippet || '',
          json: res.jsonRow || '',
        });
      } else {
        setErrorMsg(res.error || 'Failed to save question.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#1e1e1e] rounded-2xl neo-border neo-shadow p-5 sm:p-6 my-8 text-[#171717] dark:text-white space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-3 border-b-2 border-[#171717] dark:border-[#383838]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FFF0B3] text-[#171717] text-[10px] font-mono font-bold neo-border-sm">
              <Database className="w-3 h-3 text-amber-800" />
              <span>{editingProblem ? 'Edit Question' : 'Admin Question Studio'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              {editingProblem ? `Edit: ${editingProblem.title}` : 'Create Practice Question'}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Strictly choose <strong>Programming (Language-Specific)</strong> or <strong>DSA (5-Language Algorithm)</strong>.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2c2c2c] transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#D8EEDC] text-emerald-950 neo-border-sm flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {rlsBlockedInfo && (
          <div className="p-4 rounded-xl bg-[#FFF4E6] dark:bg-[#262626] neo-border space-y-3 text-xs">
            <div className="flex items-start gap-2 text-amber-900 dark:text-amber-300 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-sm">Question Saved &amp; Active in App</p>
                <p className="text-[11px] font-normal text-gray-700 dark:text-gray-300 mt-0.5">
                  Your question is now live in your library! To also persist it directly into Supabase when anonymous writes are restricted by RLS, copy the SQL or JSON below:
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleCopy(rlsBlockedInfo.sql, 'sql')}
                className="px-3 py-1.5 rounded-lg bg-[#171717] text-white neo-border-sm text-[11px] font-bold flex items-center gap-1.5"
              >
                {copiedType === 'sql' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedType === 'sql' ? 'Copied SQL!' : 'Copy SQL INSERT'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(rlsBlockedInfo.json, 'json')}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm text-[11px] font-bold flex items-center gap-1.5"
              >
                {copiedType === 'json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedType === 'json' ? 'Copied JSON!' : 'Copy Row JSON'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRlsBlockedInfo(null);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#D8EEDC] text-emerald-950 neo-border-sm text-[11px] font-bold ml-auto"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#F4A6C1]/30 border-2 border-rose-600 text-rose-950 dark:text-rose-200 flex items-center gap-2 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. SECTION SWITCHER: PROGRAMMING vs DSA */}
          <div className="p-3.5 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#222222] neo-border-sm space-y-3">
            <label className="block text-xs font-black">1. Target Section (Strict Separation)</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSection('programming');
                  if (!editingProblem && (!problemId || /^(ARR|STR|DP|GRAPH)-/i.test(problemId))) {
                    setProblemId(`${LANG_PREFIX[language]}-005`);
                  }
                }}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold neo-border-sm transition-all ${
                  section === 'programming'
                    ? 'bg-[#F4A6C1] text-[#171717] shadow-[1.5px_1.5px_0px_0px_#171717]'
                    : 'bg-white dark:bg-[#1a1a1a] text-gray-600 dark:text-gray-300'
                }`}
              >
                Programming (Single Language)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSection('dsa');
                  if (!editingProblem && (!problemId || /^(JAVA|PY|C|CPP|JS)-/i.test(problemId))) {
                    setProblemId('ARR-026');
                  }
                }}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold neo-border-sm transition-all ${
                  section === 'dsa'
                    ? 'bg-[#D8EEDC] text-[#171717] shadow-[1.5px_1.5px_0px_0px_#171717]'
                    : 'bg-white dark:bg-[#1a1a1a] text-gray-600 dark:text-gray-300'
                }`}
              >
                DSA (5-Language Interview)
              </button>
            </div>

            {section === 'programming' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold">Language</label>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageSwitch(e.target.value as Language)}
                    className="w-full px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold"
                  >
                    {LANGUAGE_ORDER.map((l) => (
                      <option key={l} value={l}>
                        {LANGUAGE_METADATA[l].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold">
                    {LANGUAGE_METADATA[language].name} Topic
                  </label>
                  <select
                    value={programmingTopic}
                    onChange={(e) => {
                      const nextTopic = e.target.value;
                      setProgrammingTopic(nextTopic);
                      const found = langTopics.find((t) => t.name === nextTopic);
                      if (found) setLevel(found.level);
                    }}
                    className="w-full px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold"
                  >
                    {langTopics.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name} ({t.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold">Curriculum Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as ProgrammingLevel)}
                    className="w-full px-2.5 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold"
                  >
                    <option value="Basic">Basic</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-1 pt-1">
                <label className="block text-[11px] font-bold">DSA Topic Track</label>
                <select
                  value={dsaTopic}
                  onChange={(e) => setDsaTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold"
                >
                  {dsaTopics.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* 2. ID, Title & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold">Problem ID</label>
              <input
                type="text"
                value={problemId}
                onChange={(e) => setProblemId(e.target.value)}
                placeholder={section === 'programming' ? 'JAVA-005' : 'ARR-026'}
                className="w-full px-3 py-2 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-mono font-bold focus:outline-none"
                required
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-bold">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Clear, concise question title"
                className="w-full px-3 py-2 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold">Difficulty</label>
            <div className="flex gap-2">
              {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold neo-border-sm transition-all ${
                    difficulty === d
                      ? d === 'Easy'
                        ? 'bg-[#D8EEDC] text-emerald-950 font-black'
                        : d === 'Medium'
                        ? 'bg-[#FFF0B3] text-amber-950 font-black'
                        : 'bg-[#F4A6C1] text-rose-950 font-black'
                      : 'bg-white dark:bg-[#1a1a1a] text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="block text-xs font-bold">Problem Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what the student must build or solve..."
              className="w-full px-3 py-2 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs focus:outline-none leading-relaxed"
              required
            />
          </div>

          {/* Input / Output Formats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold">Input Format</label>
              <input
                type="text"
                value={inputFormat}
                onChange={(e) => setInputFormat(e.target.value)}
                placeholder="e.g. Line 1: integer N"
                className="w-full px-3 py-1.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold">Output Format</label>
              <input
                type="text"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
                placeholder="e.g. Print formatted result"
                className="w-full px-3 py-1.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs"
              />
            </div>
          </div>

          {/* Sample Test Case */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#232323] border border-gray-200 dark:border-gray-800">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold">Sample Input</label>
              <input
                type="text"
                value={exampleInput}
                onChange={(e) => setExampleInput(e.target.value)}
                placeholder="e.g. 5 10"
                className="w-full px-2.5 py-1.5 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold">Sample Output</label>
              <input
                type="text"
                value={exampleOutput}
                onChange={(e) => setExampleOutput(e.target.value)}
                placeholder="e.g. 15"
                className="w-full px-2.5 py-1.5 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold">Explanation (optional)</label>
              <input
                type="text"
                value={exampleExplanation}
                onChange={(e) => setExampleExplanation(e.target.value)}
                placeholder="Why this output?"
                className="w-full px-2.5 py-1.5 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs"
              />
            </div>
          </div>

          {/* Constraints, Hints & Hidden Tests */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold">Constraints (one per line)</label>
              <textarea
                rows={2}
                value={constraintsText}
                onChange={(e) => setConstraintsText(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold">Hints (one per line)</label>
              <textarea
                rows={2}
                value={hintsText}
                onChange={(e) => setHintsText(e.target.value)}
                placeholder="Hint 1..."
                className="w-full px-3 py-1.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold">
              Hidden Test Cases (one per line as <code className="font-mono">input =&gt; expectedOutput</code>)
            </label>
            <textarea
              rows={2}
              value={hiddenTestsText}
              onChange={(e) => setHiddenTestsText(e.target.value)}
              placeholder="10 20 => 30"
              className="w-full px-3 py-1.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-mono"
            />
          </div>

          {/* Starter Code */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold">
                {section === 'programming'
                  ? `${LANGUAGE_METADATA[language].name} Starter Code`
                  : 'Starter Code (All 5 Languages)'}
              </label>

              {section === 'dsa' && (
                <div className="flex items-center gap-1">
                  {LANGUAGE_ORDER.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setStarterTab(l)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold neo-border-sm ${
                        starterTab === l
                          ? 'bg-[#171717] text-white'
                          : 'bg-gray-100 dark:bg-[#2a2a2a]'
                      }`}
                    >
                      {LANGUAGE_METADATA[l].name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <textarea
              rows={5}
              value={section === 'programming' ? starterMap[language] : starterMap[starterTab]}
              onChange={(e) => {
                const target = section === 'programming' ? language : starterTab;
                setStarterMap((prev) => ({ ...prev, [target]: e.target.value }));
              }}
              className="w-full p-3 rounded-xl neo-border-sm bg-[#171717] text-gray-100 font-mono text-xs leading-relaxed focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="publish_toggle"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 rounded text-[#F4A6C1] focus:ring-[#F4A6C1]"
            />
            <label htmlFor="publish_toggle" className="text-xs font-bold cursor-pointer">
              Publish immediately (visible to students)
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm neo-btn text-xs font-black flex items-center gap-2 shadow-[2px_2px_0px_0px_#171717] disabled:opacity-50"
            >
              {editingProblem ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {isSubmitting
                  ? 'Saving...'
                  : editingProblem
                  ? 'Save Changes'
                  : 'Save & Publish Question'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

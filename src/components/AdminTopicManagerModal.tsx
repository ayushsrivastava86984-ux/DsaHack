import React, { useState, useEffect } from 'react';
import { DsaTopicMeta, Language, LanguageTopic, ProgrammingLevel } from '../types';
import { LANGUAGE_METADATA } from '../data/programmingData';
import {
  addDsaTopic,
  addLanguageTopic,
  deleteDsaTopic,
  deleteLanguageTopic,
  getDsaTopicsList,
  getLanguageTopics,
  reorderDsaTopics,
  reorderLanguageTopics,
  resetLanguageTopicsToDefault,
  SUPABASE_PROGRAMMING_SCHEMA_SQL,
  updateDsaTopic,
  updateLanguageTopic,
} from '../services/topicsService';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Database,
  FolderCog,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

interface AdminTopicManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'programming' | 'dsa';
  initialLanguage?: Language;
  onTopicsChanged: () => void;
}

const LANGUAGE_ORDER: Language[] = ['java', 'python', 'c', 'cpp', 'javascript'];

export const AdminTopicManagerModal: React.FC<AdminTopicManagerModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'programming',
  initialLanguage = 'java',
  onTopicsChanged,
}) => {
  const [mode, setMode] = useState<'programming' | 'dsa'>(initialMode);
  const [language, setLanguage] = useState<Language>(initialLanguage);

  const [langTopics, setLangTopics] = useState<LanguageTopic[]>([]);
  const [dsaTopics, setDsaTopics] = useState<DsaTopicMeta[]>([]);

  // Add form state
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState<ProgrammingLevel>('Basic');
  const [newDesc, setNewDesc] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editLevel, setEditLevel] = useState<ProgrammingLevel>('Basic');
  const [editDesc, setEditDesc] = useState('');

  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [showSql, setShowSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const reload = (targetLang: Language) => {
    setLangTopics(getLanguageTopics(targetLang));
    setDsaTopics(getDsaTopicsList());
  };

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setLanguage(initialLanguage);
      reload(initialLanguage);
      setEditingId(null);
      setStatusNotice(null);
    }
  }, [isOpen, initialMode, initialLanguage]);

  useEffect(() => {
    if (isOpen) {
      setLangTopics(getLanguageTopics(language));
      setEditingId(null);
    }
  }, [language, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2500);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    if (mode === 'programming') {
      const res = await addLanguageTopic({
        language,
        name: newName,
        level: newLevel,
        description: newDesc,
      });
      setLangTopics(res.allTopics);
      notify(`Added "${res.topic.name}" to ${LANGUAGE_METADATA[language].name}.`);
    } else {
      const res = addDsaTopic({
        name: newName,
        description: newDesc,
      });
      setDsaTopics(res.allTopics);
      notify(`Added "${res.topic.name}" to DSA Topics.`);
    }

    setNewName('');
    setNewDesc('');
    onTopicsChanged();
  };

  const startEditLangTopic = (t: LanguageTopic) => {
    setEditingId(t.id);
    setEditName(t.name);
    setEditLevel(t.level);
    setEditDesc(t.description || '');
  };

  const startEditDsaTopic = (t: DsaTopicMeta) => {
    setEditingId(t.id);
    setEditName(t.name);
    setEditDesc(t.description || '');
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim()) return;
    if (mode === 'programming') {
      const updated = await updateLanguageTopic(language, editingId, {
        name: editName,
        level: editLevel,
        description: editDesc,
      });
      setLangTopics(updated);
      notify(`Updated ${LANGUAGE_METADATA[language].name} topic.`);
    } else {
      const updated = updateDsaTopic(editingId, {
        name: editName,
        description: editDesc,
      });
      setDsaTopics(updated);
      notify('Updated DSA topic.');
    }
    setEditingId(null);
    onTopicsChanged();
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    if (mode === 'programming') {
      const target = index + direction;
      if (target < 0 || target >= langTopics.length) return;
      const ids = langTopics.map((t) => t.id);
      const [moved] = ids.splice(index, 1);
      ids.splice(target, 0, moved);
      setLangTopics(reorderLanguageTopics(language, ids));
    } else {
      const target = index + direction;
      if (target < 0 || target >= dsaTopics.length) return;
      const ids = dsaTopics.map((t) => t.id);
      const [moved] = ids.splice(index, 1);
      ids.splice(target, 0, moved);
      setDsaTopics(reorderDsaTopics(ids));
    }
    onTopicsChanged();
  };

  const handleDelete = (id: string, name: string) => {
    if (mode === 'programming') {
      setLangTopics(deleteLanguageTopic(language, id));
      notify(`Removed "${name}" from ${LANGUAGE_METADATA[language].name}.`);
    } else {
      setDsaTopics(deleteDsaTopic(id));
      notify(`Removed "${name}" from DSA Topics.`);
    }
    onTopicsChanged();
  };

  const handleResetLanguage = () => {
    setLangTopics(resetLanguageTopicsToDefault(language));
    notify(`Restored default syllabus for ${LANGUAGE_METADATA[language].name}.`);
    onTopicsChanged();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-manager-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl bg-white dark:bg-[#1e1e1e] rounded-2xl neo-border neo-shadow p-4 sm:p-6 my-4 sm:my-6 text-[#171717] dark:text-white space-y-5 max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b-2 border-[#171717] dark:border-[#383838]">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FFF0B3] text-[#171717] text-[10px] font-mono font-bold neo-border-sm">
              <FolderCog className="w-3 h-3 text-amber-800" aria-hidden="true" />
              <span>Admin Topic &amp; Syllabus Manager</span>
            </div>
            <h2 id="topic-manager-title" className="text-lg sm:text-2xl font-black">
              Manage Programming &amp; DSA Topics
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Programming language topics and DSA interview tracks are strictly independent. Add, edit, reorder, or remove topics below.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2c2c2c] transition-colors shrink-0"
            aria-label="Close Topic Manager"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
          </button>
        </div>

        {/* Section Switcher: Programming vs DSA */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-[#252525] neo-border-sm text-xs font-extrabold max-w-full">
            <button
              type="button"
              aria-pressed={mode === 'programming'}
              onClick={() => setMode('programming')}
              className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                mode === 'programming'
                  ? 'bg-[#F4A6C1] text-[#171717] shadow-sm'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              Programming Languages (5)
            </button>
            <button
              type="button"
              aria-pressed={mode === 'dsa'}
              onClick={() => setMode('dsa')}
              className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                mode === 'dsa'
                  ? 'bg-[#D8EEDC] text-[#171717] shadow-sm'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              DSA Interview Topics
            </button>
          </div>

          <button
            type="button"
            aria-expanded={showSql}
            onClick={() => setShowSql(!showSql)}
            className="px-3 py-1.5 rounded-xl bg-[#FFF4E6] dark:bg-[#262626] neo-border-sm text-xs font-bold flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400" aria-hidden="true" />
            <span>{showSql ? 'Hide Supabase SQL' : 'Supabase Schema SQL'}</span>
          </button>
        </div>

        {showSql && (
          <div className="p-3.5 rounded-xl bg-[#171717] text-gray-200 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#FFF0B3]">
                Supabase Schema (public.problems &amp; programming_topics)
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(SUPABASE_PROGRAMMING_SCHEMA_SQL);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2000);
                }}
                className="px-2.5 py-1 rounded bg-[#F4A6C1] text-[#171717] font-bold text-[11px] flex items-center gap-1"
              >
                {copiedSql ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
              </button>
            </div>
            <pre className="font-mono text-[10px] overflow-x-auto max-h-40 whitespace-pre">
              {SUPABASE_PROGRAMMING_SCHEMA_SQL}
            </pre>
          </div>
        )}

        {/* Language Selector Pills (Programming Mode) */}
        {mode === 'programming' && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FFF4E6] dark:bg-[#252525] neo-border-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              {LANGUAGE_ORDER.map((langId) => {
                const meta = LANGUAGE_METADATA[langId];
                const active = langId === language;
                return (
                  <button
                    key={langId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(langId)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold neo-border-sm transition-all ${
                      active
                        ? 'bg-[#171717] text-white shadow-[1.5px_1.5px_0px_0px_#F4A6C1]'
                        : 'bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200'
                    }`}
                  >
                    {meta.name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleResetLanguage}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1a1a1a] neo-border-sm text-[11px] font-bold flex items-center gap-1 hover:bg-gray-100"
              title={`Reset ${LANGUAGE_METADATA[language].name} topics to defaults`}
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Restore Defaults</span>
            </button>
          </div>
        )}

        {statusNotice && (
          <div role="status" aria-live="polite" className="p-2.5 rounded-xl bg-[#D8EEDC] text-emerald-950 neo-border-sm text-xs font-bold">
            {statusNotice}
          </div>
        )}

        {/* Add New Topic Form */}
        <form
          onSubmit={handleAdd}
          className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#242424] neo-border-sm space-y-3"
        >
          <div className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            Add New {mode === 'programming' ? `${LANGUAGE_METADATA[language].name} Topic` : 'DSA Topic'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              aria-label={mode === 'programming' ? 'New topic name' : 'New DSA topic name'}
              placeholder={
                mode === 'programming' ? 'Topic name (e.g. Generics)' : 'DSA topic (e.g. Segment Trees)'
              }
              className="sm:col-span-4 px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold"
              required
            />

            {mode === 'programming' && (
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as ProgrammingLevel)}
                aria-label="Topic difficulty level"
                className="sm:col-span-3 px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold"
              >
                <option value="Basic">Basic</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            )}

            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              aria-label="Short syllabus description"
              placeholder="Short syllabus description..."
              className={`${
                mode === 'programming' ? 'sm:col-span-3' : 'sm:col-span-6'
              } px-3 py-2 rounded-lg neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs`}
            />

            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-black flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Topics List */}
        <div className="rounded-xl neo-border-sm overflow-hidden divide-y divide-gray-200 dark:divide-gray-800 max-h-80 overflow-y-auto">
          {mode === 'programming'
            ? langTopics.map((t, idx) => {
                const isEditing = editingId === t.id;
                return (
                  <div
                    key={t.id}
                    className="p-3 bg-white dark:bg-[#1a1a1a] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    {isEditing ? (
                      <div className="flex-1 w-full min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          aria-label="Edit topic name"
                          className="sm:col-span-4 px-2.5 py-1.5 rounded neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#242424] font-bold"
                        />
                        <select
                          value={editLevel}
                          onChange={(e) => setEditLevel(e.target.value as ProgrammingLevel)}
                          aria-label="Edit topic difficulty level"
                          className="sm:col-span-3 px-2.5 py-1.5 rounded neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#242424] font-bold"
                        >
                          <option value="Basic">Basic</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          aria-label="Edit topic description"
                          className="sm:col-span-3 px-2.5 py-1.5 rounded neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#242424]"
                        />
                        <div className="sm:col-span-2 flex gap-1 justify-end">
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="px-2.5 py-1 rounded bg-[#D8EEDC] text-[#171717] font-bold neo-border-sm"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-gray-600 dark:text-gray-400">
                              #{idx + 1}
                            </span>
                            <span className="font-extrabold text-[#171717] dark:text-white">
                              {t.name}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                t.level === 'Basic'
                                  ? 'bg-[#D8EEDC] text-emerald-950'
                                  : t.level === 'Intermediate'
                                  ? 'bg-[#FFF0B3] text-amber-950'
                                  : 'bg-[#F4A6C1] text-rose-950'
                              }`}
                            >
                              {t.level}
                            </span>
                          </div>
                          {t.description && (
                            <p className="text-[11px] text-gray-600 dark:text-gray-400 truncate">
                              {t.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, -1)}
                            disabled={idx === 0}
                            aria-label={`Move ${t.name} up`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] disabled:opacity-30"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 1)}
                            disabled={idx === langTopics.length - 1}
                            aria-label={`Move ${t.name} down`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] disabled:opacity-30"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditLangTopic(t)}
                            aria-label={`Edit ${t.name}`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] hover:bg-[#FFF0B3] hover:text-[#171717]"
                            title="Edit Topic"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id, t.name)}
                            aria-label={`Delete ${t.name}`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] text-rose-700 dark:text-rose-400 hover:bg-rose-50"
                            title="Delete Topic"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            : dsaTopics.map((t, idx) => {
                const isEditing = editingId === t.id;
                return (
                  <div
                    key={t.id}
                    className="p-3 bg-white dark:bg-[#1a1a1a] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    {isEditing ? (
                      <div className="flex-1 w-full min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          aria-label="Edit DSA topic name"
                          className="sm:col-span-4 px-2.5 py-1.5 rounded neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#242424] font-bold"
                        />
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          aria-label="Edit DSA topic description"
                          className="sm:col-span-6 px-2.5 py-1.5 rounded neo-border-sm bg-[#FFF4E6]/40 dark:bg-[#242424]"
                        />
                        <div className="sm:col-span-2 flex gap-1 justify-end">
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="px-2.5 py-1 rounded bg-[#D8EEDC] text-[#171717] font-bold neo-border-sm"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-gray-600 dark:text-gray-400">
                              #{idx + 1}
                            </span>
                            <span className="font-extrabold text-[#171717] dark:text-white">
                              {t.name}
                            </span>
                          </div>
                          {t.description && (
                            <p className="text-[11px] text-gray-600 dark:text-gray-400 truncate">
                              {t.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, -1)}
                            disabled={idx === 0}
                            aria-label={`Move ${t.name} up`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] disabled:opacity-30"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 1)}
                            disabled={idx === dsaTopics.length - 1}
                            aria-label={`Move ${t.name} down`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] disabled:opacity-30"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditDsaTopic(t)}
                            aria-label={`Edit ${t.name}`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] hover:bg-[#FFF0B3] hover:text-[#171717]"
                            title="Edit DSA Topic"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id, t.name)}
                            aria-label={`Delete ${t.name}`}
                            className="p-1.5 rounded bg-gray-100 dark:bg-[#262626] text-rose-700 dark:text-rose-400 hover:bg-rose-50"
                            title="Delete DSA Topic"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
        </div>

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

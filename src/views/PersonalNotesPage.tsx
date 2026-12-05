import React, { useEffect, useState } from 'react';
import { ScreenId, PersonalNote, Problem, TopicName } from '../types';
import { getUserNotes, saveUserNotes } from '../utils/userData';
import { 
  BookOpen, 
  Plus, 
  Play, 
  Trash2, 
  Search,
} from 'lucide-react';

interface PersonalNotesPageProps {
  userId?: string;
  problems?: Problem[];
  bookmarkedIds?: string[];
  wrongAnswerIds?: string[];
  onNavigate: (screen: ScreenId) => void;
  onSelectProblem: (problem: Problem) => void;
}

export const PersonalNotesPage: React.FC<PersonalNotesPageProps> = ({
  userId = '',
  problems = [],
  bookmarkedIds = [],
  wrongAnswerIds = [],
  onNavigate,
  onSelectProblem,
}) => {
  const [activeTab, setActiveTab] = useState<'gotchas' | 'notes' | 'saved' | 'revision'>('gotchas');
  const [notesList, setNotesList] = useState<PersonalNote[]>(() => getUserNotes(userId));
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setNotesList(getUserNotes(userId));
  }, [userId]);

  // New Note Modal
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState<TopicName>('Arrays');
  const [newContent, setNewContent] = useState('');
  const [newIsGotcha, setNewIsGotcha] = useState(true);

  useEffect(() => {
    if (!isAddingNote) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAddingNote(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddingNote]);

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const matchedProblem = problems.find((p) =>
      p.title.toLowerCase().includes(newTitle.trim().toLowerCase())
    );

    const newNote: PersonalNote = {
      id: `not-${Date.now()}`,
      problemId: matchedProblem?.id || '',
      problemTitle: newTitle.trim(),
      topic: newTopic,
      content: newContent.trim(),
      isGotcha: newIsGotcha,
      lastUpdated: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      tags: [newTopic, newIsGotcha ? 'Gotcha' : 'Concept'],
    };

    const next = [newNote, ...notesList];
    setNotesList(next);
    if (userId) saveUserNotes(userId, next);
    setIsAddingNote(false);
    setNewTitle('');
    setNewContent('');
  };

  const handleDeleteNote = (id: string) => {
    const next = notesList.filter((n) => n.id !== id);
    setNotesList(next);
    if (userId) saveUserNotes(userId, next);
  };

  const filteredNotes = notesList.filter((n) => {
    if (activeTab === 'gotchas' && !n.isGotcha) return false;
    if (activeTab === 'notes' && n.isGotcha) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        n.problemTitle.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.topic.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const savedProblemsList = problems.filter((p) => {
    if (!bookmarkedIds.includes(p.id)) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.topic.toLowerCase().includes(q);
  });

  const gotchaTitles = new Set(
    notesList.filter((n) => n.isGotcha).map((n) => n.problemTitle.toLowerCase())
  );
  const revisionProblemsList = problems.filter((p) => {
    const matchesWrong = wrongAnswerIds.includes(p.id);
    const matchesGotcha = gotchaTitles.has(p.title.toLowerCase());
    if (!matchesWrong && !matchesGotcha) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.topic.toLowerCase().includes(q);
  });

  return (
    <div className="py-6 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
      
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 p-4 sm:p-6 md:p-8 rounded-3xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
            <span>Personal Revision Vault</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#171717] dark:text-white tracking-tight">
            Personal Notes & <br />
            <span className="text-[#b82964] dark:text-[#F4A6C1]">Wrong Answer Notebook.</span>
          </h1>

          <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 max-w-xl leading-relaxed">
            Track subtle edge case gotchas, algorithmic pitfalls, and conceptual takeaways before real interview loops.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddingNote(true)}
          className="px-5 py-3 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-xs neo-btn neo-shadow flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Gotcha / Note</span>
        </button>
      </div>

      {/* TABS & SEARCH */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
        
        <div role="tablist" aria-label="Notes and revision categories" className="flex items-center gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-[#1a1a1a] text-xs font-bold w-full sm:w-auto overflow-x-auto max-w-full">
          {[
            { id: 'gotchas', label: '⚠️ Gotchas & Pitfalls' },
            { id: 'notes', label: '📝 Theory Notes' },
            { id: 'saved', label: '⭐ Saved Problems' },
            { id: 'revision', label: '🔁 Revision List' },
          ].map((tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#171717] text-white shadow-sm dark:bg-[#F4A6C1] dark:text-[#171717]'
                  : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search notes or gotchas"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes or gotchas..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-xs text-[#171717] dark:text-white"
          />
        </div>

      </div>

      {/* NOTES LIST */}
      {(activeTab === 'gotchas' || activeTab === 'notes') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredNotes.length === 0 ? (
            <div className="md:col-span-2 p-8 rounded-2xl bg-white dark:bg-[#212121] neo-border text-center space-y-2">
              <p className="text-sm font-bold text-[#171717] dark:text-white">
                {activeTab === 'gotchas' ? 'No gotchas recorded yet.' : 'No theory notes saved yet.'}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Click "New Gotcha / Note" to document an edge case, pitfall, or concept from your practice.
              </p>
            </div>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.id}
                className={`p-4 sm:p-6 rounded-2xl neo-border neo-shadow flex flex-col justify-between space-y-4 min-w-0 ${
                  note.isGotcha
                    ? 'bg-[#FFF0B3]/40 dark:bg-[#28261e]'
                    : 'bg-white dark:bg-[#212121]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {note.isGotcha ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-600 text-white">
                          GOTCHA
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#D8EEDC] text-[#171717]">
                          NOTE
                        </span>
                      )}
                      <span className="text-xs font-bold text-gray-600 dark:text-gray-400">{note.topic}</span>
                    </div>

                    <span className="text-[10px] text-gray-600 dark:text-gray-400 font-mono">{note.lastUpdated}</span>
                  </div>

                  <h2 className="text-lg font-extrabold text-[#171717] dark:text-white">
                    {note.problemTitle}
                  </h2>

                  <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed font-sans whitespace-pre-wrap">
                    {note.content}
                  </p>

                  {/* Tag pills */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-2">
                    {note.tags.map((t) => (
                      <span 
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-[10px] font-bold text-gray-600 dark:text-gray-400"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      const prob =
                        problems.find((p) => p.id === note.problemId) ||
                        problems.find((p) =>
                          p.title.toLowerCase().includes(note.problemTitle.toLowerCase())
                        );
                      if (prob) {
                        onSelectProblem(prob);
                        onNavigate('problem_detail');
                      } else {
                        onNavigate('dsa_questions');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-bold neo-btn flex items-center gap-1.5"
                  >
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Reattempt Problem</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    aria-label={`Delete note ${note.problemTitle}`}
                    className="text-gray-600 dark:text-gray-400 hover:text-rose-600 transition-colors p-1"
                    title="Delete Note"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

              </div>
            ))
          )}
        </div>
      )}

      {/* SAVED & REVISION VIEW */}
      {(activeTab === 'saved' || activeTab === 'revision') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {((activeTab === 'saved' ? savedProblemsList : revisionProblemsList)).length === 0 ? (
            <div className="md:col-span-2 p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border text-xs text-gray-600 dark:text-gray-400 text-center">
              {activeTab === 'saved'
                ? 'No saved questions yet. Bookmark questions in Programming or DSA tracks to review them here.'
                : 'No questions flagged for revision yet. Failed attempts and high-priority Gotcha notes appear here automatically.'}
            </div>
          ) : (
            (activeTab === 'saved' ? savedProblemsList : revisionProblemsList).map((prob) => (
              <div
                key={prob.id}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="text-sm font-bold text-[#171717] dark:text-white break-words">
                    {prob.problemId || `#${prob.number}`}. {prob.title}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400 mt-1">
                    <span className="font-semibold text-amber-800 dark:text-amber-400">{prob.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prob.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeTab === 'saved' ? 'Bookmarked' : 'Queued for Review'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectProblem(prob);
                    onNavigate('problem_detail');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#D8EEDC] text-[#171717] neo-border-sm font-bold text-xs neo-btn shrink-0"
                >
                  Launch
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADD NOTE MODAL */}
      {isAddingNote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-note-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
        >
          <div className="bg-white dark:bg-[#212121] neo-border rounded-2xl neo-shadow-lg p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto space-y-4">
            <h2 id="add-note-modal-title" className="text-xl font-extrabold text-[#171717] dark:text-white">
              Record Algorithm Gotcha / Note
            </h2>

            <form onSubmit={handleCreateNote} className="space-y-3 text-xs font-bold">
              <div>
                <label htmlFor="note-title" className="block text-gray-700 dark:text-gray-300 mb-1">Problem Title</label>
                <input
                  id="note-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Trapping Rain Water Two Pointers"
                  required
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="note-topic" className="block text-gray-700 dark:text-gray-300 mb-1">DSA Topic</label>
                <select
                  id="note-topic"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value as TopicName)}
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white"
                >
                  <option value="Arrays">Arrays</option>
                  <option value="Strings">Strings</option>
                  <option value="Linked Lists">Linked Lists</option>
                  <option value="Stacks">Stacks</option>
                  <option value="Dynamic Programming">Dynamic Programming</option>
                  <option value="Graphs">Graphs</option>
                </select>
              </div>

              <div>
                <label htmlFor="note-content" className="block text-gray-700 dark:text-gray-300 mb-1">Gotcha Pitfall / Explanation</label>
                <textarea
                  id="note-content"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Describe the subtle gotcha, edge case, or time complexity trap..."
                  rows={4}
                  required
                  className="w-full p-2.5 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="gotchaCheck"
                  checked={newIsGotcha}
                  onChange={(e) => setNewIsGotcha(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-500"
                />
                <label htmlFor="gotchaCheck" className="text-gray-700 dark:text-gray-300 font-bold">
                  Mark as High-Priority Gotcha ⚠️
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingNote(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-extrabold text-xs neo-btn"
                >
                  Save to Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

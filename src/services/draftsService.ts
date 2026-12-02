import { Language } from '../types';

const STORAGE_KEY = 'dsahack_code_drafts_v2';

interface StoredDraftEntry {
  code: string;
  title?: string;
}

type DraftMap = Record<string, StoredDraftEntry | string>;

function buildDraftKey(userId: string, problemKey: string, language: Language): string {
  return `${userId || 'guest'}::${problemKey}::${language}`;
}

function readAllDrafts(): DraftMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as DraftMap) : {};
  } catch {
    return {};
  }
}

function writeAllDrafts(map: DraftMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getSavedCodeDraft(
  userId: string,
  problemKey: string,
  language: Language,
  expectedTitle?: string
): string | null {
  if (!problemKey) return null;
  const drafts = readAllDrafts();
  const key = buildDraftKey(userId, problemKey, language);
  if (!Object.prototype.hasOwnProperty.call(drafts, key)) return null;

  const entry = drafts[key];
  if (typeof entry === 'string') {
    return entry;
  }
  if (entry && typeof entry === 'object' && typeof entry.code === 'string') {
    if (
      expectedTitle &&
      entry.title &&
      entry.title.trim().toLowerCase() !== expectedTitle.trim().toLowerCase()
    ) {
      return null;
    }
    return entry.code;
  }
  return null;
}

export function saveCodeDraft(
  userId: string,
  problemKey: string,
  language: Language,
  code: string,
  problemTitle?: string
): void {
  if (!problemKey) return;
  const drafts = readAllDrafts();
  const key = buildDraftKey(userId, problemKey, language);
  drafts[key] = {
    code,
    ...(problemTitle ? { title: problemTitle } : {}),
  };
  writeAllDrafts(drafts);
}

export function clearCodeDraft(
  userId: string,
  problemKey: string,
  language: Language
): void {
  if (!problemKey) return;
  const drafts = readAllDrafts();
  const key = buildDraftKey(userId, problemKey, language);
  if (Object.prototype.hasOwnProperty.call(drafts, key)) {
    delete drafts[key];
    writeAllDrafts(drafts);
  }
}

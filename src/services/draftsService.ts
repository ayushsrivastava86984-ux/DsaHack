import { Language } from '../types';

const STORAGE_KEY = 'dsahack_code_drafts_v1';

type DraftMap = Record<string, string>;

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
  language: Language
): string | null {
  if (!problemKey) return null;
  const drafts = readAllDrafts();
  const key = buildDraftKey(userId, problemKey, language);
  return Object.prototype.hasOwnProperty.call(drafts, key) ? drafts[key] : null;
}

export function saveCodeDraft(
  userId: string,
  problemKey: string,
  language: Language,
  code: string
): void {
  if (!problemKey) return;
  const drafts = readAllDrafts();
  const key = buildDraftKey(userId, problemKey, language);
  drafts[key] = code;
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

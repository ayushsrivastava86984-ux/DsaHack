import { Language, LanguageTopic, DsaTopicMeta, ProgrammingLevel } from '../types';
import { DEFAULT_LANGUAGE_TOPICS } from '../data/programmingData';
import { DSA_TOPICS } from '../data/mockData';
import { supabase } from '../lib/supabase';

const LANG_TOPICS_STORAGE_KEY = 'dsahack_programming_topics_v1';
const DSA_TOPICS_STORAGE_KEY = 'dsahack_dsa_topics_v1';

const DEFAULT_EXTRA_DSA_TOPICS: DsaTopicMeta[] = [
  {
    id: 'dsa-two-pointers',
    name: 'Two Pointers',
    description: 'Opposite-end and fast/slow pointer scans on sorted arrays, pairs, and linked lists.',
    order: 2.5,
  },
  {
    id: 'dsa-sliding-window',
    name: 'Sliding Window',
    description: 'Fixed and variable-size contiguous subarrays and substring window invariants.',
    order: 2.6,
  },
];

function buildDefaultDsaTopics(): DsaTopicMeta[] {
  const base: DsaTopicMeta[] = DSA_TOPICS.map((t, idx) => ({
    id: `dsa-${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: t.name,
    description: t.description,
    order: idx + 1,
  }));

  // Insert Two Pointers and Sliding Window right after Strings (order 2) if not already present
  const existingNames = new Set(base.map((t) => t.name.toLowerCase()));
  const merged = [...base];
  DEFAULT_EXTRA_DSA_TOPICS.forEach((extra) => {
    if (!existingNames.has(extra.name.toLowerCase())) {
      merged.push(extra);
    }
  });

  merged.sort((a, b) => a.order - b.order);
  return merged.map((t, i) => ({ ...t, order: i + 1 }));
}

function readLangTopicsStore(): Record<Language, LanguageTopic[]> {
  const defaults: Record<Language, LanguageTopic[]> = {
    java: [...DEFAULT_LANGUAGE_TOPICS.java],
    python: [...DEFAULT_LANGUAGE_TOPICS.python],
    c: [...DEFAULT_LANGUAGE_TOPICS.c],
    cpp: [...DEFAULT_LANGUAGE_TOPICS.cpp],
    javascript: [...DEFAULT_LANGUAGE_TOPICS.javascript],
  };

  try {
    const raw = localStorage.getItem(LANG_TOPICS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<Language, LanguageTopic[]>>;
    (['java', 'python', 'c', 'cpp', 'javascript'] as Language[]).forEach((lang) => {
      if (Array.isArray(parsed[lang]) && parsed[lang]!.length > 0) {
        defaults[lang] = parsed[lang]!
          .slice()
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }
    });
    return defaults;
  } catch {
    return defaults;
  }
}

function writeLangTopicsStore(store: Record<Language, LanguageTopic[]>): void {
  try {
    localStorage.setItem(LANG_TOPICS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function readDsaTopicsStore(): DsaTopicMeta[] {
  const defaults = buildDefaultDsaTopics();
  try {
    const raw = localStorage.getItem(DSA_TOPICS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return (parsed as DsaTopicMeta[]).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function writeDsaTopicsStore(list: DsaTopicMeta[]): void {
  try {
    localStorage.setItem(DSA_TOPICS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllLanguageTopics(): Record<Language, LanguageTopic[]> {
  return readLangTopicsStore();
}

export function getLanguageTopics(language: Language): LanguageTopic[] {
  const store = readLangTopicsStore();
  return (store[language] || []).slice().sort((a, b) => a.order - b.order);
}

export async function syncLanguageTopicsFromSupabase(): Promise<Record<Language, LanguageTopic[]>> {
  const local = readLangTopicsStore();
  try {
    const { data, error } = await supabase
      .from('programming_topics')
      .select('id, language, name, level, description, display_order')
      .order('display_order', { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) {
      return local;
    }

    const grouped: Record<Language, LanguageTopic[]> = {
      java: [...local.java],
      python: [...local.python],
      c: [...local.c],
      cpp: [...local.cpp],
      javascript: [...local.javascript],
    };

    for (const row of data as Array<Record<string, unknown>>) {
      const lang = String(row.language || '').toLowerCase() as Language;
      if (!grouped[lang]) continue;
      const name = String(row.name || '').trim();
      if (!name) continue;
      const exists = grouped[lang].some((t) => t.name.toLowerCase() === name.toLowerCase());
      if (!exists) {
        const levelRaw = String(row.level || 'Basic');
        const level: ProgrammingLevel =
          levelRaw === 'Advanced' ? 'Advanced' : levelRaw === 'Intermediate' ? 'Intermediate' : 'Basic';
        grouped[lang].push({
          id: String(row.id || `${lang}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`),
          language: lang,
          name,
          level,
          description: row.description ? String(row.description) : undefined,
          order: typeof row.display_order === 'number' ? row.display_order : grouped[lang].length + 1,
        });
      }
    }

    (['java', 'python', 'c', 'cpp', 'javascript'] as Language[]).forEach((lang) => {
      grouped[lang].sort((a, b) => a.order - b.order);
    });
    writeLangTopicsStore(grouped);
    return grouped;
  } catch {
    return local;
  }
}

export async function addLanguageTopic(input: {
  language: Language;
  name: string;
  level: ProgrammingLevel;
  description?: string;
}): Promise<{ topic: LanguageTopic; allTopics: LanguageTopic[]; supabaseSynced: boolean }> {
  const store = readLangTopicsStore();
  const list = store[input.language] || [];
  const trimmedName = input.name.trim();
  const nextOrder = list.length > 0 ? Math.max(...list.map((t) => t.order)) + 1 : 1;

  const newTopic: LanguageTopic = {
    id: `${input.language}-${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
    language: input.language,
    name: trimmedName,
    level: input.level,
    description: input.description?.trim() || `${trimmedName} fundamentals and practice exercises.`,
    order: nextOrder,
  };

  store[input.language] = [...list, newTopic];
  writeLangTopicsStore(store);

  let supabaseSynced = false;
  try {
    const { error } = await supabase.from('programming_topics').insert([
      {
        language: newTopic.language,
        name: newTopic.name,
        level: newTopic.level,
        description: newTopic.description,
        display_order: newTopic.order,
      },
    ]);
    if (!error) supabaseSynced = true;
  } catch {
    // Local store already updated
  }

  return { topic: newTopic, allTopics: store[input.language], supabaseSynced };
}

export async function updateLanguageTopic(
  language: Language,
  topicId: string,
  updates: Partial<Pick<LanguageTopic, 'name' | 'level' | 'description' | 'order'>>
): Promise<LanguageTopic[]> {
  const store = readLangTopicsStore();
  const list = (store[language] || []).map((t) =>
    t.id === topicId
      ? {
          ...t,
          ...updates,
          name: updates.name !== undefined ? updates.name.trim() : t.name,
          description: updates.description !== undefined ? updates.description.trim() : t.description,
        }
      : t
  );
  list.sort((a, b) => a.order - b.order);
  store[language] = list;
  writeLangTopicsStore(store);
  return list;
}

export function reorderLanguageTopics(language: Language, orderedIds: string[]): LanguageTopic[] {
  const store = readLangTopicsStore();
  const current = store[language] || [];
  const byId = new Map(current.map((t) => [t.id, t]));
  const reordered: LanguageTopic[] = [];

  orderedIds.forEach((id, idx) => {
    const item = byId.get(id);
    if (item) {
      reordered.push({ ...item, order: idx + 1 });
      byId.delete(id);
    }
  });

  Array.from(byId.values()).forEach((rest) => {
    reordered.push({ ...rest, order: reordered.length + 1 });
  });

  store[language] = reordered;
  writeLangTopicsStore(store);
  return reordered;
}

export function deleteLanguageTopic(language: Language, topicId: string): LanguageTopic[] {
  const store = readLangTopicsStore();
  const filtered = (store[language] || [])
    .filter((t) => t.id !== topicId)
    .map((t, idx) => ({ ...t, order: idx + 1 }));
  store[language] = filtered;
  writeLangTopicsStore(store);
  return filtered;
}

export function resetLanguageTopicsToDefault(language: Language): LanguageTopic[] {
  const store = readLangTopicsStore();
  store[language] = [...DEFAULT_LANGUAGE_TOPICS[language]];
  writeLangTopicsStore(store);
  return store[language];
}

// ==================== DSA TOPICS MANAGEMENT ====================

export function getDsaTopicsList(): DsaTopicMeta[] {
  return readDsaTopicsStore();
}

export function addDsaTopic(input: { name: string; description?: string }): {
  topic: DsaTopicMeta;
  allTopics: DsaTopicMeta[];
} {
  const list = readDsaTopicsStore();
  const trimmedName = input.name.trim();
  const nextOrder = list.length > 0 ? Math.max(...list.map((t) => t.order)) + 1 : 1;
  const newTopic: DsaTopicMeta = {
    id: `dsa-${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
    name: trimmedName,
    description: input.description?.trim() || `${trimmedName} algorithmic patterns and interview problems.`,
    order: nextOrder,
  };
  const next = [...list, newTopic];
  writeDsaTopicsStore(next);
  return { topic: newTopic, allTopics: next };
}

export function updateDsaTopic(
  topicId: string,
  updates: Partial<Pick<DsaTopicMeta, 'name' | 'description' | 'order'>>
): DsaTopicMeta[] {
  const list = readDsaTopicsStore().map((t) =>
    t.id === topicId
      ? {
          ...t,
          ...updates,
          name: updates.name !== undefined ? updates.name.trim() : t.name,
          description: updates.description !== undefined ? updates.description.trim() : t.description,
        }
      : t
  );
  list.sort((a, b) => a.order - b.order);
  writeDsaTopicsStore(list);
  return list;
}

export function reorderDsaTopics(orderedIds: string[]): DsaTopicMeta[] {
  const current = readDsaTopicsStore();
  const byId = new Map(current.map((t) => [t.id, t]));
  const reordered: DsaTopicMeta[] = [];

  orderedIds.forEach((id) => {
    const item = byId.get(id);
    if (item) {
      reordered.push({ ...item, order: reordered.length + 1 });
      byId.delete(id);
    }
  });

  Array.from(byId.values()).forEach((rest) => {
    reordered.push({ ...rest, order: reordered.length + 1 });
  });

  writeDsaTopicsStore(reordered);
  return reordered;
}

export function deleteDsaTopic(topicId: string): DsaTopicMeta[] {
  const filtered = readDsaTopicsStore()
    .filter((t) => t.id !== topicId)
    .map((t, idx) => ({ ...t, order: idx + 1 }));
  writeDsaTopicsStore(filtered);
  return filtered;
}

export const SUPABASE_PROGRAMMING_SCHEMA_SQL = `-- Optional Supabase schema for persistent Programming Topics & Language Questions
CREATE TABLE IF NOT EXISTS public.programming_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language text NOT NULL CHECK (language IN ('java','python','c','cpp','javascript')),
  name text NOT NULL,
  level text NOT NULL CHECK (level IN ('Basic','Intermediate','Advanced')),
  description text,
  display_order int NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.programming_problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id text NOT NULL UNIQUE,
  language text NOT NULL CHECK (language IN ('java','python','c','cpp','javascript')),
  topic text NOT NULL,
  level text NOT NULL CHECK (level IN ('Basic','Intermediate','Advanced')),
  title text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Easy','Medium','Hard')),
  description text NOT NULL,
  input_format text,
  output_format text,
  constraints jsonb DEFAULT '[]'::jsonb,
  examples jsonb DEFAULT '[]'::jsonb,
  hints jsonb DEFAULT '[]'::jsonb,
  starter_code text NOT NULL DEFAULT '',
  hidden_test_cases jsonb DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);`;

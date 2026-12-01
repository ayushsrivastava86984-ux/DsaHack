-- ============================================================================
-- DsaHack Additive Schema Migration: Programming & DSA Classification on public.problems
-- Single Source of Truth: public.problems
-- Safe & Non-Destructive: Preserves all existing rows and columns.
-- Existing 450 DSA rows automatically default to section = 'dsa'.
-- ============================================================================

ALTER TABLE public.problems
  ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'dsa'
    CHECK (section IN ('dsa', 'programming'));

ALTER TABLE public.problems
  ADD COLUMN IF NOT EXISTS language text
    CHECK (language IS NULL OR language IN ('java', 'python', 'c', 'cpp', 'javascript'));

CREATE INDEX IF NOT EXISTS idx_problems_published_section_lang
  ON public.problems (is_published, section, language);

-- Enforce strict Row-Level Security:
-- Students / anonymous visitors can ONLY read published questions (is_published = true).
-- Questions are inserted/updated/deleted strictly via Supabase Table Editor or service role.
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published problems" ON public.problems;
CREATE POLICY "Public read published problems"
  ON public.problems FOR SELECT
  USING (is_published = true);

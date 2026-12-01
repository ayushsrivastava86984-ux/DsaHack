-- DsaHack Advanced Learning Architecture Migration
-- Covers: Programming Topics/Problems, Learn->Practise->Master Lessons & Assessments,
-- Student Topic Progress, Assessment Attempts, Visual Code Lab Examples,
-- Multi-Language Playground Examples, and Smart Revision Queue.
-- All tables enforce Row Level Security (RLS).

-- 1. Independent Programming Topics (Java, Python, C, C++, JavaScript)
CREATE TABLE IF NOT EXISTS public.programming_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language text NOT NULL CHECK (language IN ('java', 'python', 'c', 'cpp', 'javascript')),
  name text NOT NULL,
  level text NOT NULL CHECK (level IN ('Basic', 'Intermediate', 'Advanced')),
  description text,
  display_order int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.programming_topics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read programming_topics" ON public.programming_topics;
CREATE POLICY "Public read programming_topics"
  ON public.programming_topics FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin write programming_topics" ON public.programming_topics;
CREATE POLICY "Admin write programming_topics"
  ON public.programming_topics FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- 2. Independent Programming Language Practice Problems
CREATE TABLE IF NOT EXISTS public.programming_problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id text NOT NULL UNIQUE,
  language text NOT NULL CHECK (language IN ('java', 'python', 'c', 'cpp', 'javascript')),
  topic text NOT NULL,
  level text NOT NULL CHECK (level IN ('Basic', 'Intermediate', 'Advanced')),
  title text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  description text NOT NULL,
  input_format text,
  output_format text,
  constraints jsonb NOT NULL DEFAULT '[]'::jsonb,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  hints jsonb NOT NULL DEFAULT '[]'::jsonb,
  starter_code text NOT NULL DEFAULT '',
  hidden_test_cases jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.programming_problems ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published programming_problems" ON public.programming_problems;
CREATE POLICY "Public read published programming_problems"
  ON public.programming_problems FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin write programming_problems" ON public.programming_problems;
CREATE POLICY "Admin write programming_problems"
  ON public.programming_problems FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- 3. Learn Stage Lessons (Programming & DSA kept strictly separated by section)
CREATE TABLE IF NOT EXISTS public.learning_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_key text NOT NULL UNIQUE,
  section text NOT NULL CHECK (section IN ('programming', 'dsa')),
  language text CHECK (language IS NULL OR language IN ('java', 'python', 'c', 'cpp', 'javascript')),
  topic text NOT NULL,
  level text CHECK (level IS NULL OR level IN ('Basic', 'Intermediate', 'Advanced')),
  title text NOT NULL,
  summary text NOT NULL,
  explanation text NOT NULL,
  syntax_blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  code_examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  walkthrough_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  analogy text,
  common_mistakes jsonb NOT NULL DEFAULT '[]'::jsonb,
  knowledge_checks jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.learning_lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published learning_lessons" ON public.learning_lessons;
CREATE POLICY "Public read published learning_lessons"
  ON public.learning_lessons FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin manage learning_lessons" ON public.learning_lessons;
CREATE POLICY "Admin manage learning_lessons"
  ON public.learning_lessons FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- 4. Master Stage Topic Assessments & Quizzes
CREATE TABLE IF NOT EXISTS public.topic_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_key text NOT NULL UNIQUE,
  section text NOT NULL CHECK (section IN ('programming', 'dsa')),
  language text CHECK (language IS NULL OR language IN ('java', 'python', 'c', 'cpp', 'javascript')),
  topic text NOT NULL,
  title text NOT NULL,
  mastery_threshold int NOT NULL DEFAULT 70 CHECK (mastery_threshold BETWEEN 40 AND 100),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.topic_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published topic_assessments" ON public.topic_assessments;
CREATE POLICY "Public read published topic_assessments"
  ON public.topic_assessments FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin manage topic_assessments" ON public.topic_assessments;
CREATE POLICY "Admin manage topic_assessments"
  ON public.topic_assessments FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- 5. Student Progress Tracking per Topic (Learn / Practise / Master independent states)
CREATE TABLE IF NOT EXISTS public.user_topic_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  progress_key text NOT NULL,
  section text NOT NULL CHECK (section IN ('programming', 'dsa')),
  language text,
  topic text NOT NULL,
  learn_completed boolean NOT NULL DEFAULT false,
  completed_check_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  practise_solved_count int NOT NULL DEFAULT 0,
  master_best_score int NOT NULL DEFAULT 0,
  master_passed boolean NOT NULL DEFAULT false,
  last_practiced_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, progress_key)
);

ALTER TABLE public.user_topic_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own topic progress" ON public.user_topic_progress;
CREATE POLICY "Users manage own topic progress"
  ON public.user_topic_progress FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. Student Assessment Attempts
CREATE TABLE IF NOT EXISTS public.user_assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assessment_key text NOT NULL,
  section text NOT NULL CHECK (section IN ('programming', 'dsa')),
  language text,
  topic text NOT NULL,
  score_pct int NOT NULL CHECK (score_pct BETWEEN 0 AND 100),
  correct_count int NOT NULL DEFAULT 0,
  total_count int NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  weak_concepts jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_assessment_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own assessment attempts" ON public.user_assessment_attempts;
CREATE POLICY "Users manage own assessment attempts"
  ON public.user_assessment_attempts FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 7. Visual Code Lab Examples (Admin-manageable)
CREATE TABLE IF NOT EXISTS public.visual_code_examples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  example_key text NOT NULL UNIQUE,
  category text NOT NULL,
  title text NOT NULL,
  language text NOT NULL CHECK (language IN ('java', 'python', 'c', 'cpp', 'javascript')),
  description text NOT NULL,
  source_code text NOT NULL,
  default_input text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visual_code_examples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published visual_code_examples" ON public.visual_code_examples;
CREATE POLICY "Public read published visual_code_examples"
  ON public.visual_code_examples FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin manage visual_code_examples" ON public.visual_code_examples;
CREATE POLICY "Admin manage visual_code_examples"
  ON public.visual_code_examples FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- 8. Multi-Language Playground Examples (Admin-manageable)
CREATE TABLE IF NOT EXISTS public.language_playground_examples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  concept_slug text NOT NULL UNIQUE,
  concept_title text NOT NULL,
  description text NOT NULL,
  difference_notes jsonb NOT NULL DEFAULT '{}'::jsonb,
  codes_by_language jsonb NOT NULL DEFAULT '{}'::jsonb,
  sample_input text NOT NULL DEFAULT '',
  expected_output text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.language_playground_examples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published playground_examples" ON public.language_playground_examples;
CREATE POLICY "Public read published playground_examples"
  ON public.language_playground_examples FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admin manage playground_examples" ON public.language_playground_examples;
CREATE POLICY "Admin manage playground_examples"
  ON public.language_playground_examples FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- 9. Smart Revision Queue & Improvement Tracking
CREATE TABLE IF NOT EXISTS public.revision_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  section text NOT NULL CHECK (section IN ('programming', 'dsa')),
  language text,
  topic text NOT NULL,
  problem_id text,
  reason_type text NOT NULL,
  reason_detail text NOT NULL,
  recommended_action text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved')),
  pre_accuracy int,
  post_accuracy int,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_key)
);

ALTER TABLE public.revision_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own revision_items" ON public.revision_items;
CREATE POLICY "Users manage own revision_items"
  ON public.revision_items FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

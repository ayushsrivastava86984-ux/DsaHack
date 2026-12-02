-- Backward-compatible optional metadata columns for VS Code-style execution modes
-- Safe to run on existing public.problems without modifying or deleting any existing rows.

ALTER TABLE public.problems
  ADD COLUMN IF NOT EXISTS execution_mode TEXT,
  ADD COLUMN IF NOT EXISTS function_name TEXT,
  ADD COLUMN IF NOT EXISTS input_format TEXT,
  ADD COLUMN IF NOT EXISTS output_format TEXT,
  ADD COLUMN IF NOT EXISTS hidden_test_cases JSONB;

COMMENT ON COLUMN public.problems.execution_mode IS 'Optional override: stdin or function';
COMMENT ON COLUMN public.problems.function_name IS 'Optional target method/function name for function-mode DSA problems';
COMMENT ON COLUMN public.problems.hidden_test_cases IS 'Server-side only private test cases (should be restricted via RLS/service role)';

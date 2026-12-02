-- Optional non-destructive helper for Supabase SQL Editor:
-- Populates starter_code and sample test cases ONLY when they are currently missing/empty
-- for JAVA-001 (Hello World) and PY-001 (Hello World).
-- Does not overwrite any non-empty starter_code/examples and does not alter constraints or delete rows.

UPDATE public.problems
SET
  starter_code = jsonb_build_object(
    'java',
    E'// Hello World\npublic class Main {\n    public static void main(String[] args) {\n        // Print "Hello World"\n        \n    }\n}'
  )
WHERE problem_id = 'JAVA-001'
  AND (starter_code IS NULL OR starter_code = '{}'::jsonb);

UPDATE public.problems
SET
  examples = '[{"input": "", "output": "Hello World", "explanation": "Print the exact text Hello World to standard output."}]'::jsonb
WHERE problem_id = 'JAVA-001'
  AND (examples IS NULL OR examples = '[]'::jsonb OR jsonb_array_length(examples) = 0);

UPDATE public.problems
SET
  starter_code = jsonb_build_object(
    'python',
    E'# Hello World\n# Write your Python code below\n'
  )
WHERE problem_id = 'PY-001'
  AND (starter_code IS NULL OR starter_code = '{}'::jsonb);

UPDATE public.problems
SET
  examples = '[{"input": "", "output": "Hello World", "explanation": "Print the exact text Hello World to standard output."}]'::jsonb
WHERE problem_id = 'PY-001'
  AND (examples IS NULL OR examples = '[]'::jsonb OR jsonb_array_length(examples) = 0);

-- Stage 3 (supabase-auth-sync): rpe on sets and note on exercises, matching the app model.
-- RLS unchanged: owner policies from 0002 keep applying to the widened rows.

alter table public.workout_sets
  add column if not exists rpe numeric(3, 1);

alter table public.workout_exercises
  add column if not exists note text;
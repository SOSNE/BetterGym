-- Stage: workout session note (Hevy-like description written on finish).
-- Nullable so old clients and unpushed sessions keep working.

alter table public.workouts
  add column if not exists note text;
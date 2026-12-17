-- Stage 2: Workouts, exercises, sets, and custom weight units with owner-only RLS.
-- Friend-level visibility policies for workouts ('friends') will be added in Stage 4.

create table if not exists public.custom_weight_units (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  mass_kg numeric(12, 4) not null check (mass_kg > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.custom_weight_units enable row level security;

create policy "custom_weight_units_owner_all"
  on public.custom_weight_units
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_custom_weight_units_updated_at on public.custom_weight_units;
create trigger set_custom_weight_units_updated_at
  before update on public.custom_weight_units
  for each row
  execute function public.set_updated_at();

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body_parts text[] not null default '{}',
  visibility text not null default 'private' check (visibility in ('private', 'friends')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.workouts enable row level security;

create policy "workouts_owner_all"
  on public.workouts
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_workouts_updated_at on public.workouts;
create trigger set_workouts_updated_at
  before update on public.workouts
  for each row
  execute function public.set_updated_at();

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  name text not null,
  body_part text not null check (body_part in ('chest', 'back', 'legs', 'shoulders', 'arms', 'core')),
  rest_seconds integer not null default 90 check (rest_seconds >= 0),
  sort_order integer not null default 0
);

alter table public.workout_exercises enable row level security;

create policy "workout_exercises_owner_all"
  on public.workout_exercises
  for all
  using (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  );

create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.workout_exercises (id) on delete cascade,
  weight_kg numeric(10, 3) not null check (weight_kg >= 0),
  reps integer not null check (reps >= 1),
  completed boolean not null default true,
  sort_order integer not null default 0
);

alter table public.workout_sets enable row level security;

create policy "workout_sets_owner_all"
  on public.workout_sets
  for all
  using (
    exists (
      select 1
      from public.workout_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = exercise_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.workout_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = exercise_id and w.user_id = auth.uid()
    )
  );

-- Stage 1: Base profiles table & RLS policies for BetterGym
-- Friend-level visibility policies will be added in Stage 4 alongside friendships.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('pl', 'en')),
  preferred_theme_mode text not null default 'system' check (preferred_theme_mode in ('system', 'light', 'dark')),
  preferred_accent text not null default 'sage' check (preferred_accent in ('sage', 'slate', 'clay', 'ochre', 'moss')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles
  for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

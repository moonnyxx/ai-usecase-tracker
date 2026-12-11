-- =====================================================================
-- 001_schema_rls.sql
-- AI Use-Case Tracker: tables, triggers, Row Level Security, departments.
--
-- Safe to run more than once: it uses IF NOT EXISTS, CREATE OR REPLACE,
-- DROP ... IF EXISTS and ON CONFLICT DO NOTHING.
--
-- Run it in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

create table if not exists public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default '',
  department_id uuid references public.departments (id) on delete set null,
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table if not exists public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null
                       check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id) on delete restrict,
  hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists use_cases_user_id_idx       on public.use_cases (user_id);
create index if not exists use_cases_department_id_idx on public.use_cases (department_id);
create index if not exists use_cases_status_idx        on public.use_cases (status);


-- ---------------------------------------------------------------------
-- 2. DEPARTMENTS (starting data)
-- ---------------------------------------------------------------------

insert into public.departments (name) values
  ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;


-- ---------------------------------------------------------------------
-- 3. HELPER FUNCTIONS
-- ---------------------------------------------------------------------

-- Is the logged-in user a manager?
-- SECURITY DEFINER lets it read profiles without being blocked by RLS
-- (otherwise the profiles policies would call themselves in a loop).
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- Does this request come from the app (a browser using the anon key)?
-- Requests from the Supabase dashboard (Table Editor, SQL Editor) or the
-- service_role key are NOT from the app, so the guards below let them through.
-- That is how you can still set role = 'manager' by hand.
create or replace function public.is_app_request()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.role(), '') in ('authenticated', 'anon');
$$;


-- ---------------------------------------------------------------------
-- 4. NEW PROFILE ON SIGN-UP
-- When someone signs up, Supabase adds a row to auth.users. This trigger
-- then creates their profile. full_name and department_id come from the
-- sign-up form, sent like this from the frontend:
--
--   supabase.auth.signUp({ email, password,
--     options: { data: { full_name, department_id } } })
--
-- The role is ALWAYS 'employee', whatever the form sends.
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    -- only accept a department id that really exists (no error on bad input)
    (select d.id from public.departments d
      where d.id::text = new.raw_user_meta_data ->> 'department_id'),
    'employee'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 5. GUARD: users cannot change their own role
-- ---------------------------------------------------------------------

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_app_request() and new.role is distinct from old.role then
    raise exception 'You cannot change the role. Only an admin can, in the Supabase dashboard.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();


-- ---------------------------------------------------------------------
-- 6. GUARD: only managers change status and manager_comment
--    (the trigger we chose, because RLS works per row, not per column)
--
--   - Employee creates a use case -> status forced to 'Idea', comment empty
--   - Employee edits own use case -> error if status or comment changed
--   - Manager edits someone else's -> may change ONLY status and comment
--   - Dashboard / service_role     -> everything allowed
-- ---------------------------------------------------------------------

create or replace function public.protect_use_case_review_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_app_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not public.is_manager() then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if not public.is_manager() then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change the status or the manager comment.';
    end if;
  elsif old.user_id <> auth.uid() then
    -- a manager reviewing someone else's use case
    if new.user_id              is distinct from old.user_id
       or new.title             is distinct from old.title
       or new.problem           is distinct from old.problem
       or new.ai_tool           is distinct from old.ai_tool
       or new.department_id     is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'A manager can change only the status and the comment of another person''s use case.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_use_case_review_fields on public.use_cases;
create trigger protect_use_case_review_fields
  before insert or update on public.use_cases
  for each row execute function public.protect_use_case_review_fields();


-- ---------------------------------------------------------------------
-- 7. updated_at = now() on every change
-- ---------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.use_cases;
create trigger set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY
-- With RLS on, nothing is allowed unless a policy below allows it.
-- ---------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments --------------------------------------------------------
-- Logged-in users can read them. Visitors (anon) can too, because the
-- sign-up form needs the department list BEFORE the user has an account.
-- These are only department names, nothing private.
drop policy if exists "departments: read" on public.departments;
create policy "departments: read"
  on public.departments for select
  to anon, authenticated
  using (true);
-- No insert/update/delete policies: departments are changed only in the dashboard.

-- profiles -----------------------------------------------------------
drop policy if exists "profiles: read own or manager reads all" on public.profiles;
create policy "profiles: read own or manager reads all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_manager());

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
-- (the role column is protected by the trigger in section 5)
-- No insert policy: profiles are created only by the sign-up trigger.
-- No delete policy: profiles go away only when the auth user is deleted.

-- use_cases ----------------------------------------------------------
drop policy if exists "use_cases: read own or manager reads all" on public.use_cases;
create policy "use_cases: read own or manager reads all"
  on public.use_cases for select
  to authenticated
  using (user_id = auth.uid() or public.is_manager());

drop policy if exists "use_cases: create own" on public.use_cases;
create policy "use_cases: create own"
  on public.use_cases for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "use_cases: update own or manager updates all" on public.use_cases;
create policy "use_cases: update own or manager updates all"
  on public.use_cases for update
  to authenticated
  using (user_id = auth.uid() or public.is_manager())
  with check (user_id = auth.uid() or public.is_manager());
-- (which columns may change is decided by the trigger in section 6)

drop policy if exists "use_cases: delete own" on public.use_cases;
create policy "use_cases: delete own"
  on public.use_cases for delete
  to authenticated
  using (user_id = auth.uid());

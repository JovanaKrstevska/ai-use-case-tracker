-- =====================================================================
-- 0001_schema.sql
-- Tables, triggers and Row Level Security for the AI Use-Case Tracker.
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
--
-- How permissions work:
--   * RLS decides WHICH ROWS a user can see / change.
--   * Triggers decide WHICH COLUMNS a user can change (RLS can't do that).
--   * Requests from the app run as the Postgres role "authenticated"
--     (or "anon" when logged out). The SQL editor and the Table editor in
--     the Supabase dashboard run as "postgres", so the column rules below
--     only apply to app users. That is how you set a manager by hand.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default '',
  department_id uuid references public.departments (id) on delete set null,
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid()
                       references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null
                       check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid references public.departments (id) on delete set null,
  hours_saved_per_week numeric not null default 0
                       check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_department_id_idx on public.use_cases (department_id);
create index use_cases_status_idx        on public.use_cases (status);


-- ---------------------------------------------------------------------
-- 2. Helper functions
-- ---------------------------------------------------------------------

-- True when the logged-in user is a manager.
-- SECURITY DEFINER so it can read profiles without triggering the
-- profiles RLS policies again (which would loop forever).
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

-- True when the current request comes from the app (anon / logged-in user),
-- false when it comes from the dashboard / SQL editor.
create or replace function public.is_app_request()
returns boolean
language sql
stable
as $$
  select current_user in ('anon', 'authenticated');
$$;


-- ---------------------------------------------------------------------
-- 3. Create a profile for every new sign-up (always role = employee)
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
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'department_id', '')::uuid,
    'employee'                       -- never taken from user input
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 4. Users can never change their own role (or anyone's) from the app
-- ---------------------------------------------------------------------

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
as $$
begin
  if public.is_app_request() and new.role is distinct from old.role then
    raise exception 'You are not allowed to change the role'
      using errcode = '42501';
  end if;
  if new.id is distinct from old.id then
    raise exception 'Profile id cannot change' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();


-- ---------------------------------------------------------------------
-- 5. Column rules for use_cases (option A: one BEFORE trigger)
--    * Insert by an employee: status forced to 'Idea', comment cleared.
--    * Update by an employee: status / manager_comment cannot change.
--    * Update by a manager on someone else's row: ONLY status and
--      manager_comment may change.
--    * Nobody can move a use case to another author.
--    * updated_at is set on every change.
-- ---------------------------------------------------------------------

create or replace function public.guard_use_case_columns()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if public.is_app_request() and not public.is_manager() then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'The author of a use case cannot change'
      using errcode = '42501';
  end if;

  if public.is_app_request() then
    if not public.is_manager() then
      if new.status is distinct from old.status
         or new.manager_comment is distinct from old.manager_comment then
        raise exception 'Only a manager can change status or manager comment'
          using errcode = '42501';
      end if;
    elsif old.user_id <> auth.uid() then
      -- manager editing another employee's use case
      if new.title                is distinct from old.title
         or new.problem              is distinct from old.problem
         or new.ai_tool              is distinct from old.ai_tool
         or new.department_id        is distinct from old.department_id
         or new.hours_saved_per_week is distinct from old.hours_saved_per_week
         or new.created_at           is distinct from old.created_at then
        raise exception 'Managers can only change status and manager comment on other people''s use cases'
          using errcode = '42501';
      end if;
    end if;
  end if;

  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger use_cases_guard_columns
  before insert or update on public.use_cases
  for each row execute function public.guard_use_case_columns();


-- ---------------------------------------------------------------------
-- 6. Row Level Security
-- ---------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments: everyone can read. "anon" is included because the
-- sign-up form (before login) shows the department dropdown.
-- Department names are not sensitive. Nobody can write from the app.
create policy "Departments are readable"
  on public.departments for select
  to anon, authenticated
  using (true);

-- profiles: read your own; managers read all (to show author names).
create policy "Read own profile or any if manager"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

-- profiles: update your own (name, department). Role is blocked by trigger.
create policy "Update own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- No insert policy: profiles are created only by handle_new_user().
-- No delete policy: profiles go away when the auth user is deleted.

-- use_cases: employees see their own; managers see all.
create policy "Read own use cases or all if manager"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

-- use_cases: anyone logged in can create, but only as themselves.
create policy "Create own use cases"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- use_cases: update own rows; managers can update any row
-- (the trigger limits managers to status / comment on other rows).
create policy "Update own use cases or any if manager"
  on public.use_cases for update
  to authenticated
  using      (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

-- use_cases: delete only your own.
create policy "Delete own use cases"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 7. Seed departments
-- ---------------------------------------------------------------------

insert into public.departments (name) values
  ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT');

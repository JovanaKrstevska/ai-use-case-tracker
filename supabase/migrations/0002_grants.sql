-- =====================================================================
-- 0002_grants.sql
-- This Supabase project does not grant table access to the API roles
-- automatically, so we grant exactly what the app needs.
-- Grants say WHICH ACTIONS a role may attempt; RLS policies (0001) still
-- decide WHICH ROWS, and triggers still decide WHICH COLUMNS.
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- departments: read-only for everyone (sign-up form needs it before login)
grant select on public.departments to anon, authenticated;

-- profiles: logged-in users read (RLS: own / all for managers) and
-- update their own name and department (trigger blocks role changes).
-- No insert/delete: handle_new_user() creates profiles.
grant select, update on public.profiles to authenticated;

-- use_cases: full CRUD for logged-in users, limited by RLS + trigger.
grant select, insert, update, delete on public.use_cases to authenticated;

-- helper functions used inside policies and triggers
grant execute on function public.is_manager()     to authenticated;
grant execute on function public.is_app_request() to anon, authenticated;

-- logged-out users get nothing on profiles and use_cases
revoke all on public.profiles  from anon;
revoke all on public.use_cases from anon;

notify pgrst, 'reload schema';

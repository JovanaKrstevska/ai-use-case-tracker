# AI Use-Case Tracker

Employees log how they use AI at work; a manager reviews the entries and sees a dashboard of hours saved per week by AI tool and by department.

## Stack

- **Frontend:** Vite + React 19 (JavaScript, no TypeScript), React Router, Tailwind CSS v4 (via `@tailwindcss/vite`)
- **Backend:** Supabase (Postgres, Auth with email + password, Row Level Security) through `@supabase/supabase-js`
- **Hosting:** Netlify, auto-deploys from `main` on GitHub. Supabase free tier.

## Commands

```bash
npm install        # install dependencies
npm run dev        # local dev server at http://localhost:5173
npm run build      # production build into dist/ (must pass before every PR)
npm run preview    # serve the production build locally
npm run lint       # oxlint
npm run seed       # add sample data through the API (needs .env + demo manager); safe to re-run
```

Node is installed through nvm. If `node` is not found, run `source ~/.nvm/nvm.sh` first.

## Environment

Copy `.env.example` to `.env` and fill in:

- `VITE_SUPABASE_URL`: the Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: the anon/publishable key (`sb_publishable_...`)

The same two variables are set in the Netlify site settings.

## Folder structure

```
src/
  main.jsx            entry point
  App.jsx             router and layout
  index.css           Tailwind import
  lib/supabase.js     the single Supabase client: import it from here, never create another
  lib/auth.jsx        AuthProvider + useAuth(): session, profile, isManager, signOut
  lib/constants.js    AI_TOOLS, STATUSES, STATUS_STYLES, GITHUB_URL, DEMO_MANAGER
  lib/dashboard.js    pure stat functions for the dashboard (no Supabase, no React)
  lib/ui.js           shared Tailwind class strings (inputClass, buttonClass…) and formatHours
  components/         Layout (nav + footer), ProtectedRoute, AuthCard, Footer, StatusBadge, ReviewCard, StatCard, StatTable
  pages/              one file per route (see Routes)
public/_redirects     SPA fallback for Netlify: /* /index.html 200
scripts/              node scripts (seed-sample-data.mjs: sample employees + 14 use cases via the API)
supabase/migrations/  SQL for schema, triggers, RLS policies and grants, numbered in order
.claude/skills/       custom Claude Code skills for this project
```

## Routes

| Path | Page | Who |
|---|---|---|
| `/login`, `/signup` | Login, Signup | everyone |
| `/` | MyUseCases: own use cases, newest first | logged in |
| `/use-cases/new`, `/use-cases/:id/edit` | UseCaseForm (create + edit) | logged in, own rows only |
| `/review` | Review: all use cases, filters in the URL, status + comment per card (ReviewCard) | manager |
| `/dashboard` | Dashboard: StatCard / StatTable fed by pure functions in `lib/dashboard.js` | manager |

Wrap logged-in routes in `<ProtectedRoute />`, manager routes in `<ProtectedRoute managerOnly />`.

## Database (Supabase)

Keep these table and column names exactly as they are.

- **departments**: `id` uuid PK, `name` text
- **profiles**: `id` uuid PK → `auth.users`, `full_name`, `department_id` → departments, `role` (`employee` | `manager`, default `employee`), `created_at`
- **use_cases**: `id`, `user_id` → profiles, `title`, `problem`, `ai_tool` (`ChatGPT` | `Claude` | `Copilot` | `Gemini` | `Other`), `department_id` → departments, `hours_saved_per_week` numeric ≥ 0, `status` (`Idea` | `Testing` | `In use` | `Rejected`, default `Idea`), `manager_comment`, `created_at`, `updated_at`

Roles: every sign-up is an `employee`. `manager` is set by hand in the Supabase dashboard only.

Migrations are run by hand: paste the file into the Supabase SQL editor (role: postgres) and click Run. This project does **not** auto-grant new tables to the API roles, so every new table needs explicit `grant` statements (see `0002_grants.sql`), or the app gets "permission denied".

Queries: pages that show "my" data must filter `.eq('user_id', user.id)` explicitly, because RLS lets managers read every row. Join names with PostgREST embeds, e.g. `select('*, departments(name), profiles(full_name)')`.

## Dashboard metrics

To add or change one, use the `new-dashboard-card` skill (`.claude/skills/new-dashboard-card/SKILL.md`).

- **Hours saved per week** (`totalInUseHours`): sum of `hours_saved_per_week` over use cases with status `In use`.
- **Use cases in use** (`inUseCount`) and **Total use cases**: row counts (In use / all).
- **Use cases per status** (`countByStatus`): count of all use cases per status, fixed order, zeros included.
- **Hours saved per week by department** (`hoursByDepartment`): In use count and hours per department, every department listed, most hours first.
- **Most used AI tools** (`toolUsage`): count of use cases per tool over all statuses, most used first, plus In use hours per tool.

## Rules for Claude Code

1. **Security lives in the database.** Every permission rule is enforced by RLS policies or triggers. Hiding UI is only for convenience and never counts as security.
2. RLS must be enabled on every table. Employees can only read, write and delete their own use cases. Only managers can change `status` and `manager_comment`. Nobody can change their own `role`.
3. **Never** use or reference the `service_role` key in frontend code, the repo or Netlify. The frontend uses only the anon key from `import.meta.env`.
4. Never commit `.env`. When you add a new environment variable, add its name to `.env.example` with no value.
5. Every schema change is a new numbered SQL file in `supabase/migrations/` (for example `0002_add_category.sql`). Never edit a migration that has already been run.
6. Git: one branch per feature (`feature/<name>`), merged into `main` through a GitHub pull request. `main` must always build and deploy. Write small commits with messages that say what changed.
7. Run `npm run build` before declaring a feature done.
8. Keep it simple: plain React state and hooks, no extra state libraries. Tailwind utility classes for styling.
9. AI tools, statuses and other fixed lists are defined once in `src/lib/constants.js` and must match the database check constraints.
10. Update this file when the stack, structure or conventions change.

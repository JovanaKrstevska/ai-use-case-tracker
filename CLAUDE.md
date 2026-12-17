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
  components/         reusable UI (layout, footer, protected route, forms)
  pages/              one file per route (Login, Signup, MyUseCases, Review, Dashboard)
public/_redirects     SPA fallback for Netlify: /* /index.html 200
supabase/migrations/  SQL for schema, triggers, RLS policies and seed data, numbered in order
.claude/skills/       custom Claude Code skills for this project
```

## Database (Supabase)

Keep these table and column names exactly as they are.

- **departments**: `id` uuid PK, `name` text
- **profiles**: `id` uuid PK → `auth.users`, `full_name`, `department_id` → departments, `role` (`employee` | `manager`, default `employee`), `created_at`
- **use_cases**: `id`, `user_id` → profiles, `title`, `problem`, `ai_tool` (`ChatGPT` | `Claude` | `Copilot` | `Gemini` | `Other`), `department_id` → departments, `hours_saved_per_week` numeric ≥ 0, `status` (`Idea` | `Testing` | `In use` | `Rejected`, default `Idea`), `manager_comment`, `created_at`, `updated_at`

Roles: every sign-up is an `employee`. `manager` is set by hand in the Supabase dashboard only.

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

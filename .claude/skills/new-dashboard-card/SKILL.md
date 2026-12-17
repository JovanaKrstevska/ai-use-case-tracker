---
name: new-dashboard-card
description: Add a new number, card or table to the manager dashboard of the AI Use-Case Tracker, following the project's conventions (pure stat function in src/lib/dashboard.js, StatCard/StatTable UI, clear label saying which rows count, SQL cross-check against Supabase). Use when asked to add, change or fix a dashboard metric, e.g. "add a card for average hours per use case" or "show use cases per category on the dashboard".
---

# New dashboard card

The manager dashboard (`/dashboard`, `src/pages/Dashboard.jsx`) shows numbers computed from the
`use_cases` table. Every metric follows the same four-part pattern so the numbers are easy to check
against the database. The grader checks that "the dashboard shows numbers that match the data",
so step 4 (verify) is not optional.

## How the dashboard gets its data

- `Dashboard.jsx` runs **one** Supabase query for all use cases, plus the departments list:
  `select('id, status, ai_tool, hours_saved_per_week, department_id')`, and departments
  with `select('id, name')`. Department names are joined in the stat function via `department_id`.
- RLS returns every row to a manager, so no extra filter is needed. Do **not** add new queries per card.
  If the new metric needs a column that is not selected yet, add it to that one `select`.
- All maths happens in pure functions in `src/lib/dashboard.js`. Components never compute stats inline.

## Steps

### 1. Define the metric precisely

Before writing code, write down in one sentence:
- **What is counted or summed** (number of use cases, or `hours_saved_per_week`).
- **Which rows count**: all statuses, or only `In use`? Hours are "saved" only when the use case is
  `In use`, so hour metrics use `In use` rows unless the user says otherwise. Counts usually use all rows.
- **How it is grouped** (none, by status, by department, by tool…) and **sorted**.

If the request is ambiguous on any of these, ask the user before building.

### 2. Add a pure function to `src/lib/dashboard.js`

- Name it after what it returns: `totalInUseHours`, `countByStatus`, `hoursByDepartment`, `toolUsage`.
- Signature: `(useCases, extra?) => result`. No Supabase calls, no React, no side effects.
- Use `Number(row.hours_saved_per_week)`: Postgres `numeric` can arrive as a string.
- Round only for display (`formatHours` / `formatNumber` in `src/lib/ui.js`), never inside the function.
- Grouped results are arrays of plain objects, already sorted, e.g. `[{ label, count, hours }]`.
- Include zero rows for fixed lists (every status in `STATUSES`, every department, every tool in `AI_TOOLS`)
  so the manager sees "0" instead of a missing row.
- Fixed lists come from `src/lib/constants.js`; never hard-code `'In use'` twice. Use the `IN_USE` constant.

### 3. Render it in `src/pages/Dashboard.jsx`

- A single number → `<StatCard label="…" value={…} hint="…" />` in the top card grid.
- A grouped breakdown → `<StatTable title="…" subtitle="…" columns={[…]} rows={…} />`.
- The `hint` / `subtitle` must say which rows count, e.g. "Only use cases with status In use".
- Compute with `useMemo(() => fn(useCases), [useCases])`.
- Keep Tailwind styling consistent with the existing cards. Charts are optional; numbers are enough.

### 4. Verify the numbers match the database

1. `npm run lint` and `npm run build` must pass.
2. Write the equivalent SQL and give it to the user to run in the Supabase SQL editor, then compare
   it with what the dashboard shows. Templates:

   ```sql
   -- single number (example: total In use hours)
   select coalesce(sum(hours_saved_per_week), 0) from use_cases where status = 'In use';

   -- grouped (example: hours by department, In use only)
   select d.name, count(u.id) as use_cases, coalesce(sum(u.hours_saved_per_week), 0) as hours
   from departments d
   left join use_cases u on u.department_id = d.id and u.status = 'In use'
   group by d.name order by hours desc, d.name;
   ```

3. If the numbers differ, fix the function, not the SQL.

### 5. Document it

Add the metric to the "Dashboard metrics" list in `CLAUDE.md` with its one-sentence definition from step 1.

---
name: new-dashboard-card
description: Add a new number, list or table ("card") to the manager Dashboard of the AI Use-Case Tracker, following the project's conventions. Use when asked to add, change or fix a dashboard metric, e.g. "show hours by tool", "add a card for average hours", "count rejected use cases".
---

# new-dashboard-card

Adds one card to the manager Dashboard (`/dashboard`). Every card follows the same
three-part pattern, so the dashboard stays consistent and easy to check:

1. **A pure calculation function** in `src/lib/dashboardStats.js`
2. **A `<StatCard>`** in `src/pages/Dashboard.jsx` that shows the result
3. **A SQL check** the owner can run in Supabase to confirm the number matches the data

## Files involved

| File | Role |
|---|---|
| `src/lib/dashboardStats.js` | `DASHBOARD_SELECT` (columns loaded once) + one function per card |
| `src/components/StatCard.jsx` | The card UI. Props: `title`, `hint`, and either `value` (big number) or `rows` (a list) |
| `src/pages/Dashboard.jsx` | Loads the use cases once, calls the stat functions, lays out the cards |
| `src/lib/constants.js` | `AI_TOOLS`, `STATUSES`, `STATUS_STYLES`. Always use these, never retype the strings |

## Steps

### 1. Understand the metric
Write down in one sentence what the card counts. Decide, and say in the card's `hint`:
- **Which statuses count.** Hours saved are "real" only for status `In use`. Use the constant
  `IN_USE` from `dashboardStats.js`. Counts of use cases usually include all statuses.
- **Number or list.** One number → `value`. A breakdown (per status, per department, per tool) → `rows`.
- **Zero rows.** Breakdowns over a fixed list (`STATUSES`, `AI_TOOLS`, departments) show every
  item, including zeros, so the manager sees the whole picture.

### 2. Add the calculation to `src/lib/dashboardStats.js`
- Export one **pure function**: input is the `useCases` array (plus `departments` if needed),
  output is a number or an array of `{ label, value, badgeClass? }`. No Supabase calls, no React.
- Always convert hours with `Number(u.hours_saved_per_week)`; the database type is `numeric`.
- Round hours for display with `roundHours()` (one decimal).
- Sort breakdowns biggest first unless the list has a natural order (statuses keep `STATUSES` order).
- If the metric needs a column that is not loaded yet, add it to `DASHBOARD_SELECT`.
  Do not add a second query.
- Add a short comment above the function saying what it counts.

### 3. Show it in `src/pages/Dashboard.jsx`
- Call the function inside the `useMemo` that builds `stats`.
- Add a `<StatCard>` to the grid:
  - `title`: short, plain words ("Hours saved per week")
  - `hint`: what is counted, e.g. "Only use cases with status In use"
  - `value={...}` with `unit` for a single number, or `rows={...}` for a breakdown
- Single-number cards go in the top row; breakdown cards go in the grid below.
- Styling: use only the design tokens (`bg-mint`, `text-muted`, `border-line`, …) and the
  status colors from `STATUS_STYLES`. No raw hex colors, no heavy shadows.

### 4. Security check
The dashboard is manager-only (`<ProtectedRoute requireManager />`) and reads `use_cases`,
which RLS limits to managers for "all rows". Never use the service_role key and never add a
policy just to make a card work.

### 5. Verify
- `npm run lint` and `npm run build` must pass.
- Give the owner a SQL query to run in the Supabase SQL Editor that computes the same number,
  and put it as a comment above the function. Example for total hours:
  ```sql
  select coalesce(sum(hours_saved_per_week), 0) from use_cases where status = 'In use';
  ```
- Open `/dashboard` as a manager and compare.

### 6. Keep docs in step
If the card adds a new file or concept, update the Dashboard section of `CLAUDE.md`.

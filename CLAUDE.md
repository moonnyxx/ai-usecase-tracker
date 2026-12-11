# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

**AI Use-Case Tracker.** Employees log the ways they use AI at work; a manager reviews them.
The app shows how many hours per week AI saves the company, by tool and by department.

Two roles:
- **employee**: every new sign-up. Creates, sees, edits and deletes only their own use cases.
  Sees status and manager comment but cannot change them.
- **manager**: set by hand in the Supabase dashboard, never chosen by the user. Sees all use
  cases, filters them (status, department), changes status, writes a comment, sees the dashboard.

Deployed on Netlify (auto-deploy from `main`), backend on Supabase. Free tiers only.

## Stack

- Vite + React (JavaScript, `.jsx`, no TypeScript)
- Tailwind CSS v4 via `@tailwindcss/vite` (config lives in `src/index.css` under `@theme`, there is no `tailwind.config.js`)
- `@supabase/supabase-js` for auth and database
- Linting: oxlint (`npm run lint`)

## Commands

```bash
npm install        # install dependencies (first time, or after pulling)
npm run dev        # start local dev server at http://localhost:5173
npm run build      # production build into dist/ (what Netlify runs)
npm run preview    # serve the production build locally
npm run lint       # check code with oxlint
```

Before running locally: copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` from Supabase → Project Settings → API.

## Folder structure

```
.
├── CLAUDE.md                 # this file
├── .env.example              # env variable names, no values (committed)
├── .env                      # real values (NOT committed, in .gitignore)
├── index.html                # Vite entry HTML
├── vite.config.js            # Vite + React + Tailwind plugins
├── public/
│   └── _redirects            # Netlify SPA rule: /* /index.html 200
├── src/
│   ├── main.jsx              # React entry point (BrowserRouter + AuthProvider)
│   ├── App.jsx               # routes: which URL shows which page
│   ├── index.css             # Tailwind import + design tokens (@theme)
│   ├── context/
│   │   └── AuthContext.jsx   # useAuth(): user, profile, isManager, loading, signOut
│   ├── components/
│   │   ├── Layout.jsx        # header (name, role, log out) + footer (GitHub link)
│   │   ├── ProtectedRoute.jsx# redirects to /login; requireManager for manager pages
│   │   ├── ui.jsx            # Field, inputClass, Button, Alert, Card
│   │   ├── StatusBadge.jsx   # colored status pill
│   │   ├── UseCaseForm.jsx   # create/edit form (employee fields only, no status/comment)
│   │   ├── ReviewItem.jsx    # one use case on Review: status dropdown + comment + Save
│   │   └── StatCard.jsx      # dashboard card: big number (value) or breakdown (rows)
│   ├── pages/
│   │   ├── Login.jsx, SignUp.jsx
│   │   ├── MyUseCases.jsx    # "/" - own use cases, newest first, edit/delete
│   │   ├── UseCaseEditor.jsx # /use-cases/new and /use-cases/:id/edit
│   │   ├── Review.jsx        # /review (manager) - all use cases, filters by status/department
│   │   └── Dashboard.jsx     # /dashboard (manager) - loads use cases once, renders StatCards
│   └── lib/
│       ├── supabase.js       # the single Supabase client, import it from here
│       ├── config.js         # GitHub URL, demo manager credentials (not secret)
│       ├── constants.js      # AI_TOOLS, STATUSES, STATUS_STYLES (match DB checks)
│       ├── useDepartments.js # hook that loads departments for dropdowns
│       └── dashboardStats.js # one pure function per dashboard card + SQL check comment
├── supabase/
│   └── migrations/           # SQL: schema, triggers, RLS policies (numbered files)
└── .claude/
    └── skills/
        └── new-dashboard-card/SKILL.md  # how to add a dashboard card (use it!)
```

## Dashboard

Manager-only page at `/dashboard`. Cards: total hours saved per week (In use only), use
cases in total, use cases per status, hours saved per week by department (In use only),
most used AI tools (count of use cases per tool, all statuses).
Rule: hours count only for status `In use`; counts include all statuses.
**To add or change a card, follow the `new-dashboard-card` skill** (`/new-dashboard-card`).

Routing uses `react-router` (v8, imports from `'react-router'`). New logged-in pages go inside
the `<ProtectedRoute />` group in `App.jsx`; manager-only pages inside
`<ProtectedRoute requireManager />`. Reuse the pieces in `components/ui.jsx` for forms.
Update this section when the structure changes.

## Database (Supabase)

Keep these table and column names exactly as written (shared across the class).

**departments**: `id` uuid PK, `name` text (Sales, Marketing, Finance, HR, IT…)

**profiles**: `id` uuid PK → `auth.users`, `full_name` text (entered at sign-up),
`department_id` uuid → departments, `role` text (`employee` | `manager`, default `employee`),
`created_at` timestamptz default `now()`

**use_cases**: `id` uuid PK, `user_id` uuid → profiles (author), `title` text required,
`problem` text required, `ai_tool` text (`ChatGPT` | `Claude` | `Copilot` | `Gemini` | `Other`),
`department_id` uuid → departments, `hours_saved_per_week` numeric ≥ 0,
`status` text (`Idea` | `Testing` | `In use` | `Rejected`, default `Idea`),
`manager_comment` text optional, `created_at` timestamptz default `now()`,
`updated_at` timestamptz updated on every change

All SQL (schema, triggers, RLS policies, seed data) is saved in `supabase/migrations/` as
numbered files, e.g. `001_schema_rls.sql`, so the database can be rebuilt from the repo.
Every migration must be safe to run more than once (`if not exists`, `create or replace`,
`drop ... if exists`, `on conflict do nothing`). The owner runs them by hand in the Supabase SQL Editor.

How the rules are enforced (see `001_schema_rls.sql`):
- **Sign-up**: trigger `on_auth_user_created` creates the profile with role `employee`. The
  frontend must pass the form data as metadata:
  `supabase.auth.signUp({ email, password, options: { data: { full_name, department_id } } })`.
- **Status / comment**: trigger `protect_use_case_review_fields` (the option chosen over a
  database function). Employees' inserts are forced to `Idea` with no comment; employees get an
  error if they change `status` or `manager_comment`. A manager editing someone else's row may
  change only those two columns.
- **Role**: trigger `protect_profile_role` blocks role changes from the app.
- Both guards let through requests from the Supabase dashboard / service_role
  (`is_app_request()` is false), so roles can be set by hand in the Table Editor.
- `is_manager()` is a SECURITY DEFINER helper used in policies (avoids RLS recursion).
- `departments` is readable by `anon` too, because the sign-up form needs the list before login.
- Employees cannot read other people's profiles; managers can (for author names).

## Rules for Claude Code

### Security (most important)
- Security lives in the **database**, not the frontend. Hiding a button is not security.
- Row Level Security is ON for every table.
- Employees can read/create/edit/delete only their own use cases.
- Employees cannot change `status` or `manager_comment`, even on their own rows. RLS is per row,
  not per column, so enforce this with a trigger or database function. **Explain the options to
  the user before writing one.**
- Managers can read all use cases and update `status` and `manager_comment`.
- Users can never change their own `role`. New profiles always get `employee`.
- All logged-in users can read `departments`.
- The frontend uses **only** the anon (publishable) key. The `service_role` key never goes into
  frontend code, the repo, or Netlify.
- Never commit `.env`. Only `.env.example` (names, no values).

### Git workflow
- `main` must always be deployable (`npm run build` must pass).
- Each feature gets its own branch: `feature/auth`, `feature/use-case-form`,
  `feature/manager-review`, `feature/dashboard`, …
- Merge into `main` only through a pull request on GitHub.
- Commit often, with messages that say what changed.

### Code conventions
- Import Supabase only via `import { supabase } from './lib/supabase'` (adjust path). Never create a second client.
- Env variables are read with `import.meta.env.VITE_*`.
- Use the exact status and AI tool strings listed above; keep them in one constants file once features start.
- Pages behind login must redirect to the login page when the user is not logged in.
- Keep components small and readable. The owner is a beginner: explain changes in simple words.
- Do not build features that were not asked for.

### Design
- Minimal and clean, lots of white space, rounded corners, thin borders, no heavy shadows.
- Font: **Skola Sans** with a sans-serif fallback (set as `--font-sans` in `src/index.css`).
- Soft pastel colors. Use the tokens from `src/index.css` instead of raw hex values:
  `canvas`, `surface`, `ink`, `muted`, `line`, `lavender`, `lavender-strong`, `mint`, `peach`,
  `sky`, `rose`, `butter` (e.g. `bg-mint`, `text-muted`, `border-line`).
- Status colors: Idea → `sky`, Testing → `peach`, In use → `mint`, Rejected → `rose`.

## Deployment checklist
- Netlify: connected to the GitHub repo; env vars `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` set in site settings; build command `npm run build`, publish dir `dist`.
- `public/_redirects` contains `/* /index.html 200` (prevents 404 on refresh).
- Supabase: Site URL = Netlify URL; email confirmation OFF; keep project active (free projects pause after ~1 week idle).
- Login page shows the demo manager email and password. Footer links to the GitHub repo.

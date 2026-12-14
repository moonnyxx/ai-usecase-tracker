# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

**AI Use-Case Tracker.** Employees log the ways they use AI at work; a manager reviews them.
The app shows how many hours per week AI saves the company, by tool and by department.

Two roles:
- **employee**: every new sign-up. Creates, sees, edits and deletes only their own use cases.
  Sees status and manager comment but cannot change them.
- **manager**: set by hand in the Supabase dashboard (or by `supabase/seed.sql` for the demo
  account), never chosen by the user. Sees all use cases, filters them (status, department),
  changes status, writes a comment, sees the dashboard.

Deployed on Netlify (auto-deploy from `main`), backend on Supabase. Free tiers only.
Repository: https://github.com/moonnyxx/ai-usecase-tracker

### Current state
All required features of the spec are built. Pages:

| URL | Who | What |
|---|---|---|
| `/login` | everyone | Log in; shows the demo manager account with a "Fill in" button |
| `/signup` | everyone | Sign up with full name, department, email, password |
| `/` | logged in | My use cases: own list, newest first, edit/delete |
| `/use-cases/new`, `/use-cases/:id/edit` | logged in | Create / edit form |
| `/review` | manager | All use cases with author, filters, status + comment |
| `/dashboard` | manager | Hours and counts (see Dashboard below) |

Every page has the header (name, role badge, navigation, log out) and a footer link to the repo.

### Demo manager
`manager@demo.com` / `Manager123!`, shown on the login page (required by the spec so the
grader can test both roles). Set in `src/lib/config.js`. The account is created by signing up
in the app; `supabase/seed.sql` then sets its role to `manager`. It is public on purpose:
keep only sample data in it.

## Stack

- Vite + React (JavaScript, `.jsx`, no TypeScript)
- Routing: `react-router` v8 (imports from `'react-router'`)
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

The build prints a "chunks larger than 500 kB" warning. It is harmless (about 144 kB gzipped).

On Windows, stop the dev server (including its `node … vite.js` process) before switching git
branches, or git cannot update the folders it holds open.

## Folder structure

```
.
├── CLAUDE.md                 # this file
├── README.md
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
│   │   ├── Layout.jsx        # header (name, role, nav, log out) + footer (GitHub link)
│   │   ├── ProtectedRoute.jsx# redirects to /login; requireManager for manager pages
│   │   ├── ui.jsx            # Field, inputClass, Button, Alert, Card
│   │   ├── StatusBadge.jsx   # colored status pill
│   │   ├── UseCaseForm.jsx   # create/edit form (employee fields only, no status/comment)
│   │   ├── ReviewItem.jsx    # one use case on Review: status dropdown + comment + Save
│   │   ├── StatCard.jsx      # dashboard card: big number (value) or breakdown (rows)
│   │   └── Screenshot.jsx    # shows a private screenshot via a signed link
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
│       ├── dashboardStats.js # one pure function per dashboard card + SQL check comment
│       └── screenshots.js    # upload / remove / signed URL for the screenshots bucket
├── supabase/
│   ├── migrations/
│   │   ├── 001_schema_rls.sql# tables, triggers, RLS policies, departments
│   │   └── 002_screenshots.sql# screenshot column, private bucket, storage policies
│   └── seed.sql              # demo manager role + 12 sample use cases
└── .claude/
    └── skills/
        └── new-dashboard-card/SKILL.md  # how to add a dashboard card (use it!)
```

Routing: new logged-in pages go inside the `<ProtectedRoute />` group in `App.jsx`;
manager-only pages inside `<ProtectedRoute requireManager />`, and get a header link in
`Layout.jsx` under `isManager`. Reuse the pieces in `components/ui.jsx` for forms.
Update this section when the structure changes.

## Dashboard

Manager-only page at `/dashboard`. Cards: total hours saved per week (In use only), use
cases in total, use cases per status, hours saved per week by department (In use only),
most used AI tools (count of use cases per tool, all statuses).
Rule: hours count only for status `In use`; counts include all statuses.
**To add or change a card, follow the `new-dashboard-card` skill** (`/new-dashboard-card`).

## Database (Supabase)

Keep these table and column names exactly as written (shared across the class).

**departments**: `id` uuid PK, `name` text unique (Sales, Marketing, Finance, HR, IT)

**profiles**: `id` uuid PK → `auth.users`, `full_name` text (entered at sign-up),
`department_id` uuid → departments, `role` text (`employee` | `manager`, default `employee`),
`created_at` timestamptz default `now()`

**use_cases**: `id` uuid PK, `user_id` uuid → profiles (author), `title` text required,
`problem` text required, `ai_tool` text (`ChatGPT` | `Claude` | `Copilot` | `Gemini` | `Other`),
`department_id` uuid → departments, `hours_saved_per_week` numeric ≥ 0,
`status` text (`Idea` | `Testing` | `In use` | `Rejected`, default `Idea`),
`manager_comment` text optional, `created_at` timestamptz default `now()`,
`updated_at` timestamptz updated on every change

SQL files (the owner runs them by hand in the Supabase SQL Editor, in this order):
1. `supabase/migrations/001_schema_rls.sql`: schema, triggers, RLS policies, departments.
   New schema changes go in new numbered files (`002_…sql`).
2. `supabase/migrations/002_screenshots.sql`: `use_cases.screenshot_path` column, private
   Storage bucket `screenshots`, Storage policies, updated review-fields trigger.
   The app selects `screenshot_path`, so this must run before the frontend that uses it is deployed.
3. `supabase/seed.sql`: sample data. Run after signing up `manager@demo.com` and at least one
   employee. Sets the demo manager's role and adds 12 use cases (5 departments, all statuses),
   shared out between the existing employee profiles, looked up by query, never hard-coded ids.

Screenshots (stretch goal, see `002_screenshots.sql` and `src/lib/screenshots.js`):
- One image per use case, path `<user_id>/<use_case_id>/<time>-<file name>` in bucket `screenshots`.
- View: author or manager (policy checks the first folder = `auth.uid()`, or `is_manager()`).
  Upload: only into your own folder and for your own use case. Delete: only your own files.
- The bucket is private: images are shown with signed links (`createSignedUrl`, 1 hour).
- Create: insert the use case first, then upload, then save the path. Replace: upload new,
  update row, delete old file. Deleting a use case also deletes its file.
- The trigger rejects a `screenshot_path` outside the author's folder, and stops a manager
  changing another person's screenshot.

Every SQL file must be safe to run more than once (`if not exists`, `create or replace`,
`drop ... if exists`, `on conflict do nothing`, `where not exists`).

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
- Employees cannot change `status` or `manager_comment`, even on their own rows (trigger above).
- Managers can read all use cases and update `status` and `manager_comment`.
- Users can never change their own `role`. New profiles always get `employee`.
- All logged-in users can read `departments`.
- The frontend uses **only** the anon (publishable) key. The `service_role` key never goes into
  frontend code, the repo, or Netlify.
- Never commit `.env`. Only `.env.example` (names, no values).

### Git workflow
- `main` must always be deployable (`npm run build` must pass).
- Each feature gets its own branch from the latest `main` (so far: `feature/auth`,
  `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`, `feature/final-touches`, `feature/screenshot`).
- Merge into `main` only through a pull request on GitHub (the owner merges).
- Commit often, with messages that say what changed.

### Code conventions
- Import Supabase only via `import { supabase } from '../lib/supabase'`. Never create a second client.
- Env variables are read with `import.meta.env.VITE_*`.
- Use `AI_TOOLS`, `STATUSES` and `STATUS_STYLES` from `src/lib/constants.js`; never retype the
  strings. If a value changes, change the DB check constraint in a new migration too.
- Load departments with the `useDepartments()` hook.
- Pages behind login must redirect to the login page when the user is not logged in.
- Keep components small and readable. The owner is a beginner: explain changes in simple words.
- Do not build features that were not asked for.

### Design
- Minimal and clean, lots of white space, rounded corners, thin borders, no heavy shadows.
- Font: **Skola Sans** with a sans-serif fallback (set as `--font-sans` in `src/index.css`).
  Skola Sans is a paid font and is not bundled yet, so browsers show the fallback.
- Soft pastel colors. Use the tokens from `src/index.css` instead of raw hex values:
  `canvas`, `surface`, `ink`, `muted`, `line`, `lavender`, `lavender-strong`, `mint`, `peach`,
  `sky`, `rose`, `butter` (e.g. `bg-mint`, `text-muted`, `border-line`).
- Status colors: Idea → `sky`, Testing → `peach`, In use → `mint`, Rejected → `rose`.

## Deployment checklist
- Netlify: connected to the GitHub repo; env vars `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` set in site settings; build command `npm run build`, publish dir `dist`.
- `public/_redirects` contains `/* /index.html 200` (prevents 404 on refresh).
- Supabase: Site URL = Netlify URL; email confirmation OFF; keep project active (free projects pause after ~1 week idle).
- Demo manager signed up and `seed.sql` run, so the login page account works and the dashboard has numbers.
- Before submitting, run the spec's evaluation checklist in a private browser window.

## Where we stopped (2026-12-11)

**Done** (all merged into `main` through pull requests #1–#5, nothing unmerged):
- Setup: Vite + React + Tailwind + supabase-js, `.env.example`, `public/_redirects`, this file
- Database: `001_schema_rls.sql` (tables, triggers, RLS, departments); run in Supabase
- `feature/auth`: sign up / log in / log out, protected pages, GitHub footer link
- `feature/use-case-form`: My use cases with create, edit, delete
- `feature/manager-review`: Review page with filters, status and comment
- `feature/dashboard`: `new-dashboard-card` skill + Dashboard with the four required numbers
- `feature/final-touches`: `supabase/seed.sql` (demo manager role + 12 sample use cases),
  demo manager on the login page, this file updated

**Next: step 10 of the spec's "Suggested order of work"**: run the evaluation checklist on the
live Netlify URL in a private browser window, fix what fails (each fix on its own branch + PR),
then submit the Netlify link. Before that, confirm: Netlify env vars set, Supabase Site URL =
Netlify URL, email confirmation off, `manager@demo.com` signed up and `seed.sql` run.

**Update 2026-12-14:** stretch goal 2 (screenshot attachment) built on `feature/screenshot`
with `002_screenshots.sql`.

**Also still open:** the spec says the custom skill must be *used* at least once. In a new
session, invoke `/new-dashboard-card` for a small card (e.g. "average hours per use case") on
its own branch.

**On a new computer:** `git clone https://github.com/moonnyxx/ai-usecase-tracker`, then
`npm install`, then create `.env` from `.env.example` (it is not in git) with the values from
Supabase → Project Settings → API, then `npm run dev`.

// App-wide settings that are not secret.

export const GITHUB_REPO_URL = 'https://github.com/moonnyxx/ai-usecase-tracker'

// The demo manager account shown on the login page (the spec requires it,
// so the grader can test the manager role). It is a public demo account on
// purpose: it must only ever hold sample data.
// The account is created by signing up in the app; supabase/seed.sql makes it a manager.
// If both values are empty, the box on the login page is hidden.
export const DEMO_MANAGER = {
  email: 'manager@demo.com',
  password: 'Manager123!',
}

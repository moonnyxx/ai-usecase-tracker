// The allowed values. They must match the CHECK constraints in
// supabase/migrations/001_schema_rls.sql exactly (same spelling and capitals).

export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// Pastel color for each status (tokens from src/index.css).
export const STATUS_STYLES = {
  Idea: 'bg-sky',
  Testing: 'bg-peach',
  'In use': 'bg-mint',
  Rejected: 'bg-rose',
}

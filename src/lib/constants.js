// Must match the check constraints in supabase/migrations.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']
export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const GITHUB_URL = 'https://github.com/JovanaKrstevska/ai-use-case-tracker'

// Shown on the login page so the grader can test the manager role.
// Create this user by signing up, then set role = 'manager' in the Supabase dashboard.
export const DEMO_MANAGER = {
  email: 'manager@demo.com',
  password: 'DemoManager123!',
}

// Tailwind classes for each status badge.
export const STATUS_STYLES = {
  Idea: 'bg-slate-100 text-slate-700',
  Testing: 'bg-amber-100 text-amber-800',
  'In use': 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-700',
}

// The status that counts as "hours actually saved" on the dashboard.
export const IN_USE = 'In use'

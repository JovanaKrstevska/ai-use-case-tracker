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

// Seed sample data through the public API, exactly like real users would.
//
//   npm run seed
//
// 1. Signs up sample employees (one per department) with random passwords.
// 2. Each employee creates their own use cases (they start as Idea).
// 3. The demo manager reviews them: sets status and a comment.
//
// Uses only the anon key from .env and the demo manager login, so every RLS
// policy and trigger applies. Safe to run again: existing sample users and
// use cases (matched by title) are skipped.
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { DEMO_MANAGER } from '../src/lib/constants.js'

const URL = process.env.VITE_SUPABASE_URL
const KEY = process.env.VITE_SUPABASE_ANON_KEY
if (!URL || !KEY) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Run with: npm run seed')
  process.exit(1)
}
const newClient = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })

// Sample employees. Passwords are random and not stored: nobody logs in as them.
const EMPLOYEES = [
  { email: 'sample.sales@example.com', full_name: 'Ana Petrova', department: 'Sales' },
  { email: 'sample.marketing@example.com', full_name: 'Marko Nikolov', department: 'Marketing' },
  { email: 'sample.finance@example.com', full_name: 'Elena Stojanova', department: 'Finance' },
  { email: 'sample.hr@example.com', full_name: 'Sara Trajkovska', department: 'HR' },
  { email: 'sample.it@example.com', full_name: 'David Ilievski', department: 'IT' },
]

// [author email, title, problem, ai_tool, hours/week, status, manager comment]
const USE_CASES = [
  ['sample.sales@example.com', 'Drafting follow-up emails after sales calls',
    'Writing a personalised follow-up after every call took 10–15 minutes. I paste my call notes and get a draft in seconds, then edit tone and details.',
    'ChatGPT', 4, 'In use', 'Great time saver. Please share your prompt with the team.'],
  ['sample.sales@example.com', 'Summarising RFP documents',
    'RFPs are 40+ pages. AI summarises the requirements and deadlines into a one-page checklist so I can decide quickly whether to bid.',
    'Claude', 3, 'In use', null],
  ['sample.sales@example.com', 'Researching prospects before meetings',
    'Collecting company news and key people before a first meeting. AI pulls a short briefing from public sources.',
    'Gemini', 1.5, 'Testing', 'Check the facts before meetings. Let us review in a month.'],
  ['sample.marketing@example.com', 'First drafts of blog posts',
    'Getting from a blank page to a first draft took most of a day. AI gives a structured outline and draft I then rewrite in our voice.',
    'Claude', 5, 'In use', 'Keep the human edit step. Quality is good.'],
  ['sample.marketing@example.com', 'Social media post variations',
    'We need 5–10 variations of every campaign message for different channels. AI generates options in seconds.',
    'ChatGPT', 2, 'In use', null],
  ['sample.marketing@example.com', 'Generating campaign images',
    'Creating draft visuals for campaign ideas before briefing the designer.',
    'Other', 1, 'Rejected', 'Brand guidelines do not allow AI-generated images in campaigns yet.'],
  ['sample.finance@example.com', 'Explaining budget variances',
    'Every month I write commentary on why actuals differ from budget. AI drafts the explanation from the variance table.',
    'Copilot', 3, 'In use', 'Approved. Numbers must still be checked by the controller.'],
  ['sample.finance@example.com', 'Writing Excel formulas and macros',
    'Complex lookups and cleanup macros used to take trial and error. Copilot writes and explains the formulas.',
    'Copilot', 2.5, 'In use', null],
  ['sample.finance@example.com', 'Categorising expense reports',
    'Matching expense lines to the right cost category by hand.',
    'ChatGPT', 2, 'Idea', null],
  ['sample.hr@example.com', 'Writing job descriptions',
    'New roles need clear, inclusive job descriptions. AI drafts them from a short list of responsibilities.',
    'Claude', 2, 'In use', 'Good. Please run the final text past legal for new role types.'],
  ['sample.hr@example.com', 'Answering common policy questions',
    'Employees ask the same questions about leave and benefits. An AI assistant could answer from the handbook.',
    'Gemini', 3, 'Testing', 'Testing with a small group first. Watch for wrong answers.'],
  ['sample.it@example.com', 'Code review assistance',
    'AI reviews pull requests for bugs and style before a human reviewer looks at them.',
    'Copilot', 4, 'In use', null],
  ['sample.it@example.com', 'Writing internal documentation',
    'Turning setup notes and scripts into readable how-to guides for the helpdesk.',
    'Claude', 2, 'In use', 'Very useful for onboarding.'],
  ['sample.it@example.com', 'Triaging helpdesk tickets',
    'Sorting incoming tickets by urgency and team. AI could suggest a category and priority.',
    'ChatGPT', 3, 'Idea', null],
]

async function main() {
  const anon = newClient()
  const { data: depts, error: deptErr } = await anon.from('departments').select('id, name')
  if (deptErr) throw deptErr
  const deptId = Object.fromEntries(depts.map((d) => [d.name, d.id]))

  const manager = newClient()
  const { error: mErr } = await manager.auth.signInWithPassword(DEMO_MANAGER)
  if (mErr) throw new Error(`Demo manager login failed: ${mErr.message}`)

  const { data: existing } = await manager.from('use_cases').select('title')
  const existingTitles = new Set(existing.map((u) => u.title))

  let created = 0
  let skipped = 0
  for (const emp of EMPLOYEES) {
    const mine = USE_CASES.filter((u) => u[0] === emp.email && !existingTitles.has(u[1]))
    skipped += USE_CASES.filter((u) => u[0] === emp.email).length - mine.length
    if (mine.length === 0) continue

    const client = newClient()
    const { data, error } = await client.auth.signUp({
      email: emp.email,
      password: randomBytes(18).toString('base64url'),
      options: { data: { full_name: emp.full_name, department_id: deptId[emp.department] } },
    })
    if (error || !data.session) {
      console.warn(`Skipping ${emp.email}: ${error?.message ?? 'no session'} (already exists with another password?)`)
      skipped += mine.length
      continue
    }

    for (const [, title, problem, ai_tool, hours, status, comment] of mine) {
      const { data: row, error: insErr } = await client
        .from('use_cases')
        .insert({ title, problem, ai_tool, department_id: deptId[emp.department], hours_saved_per_week: hours })
        .select('id')
        .single()
      if (insErr) throw new Error(`${title}: ${insErr.message}`)

      if (status !== 'Idea' || comment) {
        const { error: upErr } = await manager
          .from('use_cases')
          .update({ status, manager_comment: comment })
          .eq('id', row.id)
        if (upErr) throw new Error(`Review of ${title}: ${upErr.message}`)
      }
      created++
      // Small gap so created_at differs and "newest first" ordering is visible.
      await new Promise((r) => setTimeout(r, 150))
    }
    console.log(`${emp.full_name} (${emp.department}): ${mine.length} use cases`)
  }

  console.log(`\nDone: ${created} created, ${skipped} already there.`)
}

main().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})

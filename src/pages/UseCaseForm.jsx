import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../lib/auth'
import { AI_TOOLS } from '../lib/constants'
import { supabase } from '../lib/supabase'
import { buttonClass, inputClass, labelClass, secondaryButtonClass } from '../lib/ui'

const EMPTY = { title: '', problem: '', ai_tool: '', department_id: '', hours_saved_per_week: '' }

// Used for both /use-cases/new and /use-cases/:id/edit.
export default function UseCaseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ ...EMPTY, department_id: profile?.department_id ?? '' })
  const [review, setReview] = useState(null) // status + manager comment, read-only
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError('Could not load departments: ' + error.message)
        else setDepartments(data)
      })
  }, [])

  useEffect(() => {
    if (!isEdit) return
    supabase
      .from('use_cases')
      .select('title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment')
      .eq('id', id)
      .eq('user_id', user.id) // only your own use cases are editable here
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else if (!data) setError('Use case not found.')
        else {
          setForm({
            title: data.title,
            problem: data.problem,
            ai_tool: data.ai_tool,
            department_id: data.department_id ?? '',
            hours_saved_per_week: String(data.hours_saved_per_week),
          })
          setReview({ status: data.status, manager_comment: data.manager_comment })
        }
        setLoading(false)
      })
  }, [id, isEdit, user.id])

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const hours = Number(form.hours_saved_per_week)
    if (!form.title.trim()) return setError('Title is required.')
    if (!form.problem.trim()) return setError('Please describe the problem it solves.')
    if (!form.ai_tool) return setError('Please choose the AI tool you used.')
    if (!form.department_id) return setError('Please choose a department.')
    if (form.hours_saved_per_week === '' || Number.isNaN(hours) || hours < 0) {
      return setError('Hours saved per week must be 0 or more.')
    }

    // Only the editable fields are sent. status and manager_comment are never
    // sent from this form (the database would reject them anyway).
    const payload = {
      title: form.title.trim(),
      problem: form.problem.trim(),
      ai_tool: form.ai_tool,
      department_id: form.department_id,
      hours_saved_per_week: hours,
    }

    setSaving(true)
    const { error } = isEdit
      ? await supabase.from('use_cases').update(payload).eq('id', id)
      : await supabase.from('use_cases').insert(payload)
    setSaving(false)
    if (error) return setError(error.message)
    navigate('/', { state: { flash: isEdit ? 'Use case updated.' : 'Use case created with status Idea.' } })
  }

  if (loading) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/" className="text-sm text-indigo-600 hover:underline">← Back to my use cases</Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold text-slate-800">
        {isEdit ? 'Edit use case' : 'New use case'}
      </h1>

      {review && (
        <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4 text-sm">
          <p className="flex items-center gap-2 text-slate-700">
            <span className="font-medium">Status:</span> <StatusBadge status={review.status} />
            <span className="text-slate-500">(set by your manager)</span>
          </p>
          {review.manager_comment && (
            <p className="mt-2 text-slate-700">
              <span className="font-medium">Manager comment:</span> {review.manager_comment}
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block">
          <span className={labelClass}>Title *</span>
          <input required maxLength={150} value={form.title} onChange={update('title')}
            placeholder="e.g. Drafting customer follow-up emails" className={inputClass} />
        </label>

        <label className="block">
          <span className={labelClass}>Problem it solves *</span>
          <textarea required rows={5} value={form.problem} onChange={update('problem')}
            placeholder="What took time before, and how does AI help?" className={inputClass} />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>AI tool used *</span>
            <select required value={form.ai_tool} onChange={update('ai_tool')} className={inputClass}>
              <option value="">Choose a tool…</option>
              {AI_TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>Department *</span>
            <select required value={form.department_id} onChange={update('department_id')} className={inputClass}>
              <option value="">Choose a department…</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>

        <label className="block sm:w-1/2">
          <span className={labelClass}>Hours saved per week *</span>
          <input type="number" required min="0" step="0.5" value={form.hours_saved_per_week}
            onChange={update('hours_saved_per_week')} placeholder="e.g. 2.5" className={inputClass} />
        </label>

        {!isEdit && (
          <p className="text-sm text-slate-500">New use cases start with status <StatusBadge status="Idea" />. Your manager reviews them.</p>
        )}

        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={buttonClass}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create use case'}
          </button>
          <Link to="/" className={secondaryButtonClass}>Cancel</Link>
        </div>
      </form>
    </div>
  )
}

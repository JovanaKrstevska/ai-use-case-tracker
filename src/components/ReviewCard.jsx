import { useState } from 'react'
import { STATUSES } from '../lib/constants'
import { supabase } from '../lib/supabase'
import { buttonClass, formatHours, inputClass } from '../lib/ui'
import StatusBadge from './StatusBadge'

const COMMENT_MAX = 500

// One use case in the manager review list, with its own status + comment editor.
export default function ReviewCard({ useCase, onSaved }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'ok' | 'error', text }

  const savedComment = useCase.manager_comment ?? ''
  const dirty = status !== useCase.status || comment.trim() !== savedComment

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    // Managers may only change these two columns on other people's rows;
    // the database trigger enforces that.
    const { data, error } = await supabase
      .from('use_cases')
      .update({ status, manager_comment: comment.trim() || null })
      .eq('id', useCase.id)
      .select('status, manager_comment, updated_at')
      .single()
    setSaving(false)
    if (error) return setMessage({ type: 'error', text: error.message })
    setComment(data.manager_comment ?? '')
    setMessage({ type: 'ok', text: 'Saved' })
    onSaved({ ...useCase, ...data })
  }

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold text-slate-800">{useCase.title}</h2>
        <StatusBadge status={useCase.status} />
      </div>
      <p className="mt-1 text-sm text-slate-600">
        by <span className="font-medium text-slate-800">{useCase.profiles?.full_name || 'Unknown'}</span>
        {' · '}{useCase.departments?.name ?? 'No department'}
        {' · '}<span className="font-medium">{useCase.ai_tool}</span>
        {' · '}{formatHours(useCase.hours_saved_per_week)}
        {' · '}{new Date(useCase.created_at).toLocaleDateString()}
      </p>
      <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{useCase.problem}</p>

      <form onSubmit={handleSave} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[10rem_1fr_auto] sm:items-start">
        <label className="block">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Manager comment <span className="normal-case text-slate-400">({comment.length}/{COMMENT_MAX})</span>
          </span>
          <textarea rows={2} maxLength={COMMENT_MAX} value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Short feedback for the employee (optional)" className={inputClass} />
        </label>
        <div className="flex items-center gap-2 sm:pt-5">
          <button type="submit" disabled={saving || !dirty} className={buttonClass}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          {message && (
            <span className={`text-sm ${message.type === 'ok' ? 'text-green-700' : 'text-red-700'}`}>{message.text}</span>
          )}
        </div>
      </form>
    </li>
  )
}

import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ReviewCard from '../components/ReviewCard'
import { STATUSES } from '../lib/constants'
import { supabase } from '../lib/supabase'
import { inputClass, secondaryButtonClass } from '../lib/ui'

export default function Review() {
  // Filters live in the URL (?status=Idea&department=<id>) so a refresh keeps them.
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const departmentId = params.get('department') ?? ''

  const [departments, setDepartments] = useState([])
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('departments').select('id, name').order('name')
      .then(({ data }) => setDepartments(data ?? []))
  }, [])

  useEffect(() => {
    let cancelled = false
    // RLS returns every row to a manager; filters are applied in the query.
    let query = supabase
      .from('use_cases')
      .select('id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at, profiles(full_name), departments(name)')
      .order('created_at', { ascending: false })
    if (status) query = query.eq('status', status)
    if (departmentId) query = query.eq('department_id', departmentId)
    query.then(({ data, error }) => {
      if (cancelled) return
      if (error) setError(error.message)
      else {
        setError('')
        setUseCases(data)
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [status, departmentId])

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  // After a save, update the row; drop it if it no longer matches the status filter.
  function handleSaved(updated) {
    setUseCases((list) =>
      list
        .map((u) => (u.id === updated.id ? updated : u))
        .filter((u) => !status || u.status === status),
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">Review use cases</h1>
        <p className="text-sm text-slate-500">All use cases from all employees. Set a status and leave a short comment.</p>
      </div>

      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="block w-44">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Status</span>
          <select value={status} onChange={(e) => setFilter('status', e.target.value)} className={inputClass}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="block w-52">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Department</span>
          <select value={departmentId} onChange={(e) => setFilter('department', e.target.value)} className={inputClass}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        {(status || departmentId) && (
          <button onClick={() => setParams({}, { replace: true })} className={secondaryButtonClass}>Clear filters</button>
        )}
        <p className="ml-auto text-sm text-slate-500">
          {loading ? 'Loading…' : `${useCases.length} use case${useCases.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {error && <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {!loading && useCases.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          No use cases match these filters.
        </div>
      ) : (
        <ul className="space-y-3">
          {useCases.map((u) => (
            <ReviewCard key={u.id} useCase={u} onSaved={handleSaved} />
          ))}
        </ul>
      )}
    </div>
  )
}

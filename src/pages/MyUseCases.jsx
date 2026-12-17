import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { buttonClass, dangerButtonClass, formatHours, secondaryButtonClass } from '../lib/ui'

export default function MyUseCases() {
  const { user } = useAuth()
  const location = useLocation()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [flash] = useState(location.state?.flash)

  // Show the "created/updated" message once, not again after a refresh.
  useEffect(() => {
    if (location.state?.flash) window.history.replaceState({}, '')
  }, [location.state])

  const load = useCallback(async () => {
    // Filter by user_id explicitly: RLS lets managers read every row,
    // but this page is "my" use cases for everyone.
    const { data, error } = await supabase
      .from('use_cases')
      .select('id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at, departments(name)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setUseCases(data)
    setLoading(false)
  }, [user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from Supabase
    load()
  }, [load])

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setDeletingId(useCase.id)
    const { error } = await supabase.from('use_cases').delete().eq('id', useCase.id)
    setDeletingId(null)
    if (error) return setError(error.message)
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">My use cases</h1>
          <p className="text-sm text-slate-500">How you use AI at work, and how much time it saves.</p>
        </div>
        <Link to="/use-cases/new" className={buttonClass}>+ New use case</Link>
      </div>

      {flash && <p className="mb-4 rounded bg-green-50 px-3 py-2 text-sm text-green-800">{flash}</p>}
      {error && <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : useCases.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">You haven't logged any use cases yet.</p>
          <Link to="/use-cases/new" className="mt-2 inline-block font-medium text-indigo-600 hover:underline">
            Log your first one
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {useCases.map((u) => (
            <li key={u.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-slate-800">{u.title}</h2>
                    <StatusBadge status={u.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    <span className="font-medium">{u.ai_tool}</span>
                    {' · '}{formatHours(u.hours_saved_per_week)}
                    {u.departments?.name && <>{' · '}{u.departments.name}</>}
                    {' · '}{new Date(u.created_at).toLocaleDateString()}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{u.problem}</p>
                  {u.manager_comment && (
                    <p className="mt-3 rounded-md border-l-4 border-indigo-300 bg-indigo-50 px-3 py-2 text-sm text-slate-700">
                      <span className="font-medium text-indigo-800">Manager comment: </span>
                      {u.manager_comment}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Link to={`/use-cases/${u.id}/edit`} className={`${secondaryButtonClass} !px-3 !py-1.5`}>Edit</Link>
                  <button onClick={() => handleDelete(u)} disabled={deletingId === u.id} className={dangerButtonClass}>
                    {deletingId === u.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

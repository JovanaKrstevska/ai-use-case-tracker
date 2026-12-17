import { useEffect, useMemo, useState } from 'react'
import StatCard from '../components/StatCard'
import StatTable from '../components/StatTable'
import StatusBadge from '../components/StatusBadge'
import { countByStatus, hoursByDepartment, inUseCount, toolUsage, totalInUseHours } from '../lib/dashboard'
import { supabase } from '../lib/supabase'
import { formatNumber } from '../lib/ui'

export default function Dashboard() {
  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // One query for every use case (RLS returns all rows to a manager) + departments.
    Promise.all([
      supabase.from('use_cases').select('id, status, ai_tool, hours_saved_per_week, department_id'),
      supabase.from('departments').select('id, name').order('name'),
    ]).then(([uc, dep]) => {
      const err = uc.error || dep.error
      if (err) setError(err.message)
      else {
        setUseCases(uc.data)
        setDepartments(dep.data)
      }
      setLoading(false)
    })
  }, [])

  const totalHours = useMemo(() => totalInUseHours(useCases), [useCases])
  const inUse = useMemo(() => inUseCount(useCases), [useCases])
  const byStatus = useMemo(() => countByStatus(useCases), [useCases])
  const byDepartment = useMemo(() => hoursByDepartment(useCases, departments), [useCases, departments])
  const byTool = useMemo(() => toolUsage(useCases), [useCases])

  if (loading) return <p className="text-slate-500">Loading…</p>
  if (error) return <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">Dashboard</h1>
        <p className="text-sm text-slate-500">How much time AI saves the company, by tool and by department.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard accent label="Hours saved per week" value={formatNumber(totalHours)}
          hint="Only use cases with status In use" />
        <StatCard label="Use cases in use" value={inUse} hint="Status In use" />
        <StatCard label="Total use cases" value={useCases.length} hint="All statuses" />
      </div>

      <section>
        <h2 className="mb-2 font-semibold text-slate-800">Use cases per status</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {byStatus.map((s) => (
            <div key={s.status} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <StatusBadge status={s.status} />
              <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-800">{s.count}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatTable
          title="Hours saved per week by department"
          subtitle="Only use cases with status In use"
          rowKey="department"
          rows={byDepartment}
          columns={[
            { key: 'department', label: 'Department' },
            { key: 'count', label: 'In use', align: 'right' },
            { key: 'hours', label: 'Hours / week', align: 'right', render: (r) => formatNumber(r.hours) },
          ]}
        />
        <StatTable
          title="Most used AI tools"
          subtitle="Number of use cases per tool (all statuses); hours count In use only"
          rowKey="tool"
          rows={byTool}
          columns={[
            { key: 'rank', label: '#', render: (r) => byTool.indexOf(r) + 1 },
            { key: 'tool', label: 'AI tool' },
            { key: 'count', label: 'Use cases', align: 'right' },
            { key: 'inUseHours', label: 'Hours / week', align: 'right', render: (r) => formatNumber(r.inUseHours) },
          ]}
        />
      </div>
    </div>
  )
}

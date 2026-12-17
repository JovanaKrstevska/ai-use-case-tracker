// A single dashboard number.
export default function StatCard({ label, value, hint, accent = false }) {
  return (
    <div className={`rounded-lg border p-5 shadow-sm ${accent ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-white'}`}>
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tabular-nums ${accent ? 'text-indigo-700' : 'text-slate-800'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

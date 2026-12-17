// Shared Tailwind class strings so forms and buttons look the same everywhere.
export const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
export const labelClass = 'mb-1 block text-sm font-medium text-slate-700'
export const buttonClass =
  'rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50'
export const secondaryButtonClass =
  'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50'
export const dangerButtonClass =
  'rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50'

export function formatHours(value) {
  const n = Number(value ?? 0)
  return `${Number.isInteger(n) ? n : n.toFixed(1)} h/week`
}

// Plain number for dashboards: whole numbers as-is, otherwise one decimal.
export function formatNumber(value) {
  const n = Number(value ?? 0)
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

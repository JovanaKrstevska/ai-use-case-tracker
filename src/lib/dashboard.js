// Pure functions that turn use_cases rows into dashboard numbers.
// No Supabase, no React: easy to check against SQL (see the new-dashboard-card skill).
import { AI_TOOLS, IN_USE, STATUSES } from './constants'

const hoursOf = (row) => Number(row.hours_saved_per_week) || 0
const isInUse = (row) => row.status === IN_USE

/** Total hours saved per week, counting only use cases with status In use. */
export function totalInUseHours(useCases) {
  return useCases.filter(isInUse).reduce((sum, row) => sum + hoursOf(row), 0)
}

/** Number of use cases with status In use. */
export function inUseCount(useCases) {
  return useCases.filter(isInUse).length
}

/** Number of use cases per status (all rows), in the fixed STATUSES order, zeros included. */
export function countByStatus(useCases) {
  return STATUSES.map((status) => ({
    status,
    count: useCases.filter((row) => row.status === status).length,
  }))
}

/**
 * Hours saved per week by department, counting only In use use cases.
 * Every department is listed (zeros included), most hours first, then by name.
 */
export function hoursByDepartment(useCases, departments) {
  const rows = departments.map((d) => {
    const inUse = useCases.filter((row) => isInUse(row) && row.department_id === d.id)
    return {
      department: d.name,
      count: inUse.length,
      hours: inUse.reduce((sum, row) => sum + hoursOf(row), 0),
    }
  })
  const noDept = useCases.filter((row) => isInUse(row) && !row.department_id)
  if (noDept.length) {
    rows.push({ department: 'No department', count: noDept.length, hours: noDept.reduce((s, r) => s + hoursOf(r), 0) })
  }
  return rows.sort((a, b) => b.hours - a.hours || a.department.localeCompare(b.department))
}

/**
 * Most used AI tools: number of use cases per tool (all statuses), most used first.
 * Also returns the In use hours per tool. Every tool in AI_TOOLS is listed.
 */
export function toolUsage(useCases) {
  return AI_TOOLS.map((tool) => {
    const rows = useCases.filter((row) => row.ai_tool === tool)
    return {
      tool,
      count: rows.length,
      inUseHours: rows.filter(isInUse).reduce((sum, row) => sum + hoursOf(row), 0),
    }
  }).sort((a, b) => b.count - a.count || b.inUseHours - a.inUseHours || a.tool.localeCompare(b.tool))
}

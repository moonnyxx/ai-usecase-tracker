import { AI_TOOLS, STATUSES, STATUS_STYLES } from './constants'

// Calculations for the manager Dashboard.
// Each card has ONE pure function here: use cases in -> number or rows out.
// How to add a card: see .claude/skills/new-dashboard-card/SKILL.md

// The columns the Dashboard loads (one query for all cards).
export const DASHBOARD_SELECT = 'id, ai_tool, status, hours_saved_per_week, department_id'

// Hours saved count as "real" only for use cases that are in use.
export const IN_USE = 'In use'

// 12.345 -> 12.3, 4 -> 4
export function roundHours(hours) {
  return Math.round(hours * 10) / 10
}

const hoursOf = (u) => Number(u.hours_saved_per_week) || 0
const biggestFirst = (a, b) => b.value - a.value || a.label.localeCompare(b.label)

// Total hours saved per week, only use cases with status In use.
// Check in SQL:
//   select coalesce(sum(hours_saved_per_week), 0) from use_cases where status = 'In use';
export function totalHoursInUse(useCases) {
  const total = useCases.filter((u) => u.status === IN_USE).reduce((sum, u) => sum + hoursOf(u), 0)
  return roundHours(total)
}

// Average hours saved per week by ONE use case, only use cases with status In use.
// 0 when nothing is in use yet.
// Check in SQL:
//   select coalesce(round(avg(hours_saved_per_week), 1), 0) from use_cases where status = 'In use';
export function averageHoursInUse(useCases) {
  const inUse = useCases.filter((u) => u.status === IN_USE)
  if (inUse.length === 0) return 0
  return roundHours(inUse.reduce((sum, u) => sum + hoursOf(u), 0) / inUse.length)
}

// Number of use cases per status (all four statuses, in their natural order, zeros included).
// Check in SQL:
//   select status, count(*) from use_cases group by status;
export function countByStatus(useCases) {
  return STATUSES.map((status) => ({
    label: status,
    value: useCases.filter((u) => u.status === status).length,
    badgeClass: STATUS_STYLES[status],
  }))
}

// Hours saved per week by department, only use cases with status In use.
// Every department is listed, zeros included, biggest first.
// Check in SQL:
//   select d.name, coalesce(sum(u.hours_saved_per_week) filter (where u.status = 'In use'), 0)
//   from departments d left join use_cases u on u.department_id = d.id
//   group by d.name order by 2 desc;
export function hoursByDepartment(useCases, departments) {
  return departments
    .map((d) => ({
      label: d.name,
      value: roundHours(
        useCases
          .filter((u) => u.status === IN_USE && u.department_id === d.id)
          .reduce((sum, u) => sum + hoursOf(u), 0)
      ),
    }))
    .sort(biggestFirst)
}

// Most used AI tools: how many use cases name each tool (all statuses), biggest first.
// Check in SQL:
//   select ai_tool, count(*) from use_cases group by ai_tool order by 2 desc;
export function mostUsedTools(useCases) {
  return AI_TOOLS.map((tool) => ({
    label: tool,
    value: useCases.filter((u) => u.ai_tool === tool).length,
  })).sort(biggestFirst)
}

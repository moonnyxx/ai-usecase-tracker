import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  DASHBOARD_SELECT,
  averageHoursInUse,
  countByStatus,
  hoursByDepartment,
  mostUsedTools,
  totalHoursInUse,
} from '../lib/dashboardStats'
import { useDepartments } from '../lib/useDepartments'
import StatCard from '../components/StatCard'
import { Alert } from '../components/ui'

// Manager only: numbers about all use cases.
// Cards are added with the new-dashboard-card skill (.claude/skills/new-dashboard-card).
export default function Dashboard() {
  const { departments } = useDepartments()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load all use cases once; every card is calculated from this list.
  useEffect(() => {
    supabase
      .from('use_cases')
      .select(DASHBOARD_SELECT)
      .then(({ data, error }) => {
        if (error) setError('Could not load data: ' + error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [])

  const stats = useMemo(
    () => ({
      totalHours: totalHoursInUse(useCases),
      averageHours: averageHoursInUse(useCases),
      byStatus: countByStatus(useCases),
      byDepartment: hoursByDepartment(useCases, departments),
      tools: mostUsedTools(useCases),
    }),
    [useCases, departments]
  )

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-muted">How much time AI saves the company.</p>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <>
          {/* Top row: single numbers */}
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Hours saved per week"
              value={stats.totalHours}
              unit="h/week"
              hint="Only use cases with status In use."
            />
            <StatCard
              title="Average per use case"
              value={stats.averageHours}
              unit="h/week"
              hint="Hours saved per week by one use case, only status In use."
            />
            <StatCard
              title="Use cases in total"
              value={useCases.length}
              hint="All statuses, all employees."
            />
          </div>

          {/* Breakdowns */}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <StatCard
              title="Use cases per status"
              rows={stats.byStatus}
              hint="All use cases."
            />
            <StatCard
              title="Hours saved per week by department"
              rows={stats.byDepartment}
              unit="h"
              tone="bg-mint"
              hint="Only use cases with status In use."
            />
            <StatCard
              title="Most used AI tools"
              rows={stats.tools}
              tone="bg-peach"
              hint="Number of use cases per tool, all statuses."
            />
          </div>
        </>
      )}
    </div>
  )
}

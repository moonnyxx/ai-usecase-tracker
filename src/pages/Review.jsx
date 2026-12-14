import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUSES } from '../lib/constants'
import { useDepartments } from '../lib/useDepartments'
import ReviewItem from '../components/ReviewItem'
import { Alert, Card, inputClass } from '../components/ui'

// Manager only: every use case from every employee, with filters.
// Employees cannot load these rows anyway: RLS returns only their own.
export default function Review() {
  const { departments } = useDepartments()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')

  useEffect(() => {
    // profiles(full_name) = the author's name, through use_cases.user_id
    supabase
      .from('use_cases')
      .select(
        'id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, screenshot_path, created_at, department_id, departments(name), profiles(full_name)'
      )
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError('Could not load use cases: ' + error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [])

  // Saves status + comment, then updates the list on screen.
  // Returns an error message, or nothing when it worked.
  async function handleSave(id, changes) {
    const { data, error } = await supabase
      .from('use_cases')
      .update(changes)
      .eq('id', id)
      .select('status, manager_comment')
      .single()

    if (error) return 'Could not save: ' + error.message
    setUseCases((list) => list.map((u) => (u.id === id ? { ...u, ...data } : u)))
  }

  const visible = useCases.filter(
    (u) =>
      (!statusFilter || u.status === statusFilter) &&
      (!departmentFilter || u.department_id === departmentFilter)
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Review</h1>
        <p className="mt-1 text-muted">All use cases from all employees.</p>
      </div>

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <label className="block w-44">
          <span className="mb-1 block text-xs font-medium text-muted">Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block w-44">
          <span className="mb-1 block text-xs font-medium text-muted">Department</span>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        {!loading && (
          <p className="pb-2 text-sm text-muted">
            Showing {visible.length} of {useCases.length}
          </p>
        )}
      </div>

      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {loading ? (
        <p className="text-muted">Loading…</p>
      ) : visible.length === 0 ? (
        <Card className="text-center">
          <p className="font-medium">No use cases match these filters</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {visible.map((u) => (
            <ReviewItem key={u.id} useCase={u} onSave={handleSave} />
          ))}
        </ul>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { removeScreenshot } from '../lib/screenshots'
import Screenshot from '../components/Screenshot'
import StatusBadge from '../components/StatusBadge'
import { Alert, Card } from '../components/ui'

const buttonLinkClass =
  'rounded-lg bg-lavender-strong px-4 py-2 font-medium text-white transition hover:opacity-90'

// The employee's own use cases, newest first.
export default function MyUseCases() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // .eq('user_id', ...) keeps the list to "my" use cases, also for managers.
    // (RLS in the database is what really stops employees seeing other people's rows.)
    supabase
      .from('use_cases')
      .select(
        'id, title, ai_tool, hours_saved_per_week, status, manager_comment, screenshot_path, created_at, departments(name)'
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError('Could not load your use cases: ' + error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [user.id])

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return

    const { error } = await supabase.from('use_cases').delete().eq('id', useCase.id)
    if (error) {
      setError('Could not delete: ' + error.message)
      return
    }
    await removeScreenshot(useCase.screenshot_path) // also delete its image, if any
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My use cases</h1>
          <p className="mt-1 text-muted">How you use AI at work, and what the manager thinks.</p>
        </div>
        <Link to="/use-cases/new" className={buttonLinkClass}>
          + New use case
        </Link>
      </div>

      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {loading ? (
        <p className="text-muted">Loading…</p>
      ) : useCases.length === 0 ? (
        <Card className="text-center">
          <p className="font-medium">No use cases yet</p>
          <p className="mt-1 text-sm text-muted">Add the first way you use AI at work.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {useCases.map((u) => (
            <li key={u.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold break-words">{u.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {u.ai_tool} · {Number(u.hours_saved_per_week)} h/week saved
                    {u.departments?.name && ` · ${u.departments.name}`}
                  </p>
                </div>
                <StatusBadge status={u.status} />
              </div>

              {u.manager_comment && (
                <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-sm">
                  <span className="font-medium">Manager: </span>
                  {u.manager_comment}
                </p>
              )}

              {u.screenshot_path && (
                <div className="mt-3">
                  <Screenshot path={u.screenshot_path} className="h-20" />
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <Link
                  to={`/use-cases/${u.id}/edit`}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm transition hover:bg-canvas"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(u)}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm transition hover:bg-rose"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import UseCaseForm from '../components/UseCaseForm'
import StatusBadge from '../components/StatusBadge'
import { Alert, Card } from '../components/ui'

// One page for both:
//   /use-cases/new       -> create
//   /use-cases/:id/edit  -> edit an existing one
export default function UseCaseEditor() {
  const { id } = useParams()
  const isNew = !id
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [existing, setExisting] = useState(null)
  const [loadError, setLoadError] = useState('')

  // When editing, load the saved use case (only if it is mine).
  useEffect(() => {
    if (isNew) return
    supabase
      .from('use_cases')
      .select('id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setLoadError(error.message)
        else if (!data) setLoadError('Use case not found, or it is not yours.')
        else setExisting(data)
      })
  }, [id, isNew, user.id])

  // Only the employee's own fields are sent. Status and manager_comment never are:
  // new rows get status "Idea" from the database.
  async function handleSubmit(values) {
    const { error } = isNew
      ? await supabase.from('use_cases').insert({ ...values, user_id: user.id })
      : await supabase.from('use_cases').update(values).eq('id', id)

    if (error) return 'Could not save: ' + error.message
    navigate('/')
  }

  const goBack = () => navigate('/')

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">{isNew ? 'New use case' : 'Edit use case'}</h1>

      {loadError ? (
        <Alert>{loadError}</Alert>
      ) : !isNew && !existing ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <Card>
          {existing && (
            <div className="mb-6 rounded-lg bg-canvas p-4 text-sm">
              <p className="flex items-center gap-2">
                <span className="text-muted">Status:</span> <StatusBadge status={existing.status} />
              </p>
              <p className="mt-2">
                <span className="text-muted">Manager comment: </span>
                {existing.manager_comment || '—'}
              </p>
              <p className="mt-2 text-xs text-muted">Only a manager can change these.</p>
            </div>
          )}

          <UseCaseForm
            initialValues={existing ?? { department_id: profile?.department_id ?? '' }}
            submitLabel={isNew ? 'Create use case' : 'Save changes'}
            onSubmit={handleSubmit}
            onCancel={goBack}
          />
        </Card>
      )}
    </div>
  )
}

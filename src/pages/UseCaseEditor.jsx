import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { removeScreenshot, uploadScreenshot } from '../lib/screenshots'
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
  const notice = useLocation().state?.notice // e.g. "saved, but upload failed"

  const [existing, setExisting] = useState(null)
  const [loadError, setLoadError] = useState('')

  // When editing, load the saved use case (only if it is mine).
  useEffect(() => {
    if (isNew) return
    supabase
      .from('use_cases')
      .select(
        'id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, screenshot_path'
      )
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
  // screenshot = { file, remove } from the form.
  async function handleSubmit(values, screenshot) {
    return isNew ? createUseCase(values, screenshot.file) : updateUseCase(values, screenshot)
  }

  // NEW: save the use case first (the upload rule checks that the use case is mine),
  // then upload the image and store its path.
  async function createUseCase(values, file) {
    const { data: created, error } = await supabase
      .from('use_cases')
      .insert({ ...values, user_id: user.id })
      .select('id')
      .single()
    if (error) return 'Could not save: ' + error.message

    if (file) {
      const upload = await uploadScreenshot(user.id, created.id, file)
      const { error: pathError } = upload.error
        ? { error: { message: upload.error } }
        : await supabase.from('use_cases').update({ screenshot_path: upload.path }).eq('id', created.id)

      if (pathError) {
        if (upload.path) await removeScreenshot(upload.path)
        // The use case IS saved; open it for editing so the user can try the image again.
        navigate(`/use-cases/${created.id}/edit`, {
          replace: true,
          state: { notice: 'Use case saved, but the screenshot could not be uploaded: ' + pathError.message },
        })
        return
      }
    }
    navigate('/')
  }

  // EDIT: upload a new image first (if any), save everything in one update,
  // then delete the old image file.
  async function updateUseCase(values, { file, remove }) {
    const oldPath = existing.screenshot_path
    const changes = { ...values }

    if (file) {
      const upload = await uploadScreenshot(user.id, id, file)
      if (upload.error) return 'Could not upload the screenshot: ' + upload.error
      changes.screenshot_path = upload.path
    } else if (remove) {
      changes.screenshot_path = null
    }

    const { error } = await supabase.from('use_cases').update(changes).eq('id', id)
    if (error) {
      if (file) await removeScreenshot(changes.screenshot_path) // undo the upload
      return 'Could not save: ' + error.message
    }

    if (oldPath && (file || remove)) await removeScreenshot(oldPath)
    navigate('/')
  }

  const goBack = () => navigate('/')

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">{isNew ? 'New use case' : 'Edit use case'}</h1>

      {notice && (
        <div className="mb-4">
          <Alert tone="info">{notice}</Alert>
        </div>
      )}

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

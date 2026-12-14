import { useState } from 'react'
import { STATUSES } from '../lib/constants'
import Screenshot from './Screenshot'
import StatusBadge from './StatusBadge'
import { Alert, Button, inputClass } from './ui'

// One use case on the manager's Review page.
// The manager can change only the status and the comment here.
// (The database trigger also enforces that.)
export default function ReviewItem({ useCase, onSave }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { tone, text }

  const hasChanges =
    status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave() {
    setSaving(true)
    setMessage(null)
    const error = await onSave(useCase.id, {
      status,
      manager_comment: comment.trim() || null,
    })
    setSaving(false)
    setMessage(error ? { tone: 'error', text: error } : { tone: 'success', text: 'Saved.' })
  }

  return (
    <li className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold break-words">{useCase.title}</h2>
          <p className="mt-1 text-sm text-muted">
            {useCase.profiles?.full_name || 'Unknown author'}
            {useCase.departments?.name && ` · ${useCase.departments.name}`} · {useCase.ai_tool} ·{' '}
            {Number(useCase.hours_saved_per_week)} h/week
          </p>
        </div>
        <StatusBadge status={useCase.status} />
      </div>

      <p className="mt-3 whitespace-pre-line text-sm">{useCase.problem}</p>

      {useCase.screenshot_path && (
        <div className="mt-3">
          <Screenshot path={useCase.screenshot_path} className="h-28" />
        </div>
      )}

      <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[180px_1fr_auto] sm:items-start">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={inputClass}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Manager comment</span>
          <textarea
            rows={2}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="A short note for the employee (optional)"
            className={inputClass}
          />
        </label>

        <div className="sm:pt-5">
          <Button onClick={handleSave} disabled={saving || !hasChanges} className="w-full">
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {message && (
        <div className="mt-3">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      )}
    </li>
  )
}

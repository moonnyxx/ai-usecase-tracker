import { useState } from 'react'
import { AI_TOOLS } from '../lib/constants'
import { useDepartments } from '../lib/useDepartments'
import { Alert, Button, Field, inputClass } from './ui'

// The form for creating AND editing a use case.
// It only has the fields an employee may change.
// Status and manager comment are NOT here: only a manager changes those.
//
// Props:
//   initialValues - the starting values (empty for "new", the saved row for "edit")
//   submitLabel   - text on the save button
//   onSubmit      - async function(values) that saves; return an error message or nothing
//   onCancel      - called when the user clicks Cancel
export default function UseCaseForm({ initialValues, submitLabel, onSubmit, onCancel }) {
  const { departments, error: departmentsError } = useDepartments()

  const [title, setTitle] = useState(initialValues.title ?? '')
  const [problem, setProblem] = useState(initialValues.problem ?? '')
  const [aiTool, setAiTool] = useState(initialValues.ai_tool ?? '')
  const [departmentId, setDepartmentId] = useState(initialValues.department_id ?? '')
  const [hours, setHours] = useState(
    initialValues.hours_saved_per_week != null ? String(initialValues.hours_saved_per_week) : ''
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const hoursNumber = Number(hours)
    if (!title.trim() || !problem.trim()) {
      setError('Title and problem cannot be empty.')
      return
    }
    if (hours === '' || Number.isNaN(hoursNumber) || hoursNumber < 0) {
      setError('Hours saved per week must be 0 or more.')
      return
    }

    setSaving(true)
    const saveError = await onSubmit({
      title: title.trim(),
      problem: problem.trim(),
      ai_tool: aiTool,
      department_id: departmentId,
      hours_saved_per_week: hoursNumber,
    })
    setSaving(false)
    if (saveError) setError(saveError)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Title" htmlFor="title">
        <input
          id="title"
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Drafting customer emails"
          className={inputClass}
        />
      </Field>

      <Field label="Problem it solves" htmlFor="problem">
        <textarea
          id="problem"
          required
          rows={5}
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="What took time before, and how AI helps now"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="AI tool used" htmlFor="aiTool">
          <select
            id="aiTool"
            required
            value={aiTool}
            onChange={(e) => setAiTool(e.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Choose a tool
            </option>
            {AI_TOOLS.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Department" htmlFor="department">
          <select
            id="department"
            required
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Choose a department
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Hours saved per week" htmlFor="hours">
          <input
            id="hours"
            type="number"
            required
            min="0"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      {departmentsError && <Alert>{departmentsError}</Alert>}
      {error && <Alert>{error}</Alert>}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

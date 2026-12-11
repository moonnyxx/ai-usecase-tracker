import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Alert, Button, Card, Field, inputClass } from '../components/ui'

export default function SignUp() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [departments, setDepartments] = useState([])
  const [fullName, setFullName] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Load the department list for the dropdown.
  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError('Could not load departments: ' + error.message)
        else setDepartments(data)
      })
  }, [])

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setSubmitting(true)

    // full_name and department_id travel as "metadata".
    // The database trigger reads them and creates the profile (role is always employee).
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim(), department_id: departmentId } },
    })

    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }

    if (data.session) {
      navigate('/', { replace: true })
    } else {
      // Happens only if email confirmation is still ON in Supabase.
      setInfo('Account created. Check your email to confirm it, then log in.')
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <h1 className="text-2xl font-semibold">Create an account</h1>
        <p className="mt-1 text-sm text-muted">Start logging how you use AI at work.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="Full name" htmlFor="fullName">
            <input
              id="fullName"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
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

          <Field label="Email" htmlFor="email">
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Password" htmlFor="password">
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            <span className="mt-1 block text-xs text-muted">At least 6 characters.</span>
          </Field>

          {error && <Alert>{error}</Alert>}
          {info && <Alert tone="success">{info}</Alert>}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Creating account…' : 'Sign up'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-ink underline underline-offset-4">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  )
}

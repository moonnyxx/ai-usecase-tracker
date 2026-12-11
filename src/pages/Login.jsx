import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { DEMO_MANAGER } from '../lib/config'
import { Alert, Button, Card, Field, inputClass } from '../components/ui'

export default function Login() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const goTo = location.state?.from || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already logged in? No need to see this page.
  if (user) return <Navigate to={goTo} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(goTo, { replace: true })
  }

  const showDemo = DEMO_MANAGER.email && DEMO_MANAGER.password

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <h1 className="text-2xl font-semibold">Log in</h1>
        <p className="mt-1 text-sm text-muted">Welcome back.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </Field>

          {error && <Alert>{error}</Alert>}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Logging in…' : 'Log in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          No account yet?{' '}
          <Link to="/signup" className="text-ink underline underline-offset-4">
            Sign up
          </Link>
        </p>
      </Card>

      {showDemo && (
        <div className="mt-4 rounded-2xl bg-lavender p-4 text-sm">
          <p className="font-medium">Demo manager account</p>
          <p className="mt-1">
            Email: <code>{DEMO_MANAGER.email}</code>
          </p>
          <p>
            Password: <code>{DEMO_MANAGER.password}</code>
          </p>
          <button
            type="button"
            onClick={() => {
              setEmail(DEMO_MANAGER.email)
              setPassword(DEMO_MANAGER.password)
            }}
            className="mt-3 rounded-lg border border-lavender-strong px-3 py-1.5 text-xs font-medium transition hover:bg-surface"
          >
            Fill in demo manager
          </button>
          <p className="mt-3 text-xs text-muted">
            To test as an employee, create your own account with Sign up.
          </p>
        </div>
      )}
    </div>
  )
}

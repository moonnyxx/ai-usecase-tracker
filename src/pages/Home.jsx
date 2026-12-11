import { useAuth } from '../context/AuthContext'
import { Card } from '../components/ui'

// Temporary home page. "My use cases" replaces it on feature/use-case-form.
export default function Home() {
  const { user, profile } = useAuth()

  return (
    <Card>
      <h1 className="text-2xl font-semibold">Hello, {profile?.full_name || user.email}</h1>
      <p className="mt-2 text-muted">You are logged in.</p>

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted">Email</dt>
        <dd>{user.email}</dd>
        <dt className="text-muted">Department</dt>
        <dd>{profile?.departments?.name ?? '—'}</dd>
        <dt className="text-muted">Role</dt>
        <dd>{profile?.role ?? '—'}</dd>
      </dl>
    </Card>
  )
}

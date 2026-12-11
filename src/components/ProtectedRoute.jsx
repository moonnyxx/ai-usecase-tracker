import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'

// Wrap pages that need a login.
// Not logged in -> go to /login (and come back here after logging in).
// requireManager -> employees are sent to the home page.
// Note: this only hides pages. The real protection is the RLS in the database.
export default function ProtectedRoute({ requireManager = false }) {
  const { user, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="p-8 text-center text-muted">Loading…</p>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (requireManager && !isManager) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

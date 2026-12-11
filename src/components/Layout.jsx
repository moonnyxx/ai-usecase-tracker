import { Link, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { GITHUB_REPO_URL } from '../lib/config'

// The frame around every page: header on top, page in the middle, footer below.
export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="font-semibold tracking-tight">
            AI Use-Case Tracker
          </Link>

          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted hidden sm:inline">
                {profile?.full_name || user.email}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isManager ? 'bg-lavender' : 'bg-sky'
                }`}
              >
                {isManager ? 'Manager' : 'Employee'}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-line px-3 py-1.5 hover:bg-canvas transition"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="hover:text-ink underline underline-offset-4"
        >
          View the project on GitHub
        </a>
      </footer>
    </div>
  )
}

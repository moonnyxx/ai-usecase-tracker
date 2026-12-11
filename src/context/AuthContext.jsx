import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Holds "who is logged in" for the whole app.
// Any component can read it with: const { user, profile, isManager } = useAuth()
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  // profileState remembers which user the loaded profile belongs to,
  // so we know when the profile is still missing for the current user.
  const [profileState, setProfileState] = useState({ forUserId: null, data: null })
  const [sessionLoading, setSessionLoading] = useState(true)

  const user = session?.user ?? null
  const userId = user?.id
  const profile = profileState.forUserId === userId ? profileState.data : null
  const profileLoading = Boolean(userId) && profileState.forUserId !== userId

  // 1. Find out if someone is already logged in, and listen for log in / log out.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  // 2. When the logged-in user changes, load their profile (name, role, department).
  useEffect(() => {
    if (!userId) return

    let cancelled = false

    supabase
      .from('profiles')
      .select('id, full_name, role, department_id, departments(name)')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Could not load profile:', error.message)
        setProfileState({ forUserId: userId, data: data ?? null })
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  const value = {
    session,
    user,
    profile,
    isManager: profile?.role === 'manager',
    loading: sessionLoading || profileLoading,
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [sessionLoaded, setSessionLoaded] = useState(false)
  // The profile we loaded, tagged with the user id it belongs to.
  const [loadedProfile, setLoadedProfile] = useState({ userId: null, data: null })

  // Track the logged-in session.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoaded(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setSessionLoaded(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Load the profile (name, role, department) whenever the user changes.
  const userId = session?.user?.id ?? null
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('id, full_name, role, department_id')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Could not load profile:', error.message)
        setLoadedProfile({ userId, data: data ?? null })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const profile = userId && loadedProfile.userId === userId ? loadedProfile.data : null
  const loading = !sessionLoaded || (userId !== null && loadedProfile.userId !== userId)

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    isManager: profile?.role === 'manager',
    loading,
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

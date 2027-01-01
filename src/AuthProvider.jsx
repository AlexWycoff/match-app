import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { AuthContext } from './AuthContext.js'

// Supabase client for logging in. The publishable key is safe to be public.
// (The secret key lives only in the users-api server.)
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)

// The provider: wraps the app and fills the box with the login state + functions
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null) // null = not logged in
  const [loading, setLoading] = useState(true) // true until we've checked for an existing login

  // Check if we're already logged in, then keep listening for log in / log out
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
    })
    // Stop listening if the provider is ever removed from the page
    return () => data.subscription.unsubscribe()
  }, [])

  // Each function returns an error message, or null if it worked
  async function login(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? error.message : null
  }

  async function signUp(email, password) {
    const { error } = await supabase.auth.signUp({ email, password })
    return error ? error.message : null
  }

  async function logout() {
    await supabase.auth.signOut()
  }

  const value = {
    session, // includes the access token we send to the API
    user: session ? session.user : null,
    isLoggedIn: session !== null,
    loading,
    login,
    signUp,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

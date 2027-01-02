import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const userId = session?.user.id

  const loadProfile = id => supabase.from('profiles').select('*').eq('user_id', id).single()
    .then(({ data, error }) => setProfile(data ?? { error: error.message, user_id: id }))

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (userId) loadProfile(userId)
  }, [userId])

  const mine = profile?.user_id === userId ? profile : null
  const loading = session === undefined || (session && !mine)
  const refreshProfile = () => loadProfile(userId)
  return <Ctx.Provider value={{ session, profile: mine, loading, refreshProfile }}>{children}</Ctx.Provider>
}
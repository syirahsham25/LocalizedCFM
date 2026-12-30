import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    setProfile(null)
    if (session) supabase.from('profiles').select('*')
      .eq('user_id', session.user.id).single()
      .then(({ data }) => setProfile(data))
  }, [session?.user.id])
  const loading = session === undefined || (session && !profile)
  return <Ctx.Provider value={{ session, profile, loading }}>{children}</Ctx.Provider>
}
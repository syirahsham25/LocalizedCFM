import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase, linkError } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import AuthCard from '../components/AuthCard'

export default function Login() {
  const { session } = useAuth()
  const [error, setError] = useState(linkError ?? '')
  const [unverified, setUnverified] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const email = f.get('email').trim()
    setBusy(true); setError(''); setNotice(''); setUnverified('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: f.get('password') })
    setBusy(false)
    if (!error) return
    if (error.code === 'email_not_confirmed') {
      setUnverified(email)
      setError('Please verify your email first. Check your inbox and spam folder.')
    } else if (error.code === 'invalid_credentials') setError('Wrong email or password.')
    else setError(error.message)
  }

  async function resend() {
    const { error } = await supabase.auth.resend({
      type: 'signup', email: unverified, options: { emailRedirectTo: `${window.location.origin}/` } })
    if (error) setError(error.message)
    else setNotice('Verification email sent again.')
  }

  if (session) return <Navigate to="/" replace />
  return (
    <AuthCard title="Sign in">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">Email<input name="email" type="email" required autoComplete="email" className="input" /></label>
        <label className="block">Password<input name="password" type="password" required autoComplete="current-password" className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        {notice && <p role="status" className="text-green-700">{notice}</p>}
        {unverified && <button type="button" className="underline text-brand-700" onClick={resend}>Resend verification email</button>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Signing in...' : 'Log In'}</button>
      </form>
      <p><Link to="/forgot-password" className="text-brand-700 underline">Forgot password?</Link></p>
      <p><Link to="/register" className="text-brand-700 underline">Don't have an account? Register here.</Link></p>
    </AuthCard>
  )
}
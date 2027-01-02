import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, linkError, isRecovery, endRecovery } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { checkPassword, passwordHint } from '../lib/validate'
import AuthCard from '../components/AuthCard'

export default function ResetPassword() {
  const { session } = useAuth()
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const { password, confirm } = Object.fromEntries(new FormData(e.target))
    const problem = checkPassword(password, confirm)
    if (problem) return setError(problem)
    setBusy(true); setError('')
    const res = await supabase.auth.updateUser({ password })
    if (res.error) { setBusy(false); return setError(res.error.message) }
    endRecovery()
    setDone(true)
    await supabase.auth.signOut()
  }

  const back = <p><Link to="/login" className="text-brand-700 underline">Go to sign in</Link></p>
  if (done) return <AuthCard title="Password changed"><p>Sign in with your new password.</p>{back}</AuthCard>
  if (session === undefined) return <AuthCard title="Reset password"><p>Checking your link...</p></AuthCard>
  if (!session || !isRecovery()) return (
    <AuthCard title="Link not valid">
      <p>{linkError ?? 'This reset link has expired or was already used.'}</p>
      <p><Link to="/forgot-password" className="text-brand-700 underline">Request a new link</Link></p>
    </AuthCard>
  )
  return (
    <AuthCard title="Set a new password">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">New password<input name="password" type="password" required autoComplete="new-password" className="input" /></label>
        <p className="text-base">{passwordHint}.</p>
        <label className="block">Confirm new password<input name="confirm" type="password" required autoComplete="new-password" className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Saving...' : 'Change password'}</button>
      </form>
    </AuthCard>
  )
}
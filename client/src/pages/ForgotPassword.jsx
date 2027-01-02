import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AuthCard from '../components/AuthCard'

export default function ForgotPassword() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const email = new FormData(e.target).get('email').trim()
    setBusy(true); setError(''); setMessage('')
    const { error } = await supabase.auth.resetPasswordForEmail(email,
      { redirectTo: `${window.location.origin}/reset-password` })
    setBusy(false)
    if (error) setError(error.message)
    else setMessage('If that email is registered, a reset link has been sent. The link expires, so use it soon.')
  }

  return (
    <AuthCard title="Forgot password">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">Your registered email<input name="email" type="email" required className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        {message && <p role="status" className="text-green-700">{message}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button>
      </form>
      <p><Link to="/login" className="text-brand-700 underline">Back to sign in</Link></p>
    </AuthCard>
  )
}
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { checkDetails, checkPassword, passwordHint } from '../lib/validate'
import AuthCard from '../components/AuthCard'

const fields = [
  ['full_name', 'Full name', 'text'], ['email', 'Email', 'email'],
  ['contact_no', 'Contact number', 'tel'], ['address', 'Address', 'text'],
  ['password', `Password (${passwordHint.toLowerCase()})`, 'password'],
  ['confirm', 'Confirm password', 'password'],
]

export default function Register() {
  const { session } = useAuth()
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const { email, password, confirm, ...data } = Object.fromEntries(new FormData(e.target))
    const problem = checkDetails(data) || checkPassword(password, confirm)
    if (problem) return setError(problem)
    for (const key in data) data[key] = data[key].trim()
    setBusy(true); setError('')
    const res = await supabase.auth.signUp({
      email: email.trim(), password, options: { data, emailRedirectTo: `${window.location.origin}/` } })
    setBusy(false)
    if (res.error) {
      if (data.invite && res.error.message.includes('Database error'))
        return setError('That admin code is not valid or has already been used.')
      if (res.error.code === 'user_already_exists') return setError('This email is already registered.')
      return setError(res.error.message)
    }
    // With email verification on, a duplicate comes back as a user with no identities
    if (res.data.user?.identities?.length === 0) return setError('This email is already registered.')
    if (!res.data.session) setSentTo(email)
  }

  if (session) return <Navigate to="/" replace />
  if (sentTo) return (
    <AuthCard title="Check your email">
      <p>We sent a verification link to <b>{sentTo}</b>. Click it to activate your account.</p>
      <p><Link to="/login" className="text-brand-700 underline">Back to sign in</Link></p>
    </AuthCard>
  )
  return (
    <AuthCard title="Create account">
      <form onSubmit={submit} className="space-y-3">
        {fields.map(([name, label, type]) => (
          <label key={name} className="block">{label}
            <input name={name} type={type} required className="input" />
          </label>
        ))}
        <label className="block">Admin code (admins only)<input name="invite" className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Registering...' : 'Register'}</button>
      </form>
      <p><Link to="/login" className="text-brand-700 underline">I already have an account</Link></p>
    </AuthCard>
  )
}
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const fields = [
  ['full_name', 'Full name', 'text'], ['email', 'Email', 'email'],
  ['contact_no', 'Contact number', 'tel'], ['address', 'Address', 'text'],
  ['password', 'Password (at least 8 characters)', 'password'],
]

export default function Register() {
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    const { email, password, invite, ...data } = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.auth.signUp({ email, password, options: { data } })
    if (error) return setError(error.message)
    if (invite) {
      const { data: ok } = await supabase.rpc('claim_admin', { invite: invite.trim() })
      if (!ok) alert('Admin code not accepted. You are registered as a resident.')
    }
    window.location.assign('/')
  }
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-900 to-brand-600 p-4">
      <form onSubmit={submit} className="card w-full max-w-md space-y-3">
        <h1 className="text-3xl font-bold text-brand-900">Create account</h1>
        {fields.map(([name, label, type]) => (
          <label key={name} className="block">{label}
            <input name={name} type={type} required minLength={name === 'password' ? 8 : undefined} className="input" />
          </label>
        ))}
        <label className="block">Admin code (admins only)<input name="invite" className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn w-full">Register</button>
        <p><Link to="/login" className="text-brand-700 underline">I already have an account</Link></p>
      </form>
    </div>
  )
}
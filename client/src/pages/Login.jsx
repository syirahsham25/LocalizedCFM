import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [error, setError] = useState('')
  const go = useNavigate()
  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const { error } = await supabase.auth.signInWithPassword({
      email: f.get('email'), password: f.get('password') })
    if (error) setError('Wrong email or password.')
    else go('/')
  }
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-900 to-brand-600 p-4">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4">
        <h1 className="text-3xl font-bold text-brand-900">Sign in</h1>
        <label className="block">Email<input name="email" type="email" required className="input" /></label>
        <label className="block">Password<input name="password" type="password" required className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn w-full">Log In</button>
        <p><Link to="/register" className="text-brand-700 underline">Don't have an account? Register here.</Link></p>
      </form>
    </div>
  )
}
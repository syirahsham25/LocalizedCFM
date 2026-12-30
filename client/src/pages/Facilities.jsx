import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Facilities() {
  const { profile } = useAuth()
  const [list, setList] = useState([])
  useEffect(() => {
    supabase.from('facilities').select('*').order('name')
      .then(({ data }) => setList(data ?? []))
  }, [])
  return (
    <main className="mx-auto max-w-5xl p-4 space-y-4">
      <p>{profile.full_name} ({profile.role})</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Log out</button>
      <h1 className="text-3xl font-bold text-brand-900">Facilities</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map(f => (
          <article key={f.facility_id} className="card">
            <h2 className="font-semibold">{f.name}</h2>
            <p>{f.location} · up to {f.capacity}</p>
            <p className="font-bold text-brand-700">RM {f.rental_rate} / hour</p>
          </article>
        ))}
      </div>
    </main>
  )
}
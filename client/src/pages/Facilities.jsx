import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Facilities() {
  const [list, setList] = useState([])
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  useEffect(() => {
    supabase.from('facilities').select('*').neq('status', 'inactive').order('name')
      .then(({ data }) => setList(data ?? []))
  }, [])
  const types = [...new Set(list.map(f => f.type))]
  const shown = list.filter(f =>
    f.name.toLowerCase().includes(q.toLowerCase()) && (!type || f.type === type))
  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Facilities</h1>
      <input className="input" placeholder="Search facilities" value={q} onChange={e => setQ(e.target.value)} />
      <select className="input" value={type} onChange={e => setType(e.target.value)}>
        <option value="">All types</option>
        {types.map(t => <option key={t}>{t}</option>)}
      </select>
      {shown.length === 0 && <p>No results.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(f => (
          <article key={f.facility_id} className="card space-y-2">
            {f.photo_url && <img src={f.photo_url} alt={f.name} className="h-40 w-full rounded-xl object-cover" />}
            <h2 className="font-semibold">{f.name}</h2>
            <p>{f.location} · up to {f.capacity}</p>
            <p className="font-bold text-brand-700">RM {f.rental_rate} / hour</p>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-sm">{f.status}</span>
            {f.status === 'available' && <Link to={`/book/${f.facility_id}`} className="btn block text-center">Book</Link>}
          </article>
        ))}
      </div>
    </main>
  )
}
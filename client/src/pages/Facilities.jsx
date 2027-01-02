import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Facilities() {
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [category, setCategory] = useState('')
  useEffect(() => {
    supabase.from('facilities').select('*, facility_categories(categories(name))').neq('status', 'inactive').order('location').order('name')
      .then(({ data }) => setList(data ?? []))
  }, [])
  if (!list) return <p className="p-4">Loading...</p>

  const cats = f => f.facility_categories.map(x => x.categories.name)
  const categories = [...new Set(list.flatMap(cats))].sort()
  const types = [...new Set(list.filter(f => !category || cats(f).includes(category)).map(f => f.type))].sort()
  const venues = Object.values(list.reduce((all, f) => {
    const key = `${f.location}|${f.type}`
    all[key] ??= { key, name: f.location || f.name, type: f.type, categories: new Set(), courts: [] }
    cats(f).forEach(c => all[key].categories.add(c))
    all[key].courts.push(f)
    return all
  }, {}))
  const shown = venues.filter(v => (!category || v.categories.has(category)) && (!type || v.type === type) &&
    `${v.name} ${v.type}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Facilities</h1>
      <input className="input" placeholder="Search venue or activity" value={q} onChange={e => setQ(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {['', ...categories].map(c => (
          <button key={c} aria-pressed={category === c} onClick={() => { setCategory(c); setType('') }}
            className={`rounded-full px-4 py-2 ${category === c ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-brand-100'}`}>
            {c || 'All'}
          </button>
        ))}
      </div>
      <select className="input" value={type} onChange={e => setType(e.target.value)}>
        <option value="">All activities</option>
        {types.map(t => <option key={t}>{t}</option>)}
      </select>
      {shown.length === 0 && <p>No venues found.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(v => {
          const open = v.courts.filter(c => c.status === 'available')
          const photo = v.courts.find(c => c.photo_url)?.photo_url
          const price = Math.min(...v.courts.map(c => Number(c.rental_rate)))
          return (
            <article key={v.key} className="card space-y-2">
              {photo ? <img src={photo} alt={v.name} className="h-40 w-full rounded-xl object-cover" />
                : <div className="grid h-40 place-items-center rounded-xl bg-brand-100 text-brand-700">{v.type}</div>}
              <span className="rounded-full bg-brand-100 px-3 py-1 text-xs uppercase">{v.type}</span>
              <h2 className="font-semibold">{v.name}</h2>
              <p className="text-base">{v.courts.length} court(s) or space(s)</p>
              <p className="font-bold text-brand-700">From RM {price.toFixed(2)} / hour</p>
              {open.length ? <Link to={`/book/${open[0].facility_id}`} className="btn block text-center">View and book</Link>
                : <p className="text-center text-base text-slate-500">Temporarily unavailable</p>}
            </article>
          )
        })}
      </div>
    </main>
  )
}
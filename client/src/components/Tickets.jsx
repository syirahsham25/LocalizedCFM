import { useState } from 'react'
import { supabase } from '../lib/supabase'

const tabs = { pending: 'New', in_progress: 'In progress', completed: 'Completed', rejected: 'Rejected' }
const ticketNo = c => `${new Date(c.created_at).toLocaleDateString('en-CA').slice(2).replaceAll('-', '')}/${c.complaint_id}`
const days = c => Math.floor((new Date(c.completed_at ?? Date.now()) - new Date(c.created_at)) / 86400000)

async function view(path) {
  const win = window.open()
  const { data, error } = await supabase.storage.from('evidence').createSignedUrl(path, 60)
  if (error) { win.close(); return alert(error.message) }
  win.location = data.signedUrl
}

export default function Tickets({ list, children }) {
  const [tab, setTab] = useState('pending')
  const [q, setQ] = useState('')
  const [place, setPlace] = useState('')
  const [open, setOpen] = useState(null)
  const places = [...new Set(list.map(c => c.location).filter(Boolean))]
  const found = list.filter(c => (!place || c.location === place) &&
    `${ticketNo(c)} ${c.category} ${c.description} ${c.location} ${c.profiles?.full_name ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(tabs).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 ${tab === key ? 'bg-brand-600 text-white' : 'bg-brand-100'}`}>
            {label} ({found.filter(c => c.status === key).length})
          </button>
        ))}
      </div>
      <input className="input" placeholder="Search tickets" value={q} onChange={e => setQ(e.target.value)} />
      <select className="input" value={place} onChange={e => setPlace(e.target.value)}>
        <option value="">All locations</option>
        {places.map(p => <option key={p}>{p}</option>)}
      </select>
      {found.filter(c => c.status === tab).map(c => (
        <div key={c.complaint_id} className="rounded-xl border border-brand-100 p-3">
          <button className="w-full text-left" onClick={() => setOpen(open === c.complaint_id ? null : c.complaint_id)}>
            <b className="text-brand-700">{ticketNo(c)}</b> · {c.ticket_type}: {c.category}
            <span className="block text-base">{c.location} · {new Date(c.created_at).toLocaleDateString('en-GB')} · {days(c)} day(s) {'★'.repeat(c.rating ?? 0)}</span>
          </button>
          {open === c.complaint_id && (
            <div className="mt-3 space-y-2">
              <p>{c.description}</p>
              <p>Facility: {c.facilities?.name ?? 'Surrounding area'} · Contact: {c.contact_no}</p>
              {c.complaint_evidence.map((x, i) => <button key={x.file_url} className="mr-3 underline" onClick={() => view(x.file_url)}>Photo {i + 1}</button>)}
              {c.complaint_feedback.map(f => <p key={f.feedback_id} className="rounded-lg bg-brand-50 p-2">Admin: {f.message}</p>)}
              {children(c)}
            </div>
          )}
        </div>
      ))}
      {found.every(c => c.status !== tab) && <p>No tickets here.</p>}
    </section>
  )
}
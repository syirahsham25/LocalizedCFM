import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Tickets from '../components/Tickets'

export default function Complaints() {
  const { profile } = useAuth()
  const [facilities, setFacilities] = useState([])
  const [list, setList] = useState([])
  const [adding, setAdding] = useState(false)
  const [sending, setSending] = useState(false)
  const load = () => supabase.from('complaints')
    .select('*, facilities(name), complaint_evidence(file_url), complaint_feedback(*)')
    .eq('user_id', profile.user_id).order('created_at', { ascending: false })
    .then(({ data, error }) => error ? alert(error.message) : setList(data))
  useEffect(() => {
    supabase.from('facilities').select('facility_id, name').order('name')
      .then(({ data }) => setFacilities(data ?? []))
    load()
  }, [])

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.target)
    const photos = form.getAll('photos').filter(p => p.size)
    if (photos.length > 3 || photos.some(p => !p.type.startsWith('image/') || p.size > 5 * 1024 * 1024))
      return alert('Choose up to 3 photos, each under 5 MB.')
    form.delete('photos')
    const row = Object.fromEntries(form)
    row.facility_id = row.facility_id || null
    setSending(true)
    const { data: c, error } = await supabase.from('complaints').insert(row).select().single()
    if (error) { setSending(false); return alert(error.message) }
    for (const [i, photo] of photos.entries()) {
      const path = `${profile.user_id}/${c.complaint_id}-${Date.now()}-${i}`
      const up = await supabase.storage.from('evidence').upload(path, photo)
      const res = up.error ? up : await supabase.from('complaint_evidence').insert({ complaint_id: c.complaint_id, file_url: path })
      if (res.error) alert(`Ticket sent, but a photo failed: ${res.error.message}`)
    }
    setSending(false); setAdding(false); load()
  }

  async function remove(c) {
    if (!confirm('Delete this ticket?')) return
    const { data, error } = await supabase.from('complaints').delete().eq('complaint_id', c.complaint_id).select()
    if (error || !data.length) alert(error?.message ?? 'An admin has already reviewed this ticket.')
    else if (c.complaint_evidence.length)
      await supabase.storage.from('evidence').remove(c.complaint_evidence.map(x => x.file_url))
    load()
  }

  async function rate(id, stars) {
    const { error } = await supabase.rpc('rate_complaint', { cid: id, stars })
    if (error) alert(error.message)
    load()
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">My tickets</h1>
      <button className="btn" onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : '+ New ticket'}</button>
      {adding && (
        <form onSubmit={submit} className="card space-y-3">
          <fieldset className="flex flex-wrap gap-4"><legend>Type</legend>
            {['Complaint', 'Inquiry', 'Suggestion', 'Compliment'].map((t, i) => (
              <label key={t}><input type="radio" name="ticket_type" value={t} defaultChecked={i === 0} /> {t}</label>
            ))}
          </fieldset>
          <label className="block">Category
            <select name="category" className="input">
              {['Damaged equipment', 'Cleanliness', 'Water leakage', 'Electrical', 'Booking', 'Other'].map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">Facility
            <select name="facility_id" className="input">
              <option value="">Not a facility (surrounding area)</option>
              {facilities.map(f => <option key={f.facility_id} value={f.facility_id}>{f.name}</option>)}
            </select>
          </label>
          <label className="block">Location or area<input name="location" required placeholder="Example: Jalan SS19, near the hall" className="input" /></label>
          <label className="block">Details<textarea name="description" required rows="4" className="input" /></label>
          <label className="block">Contact number<input name="contact_no" type="tel" required defaultValue={profile.contact_no ?? ''} className="input" /></label>
          <label className="block">Photos (optional, up to 3)<input name="photos" type="file" accept="image/*" multiple className="input" /></label>
          <button className="btn" disabled={sending}>{sending ? 'Sending...' : 'Submit'}</button>
        </form>
      )}
      <Tickets list={list}>
        {c => <>
          {c.reject_reason && <p>Rejected: {c.reject_reason}</p>}
          {c.status === 'pending' && !c.reviewed_at && <button className="text-red-600 underline" onClick={() => remove(c)}>Delete ticket</button>}
          {c.status === 'completed' && <p>Rate:{[1, 2, 3, 4, 5].map(n => <button key={n} aria-label={`${n} stars`} className="px-1 text-3xl text-amber-500" onClick={() => rate(c.complaint_id, n)}>{n <= (c.rating ?? 0) ? '★' : '☆'}</button>)}</p>}
        </>}
      </Tickets>
    </main>
  )
}
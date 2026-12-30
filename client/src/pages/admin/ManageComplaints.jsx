import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Tickets from '../../components/Tickets'

export default function ManageComplaints() {
  const [list, setList] = useState([])
  const load = () => supabase.from('complaints')
    .select('*, facilities(name), profiles!complaints_user_id_fkey(full_name), complaint_evidence(file_url), complaint_feedback(*)')
    .order('created_at', { ascending: false })
    .then(({ data, error }) => error ? alert(error.message) : setList(data))
  useEffect(() => { load() }, [])

  async function save(e, id) {
    e.preventDefault()
    const { message, ...row } = Object.fromEntries(new FormData(e.target))
    const needsReply = row.status === 'completed' || row.status === 'rejected'
    if (needsReply && !message.trim()) return alert('Write a reply to the resident first.')
    row.reject_reason = row.status === 'rejected' ? message : null
    const res = await supabase.from('complaints').update(row).eq('complaint_id', id)
    if (res.error) return alert(res.error.message)
    if (message.trim()) {
      const fb = await supabase.from('complaint_feedback').insert({ complaint_id: id, message })
      if (fb.error) return alert(fb.error.message)
    }
    load()
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">All tickets</h1>
      <Tickets list={list}>
        {c => (
          <form onSubmit={e => save(e, c.complaint_id)} className="space-y-2">
            <p>From: {c.profiles?.full_name ?? 'Community visit'}</p>
            <label className="block">Status
              <select name="status" defaultValue={c.status} className="input">
                <option value="pending">New</option><option value="in_progress">In progress</option>
                <option value="completed">Completed</option><option value="rejected">Rejected</option>
              </select>
            </label>
            <label className="block">Assigned to<input name="assigned_to" defaultValue={c.assigned_to ?? ''} className="input" /></label>
            <label className="block">Reply to resident<textarea name="message" className="input" /></label>
            <button className="btn">Save</button>
          </form>
        )}
      </Tickets>
    </main>
  )
}
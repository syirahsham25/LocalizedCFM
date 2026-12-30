import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Bookings() {
  const [list, setList] = useState([])
  const load = () => supabase.from('bookings').select('*, facilities(name), profiles(full_name)')
    .eq('status', 'pending').order('booking_date')
    .then(({ data }) => setList(data ?? []))
  useEffect(() => { load() }, [])

  async function decide(id, status) {
    const reject_reason = status === 'rejected' ? prompt('Reason for rejecting?') : null
    if (status === 'rejected' && !reject_reason) return
    const { error } = await supabase.from('bookings').update({ status, reject_reason }).eq('booking_id', id)
    if (error) alert(error.code === '23P01' ? 'Another booking already holds this slot.' : error.message)
    load()
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Booking requests</h1>
      {list.length === 0 && <p>No pending requests.</p>}
      {list.map(b => (
        <div key={b.booking_id} className="card space-y-2">
          <b>{b.facilities?.name}</b>
          <p>{b.profiles?.full_name}: {b.purpose}</p>
          <p>{b.booking_date}, {b.start_time.slice(0, 5)} to {b.end_time.slice(0, 5)}</p>
          <button className="btn mr-3" onClick={() => decide(b.booking_id, 'approved')}>Approve</button>
          <button className="underline" onClick={() => decide(b.booking_id, 'rejected')}>Reject</button>
        </div>
      ))}
    </main>
  )
}
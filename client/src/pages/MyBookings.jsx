import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function MyBookings() {
  const { profile } = useAuth()
  const [list, setList] = useState([])
  const load = () => supabase.from('bookings').select('*, facilities(name)')
    .eq('user_id', profile.user_id).order('booking_date', { ascending: false })
    .then(({ data }) => setList(data ?? []))
  useEffect(() => { load() }, [])

  async function cancel(id) {
    if (!confirm('Cancel this booking?')) return
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('booking_id', id)
    load()
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">My bookings</h1>
      {list.length === 0 && <p>No bookings yet.</p>}
      {list.map(b => (
        <div key={b.booking_id} className="card space-y-2">
          <b>{b.facilities?.name}</b>
          <p>{b.booking_date}, {b.start_time.slice(0, 5)} to {b.end_time.slice(0, 5)}</p>
          <p>Status: {b.status} {b.reject_reason && `(${b.reject_reason})`}</p>
          {b.status === 'pending' && <button className="btn" onClick={() => cancel(b.booking_id)}>Cancel</button>}
        </div>
      ))}
    </main>
  )
}
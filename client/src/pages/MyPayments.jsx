import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

function total(b) {
  if (!b.facilities) return 'not available'
  const hours = (Date.parse(`2000-01-01T${b.end_time}`) - Date.parse(`2000-01-01T${b.start_time}`)) / 3600000
  return `RM ${(hours * b.facilities.rental_rate + Number(b.facilities.deposit_amount)).toFixed(2)}`
}

export default function MyPayments() {
  const { profile } = useAuth()
  const [list, setList] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    supabase.from('bookings').select('*, facilities(name, rental_rate, deposit_amount)')
      .eq('user_id', profile.user_id).in('status', ['approved', 'confirmed', 'completed'])
      .order('booking_date', { ascending: false })
      .then(({ data, error }) => error ? setError(error.message) : setList(data))
  }, [])
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">My payments</h1>
      <p className="card">Online payment is coming soon.</p>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {list.length === 0 && <p>No approved bookings yet.</p>}
      {list.map(b => (
        <div key={b.booking_id} className="card">
          <b>{b.facilities?.name ?? 'Facility no longer available'}</b>
          <p>{b.booking_date}, {b.start_time.slice(0, 5)} to {b.end_time.slice(0, 5)}</p>
          <p>Fee and deposit: {total(b)}</p>
        </div>
      ))}
    </main>
  )
}
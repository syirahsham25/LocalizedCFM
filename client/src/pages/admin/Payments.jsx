import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Payments() {
  const [list, setList] = useState([])
  useEffect(() => {
    supabase.from('payments').select('*, bookings(facilities(name), profiles(full_name))')
      .order('payment_id', { ascending: false })
      .then(({ data }) => setList(data ?? []))
  }, [])
  const collected = list.filter(p => p.status === 'paid').reduce((sum, p) => sum + Number(p.amount), 0)
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Payment records</h1>
      <p className="card">Total collected: <b>RM {collected.toFixed(2)}</b></p>
      {list.length === 0 && <p>No payment records yet. Online payment is coming soon.</p>}
      {list.map(p => (
        <div key={p.payment_id} className="card">
          <b>{p.bookings?.facilities?.name}</b>
          <p>{p.bookings?.profiles?.full_name} · RM {Number(p.amount).toFixed(2)} · {p.status}</p>
        </div>
      ))}
    </main>
  )
}
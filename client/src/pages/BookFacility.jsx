import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function BookFacility() {
  const { id } = useParams()
  const go = useNavigate()
  const [f, setF] = useState(null)
  const [date, setDate] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('facilities').select('*').eq('facility_id', id).single()
      .then(({ data }) => setF(data))
  }, [id])
  useEffect(() => {
    if (date) supabase.rpc('busy_slots', { fid: Number(id), d: date })
      .then(({ data }) => setBusy(data ?? []))
  }, [id, date])

  if (!f) return <p className="p-4">Loading...</p>
  if (f.status !== 'available') return <p className="p-4">{f.name} is not open for booking ({f.status}).</p>
  const hours = start && end ? (Date.parse(`2000-01-01T${end}`) - Date.parse(`2000-01-01T${start}`)) / 3600000 : 0
  const fee = Math.max(hours, 0) * f.rental_rate

  async function submit(e) {
    e.preventDefault()
    if (hours <= 0) return setError('End time must be after start time.')
    if (new Date(`${date}T${start}`) < new Date()) return setError('That time has passed.')
    if (busy.some(b => `${start}:00` < b.end_time && `${end}:00` > b.start_time))
      return setError('That time is already booked.')
    const purpose = new FormData(e.target).get('purpose')
    const { error } = await supabase.from('bookings').insert({
      facility_id: f.facility_id, booking_date: date, start_time: start, end_time: end, purpose })
    if (error) setError(error.message)
    else go('/bookings')
  }

  return (
    <main className="mx-auto max-w-xl p-4">
      <form onSubmit={submit} className="card space-y-3">
        <h1 className="text-3xl font-bold text-brand-900">Book {f.name}</h1>
        <label className="block">Date<input type="date" required min={new Date().toLocaleDateString('en-CA')}
          value={date} onChange={e => setDate(e.target.value)} className="input" /></label>
        {busy.length > 0 && date && <p>Already booked: {busy.map(b => `${b.start_time.slice(0, 5)} to ${b.end_time.slice(0, 5)}`).join(', ')}</p>}
        <label className="block">Start time<input type="time" required value={start} onChange={e => setStart(e.target.value)} className="input" /></label>
        <label className="block">End time<input type="time" required value={end} onChange={e => setEnd(e.target.value)} className="input" /></label>
        <label className="block">Purpose<input name="purpose" required className="input" /></label>
        <p>Rental: RM {fee.toFixed(2)}<br />Deposit: RM {Number(f.deposit_amount).toFixed(2)}<br />
          <b>Total: RM {(fee + Number(f.deposit_amount)).toFixed(2)}</b></p>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn w-full">Request booking</button>
      </form>
    </main>
  )
}
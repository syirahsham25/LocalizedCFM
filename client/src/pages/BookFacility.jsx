import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// change these to your real operating hours (24-hour clock)
const OPEN = 8, CLOSE = 23
const DURATIONS = [1, 1.5, 2, 2.5, 3, 3.5, 4]
const STARTS = Array.from({ length: (CLOSE - OPEN) * 2 }, (_, i) => OPEN + i / 2)

const clock = h => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`
const nice = h => `${Math.floor(h) % 12 || 12}:${h % 1 ? '30' : '00'} ${h < 12 ? 'AM' : 'PM'}`
const rm = n => `RM ${n.toFixed(2)}`
const today = () => new Date().toLocaleDateString('en-CA')
const longDate = d => new Date(`${d}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })

export default function BookFacility() {
  const { id } = useParams()
  const go = useNavigate()
  const [courts, setCourts] = useState(null)
  const [date, setDate] = useState(today())
  const [start, setStart] = useState('')
  const [hours, setHours] = useState(1)
  const [taken, setTaken] = useState({})
  const [cart, setCart] = useState([])
  const [purpose, setPurpose] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // courts = all facilities with the same type and location as the one clicked
  useEffect(() => {
    supabase.from('facilities').select('*').neq('status', 'inactive').order('name')
      .then(({ data }) => {
        const main = data?.find(f => f.facility_id === Number(id))
        setCourts(main ? data.filter(f => f.type === main.type && f.location === main.location) : [])
      })
  }, [id])

  useEffect(() => {
    if (!courts || !date) return
    Promise.all(courts.map(c => supabase.rpc('busy_slots', { fid: c.facility_id, d: date })))
      .then(results => {
        const failed = results.find(r => r.error)
        if (failed) return setError(failed.error.message)
        setTaken({ date, slots: Object.fromEntries(courts.map((c, i) => [c.facility_id, results[i].data])) })
      })
  }, [courts, date])

  if (!courts) return <p className="p-4">Loading...</p>
  if (!courts.length) return <p className="p-4">This facility is not available.</p>
  const main = courts.find(c => c.facility_id === Number(id))
  const ready = taken.date === date

  const isFree = (court, from, length) => {
    const a = clock(from), b = clock(from + length)
    const booked = (taken.slots[court.facility_id] ?? []).some(s => `${a}:00` < s.end_time && `${b}:00` > s.start_time)
    const inCart = cart.some(x => x.court.facility_id === court.facility_id && x.date === date && a < x.end && b > x.start)
    return court.status === 'available' && !booked && !inCart
  }
  const inFuture = h => new Date(`${date}T${clock(h)}`) > new Date()
  const times = ready ? STARTS.filter(h => inFuture(h) && h + hours <= CLOSE && courts.some(c => isFree(c, h, hours))) : []
  const from = start !== '' && times.includes(Number(start)) ? Number(start) : null

  const rental = cart.reduce((sum, x) => sum + x.price, 0)
  const deposit = cart.reduce((sum, x) => sum + Number(x.court.deposit_amount), 0)

  function add(court) {
    setCart([...cart, { court, date, start: clock(from), end: clock(from + hours), from, hours, price: hours * court.rental_rate }])
    setError('')
  }

  async function checkout() {
    if (!purpose.trim()) return setError('Write the purpose of your booking.')
    setBusy(true); setError('')
    const { error } = await supabase.from('bookings').insert(cart.map(x => ({
      facility_id: x.court.facility_id, booking_date: x.date, start_time: x.start, end_time: x.end, purpose: purpose.trim() })))
    setBusy(false)
    if (error) return setError(error.message)
    go('/bookings')
  }

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4">
      <Link to="/" className="text-brand-700 underline">← Back to facilities</Link>
      <ol className="card flex flex-wrap justify-between gap-2 text-base">
        <li className="font-bold text-brand-700">1. Booking details</li>
        <li className="text-slate-400">2. Admin approval</li>
        <li className="text-slate-400">3. Payment</li>
        <li className="text-slate-400">4. Done</li>
      </ol>

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="card space-y-4">
          <label className="block font-semibold">Pick a date
            <input type="date" min={today()} value={date} onChange={e => { setDate(e.target.value || today()); setStart('') }} className="input font-normal" />
          </label>

          <div>
            <p className="font-semibold">Select duration</p>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map(d => (
                <button key={d} aria-pressed={hours === d} onClick={() => setHours(d)}
                  className={`rounded-xl border px-4 py-2 ${hours === d ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}>
                  {d} {d === 1 ? 'hr' : 'hrs'}
                </button>
              ))}
            </div>
          </div>

          <label className="block font-semibold">Select available start time
            <select value={from ?? ''} onChange={e => setStart(e.target.value)} className="input font-normal">
              <option value="">{!ready ? 'Checking availability...' : times.length ? 'Choose a time' : 'No times left on this date'}</option>
              {times.map(h => <option key={h} value={h}>{nice(h)}</option>)}
            </select>
          </label>

          <div className="space-y-2">
            <p className="font-semibold">Select court or space</p>
            {from === null && <p className="text-base">Choose a start time to see what is free.</p>}
            {courts.map(c => {
              const added = cart.findIndex(x => x.court.facility_id === c.facility_id && x.date === date && x.from === from && x.hours === hours)
              const free = from !== null && isFree(c, from, hours)
              return (
                <div key={c.facility_id} className={`flex items-center gap-3 rounded-xl border p-3 ${c.facility_id === main.facility_id ? 'border-brand-600' : 'border-brand-100'} ${from !== null && !free && added < 0 ? 'opacity-50' : ''}`}>
                  {c.photo_url && <img src={c.photo_url} alt="" className="h-16 w-16 rounded-lg object-cover" />}
                  <div className="flex-1">
                    <b>{c.name}</b>
                    <p className="text-base">{c.type} · up to {c.capacity ?? '-'} people</p>
                    <p className="font-bold text-brand-700">{from === null ? `${rm(Number(c.rental_rate))} / hour` : rm(hours * c.rental_rate)}</p>
                  </div>
                  {added >= 0 ? <button className="btn" onClick={() => setCart(cart.filter((_, i) => i !== added))}>Added ✓</button>
                    : <button className="rounded-xl border border-brand-600 px-4 py-2 text-brand-700 disabled:border-slate-300 disabled:text-slate-400"
                        disabled={!free} onClick={() => add(c)}>
                        {c.status !== 'available' ? c.status : from !== null && !free ? 'Booked' : 'Add to cart'}
                      </button>}
                </div>
              )
            })}
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <div className="card flex items-center justify-between gap-3">
            <div>
              <span className="rounded-full bg-brand-100 px-3 py-1 text-xs uppercase">{main.type}</span>
              <p className="font-bold">{main.location}</p>
              <p className="text-base">Open {nice(OPEN)} to {nice(CLOSE)}</p>
            </div>
            {main.photo_url && <img src={main.photo_url} alt={main.name} className="h-20 w-28 rounded-xl object-cover" />}
          </div>

          <div className="card space-y-3">
            <h2 className="font-semibold">Booking summary</h2>
            {cart.length === 0 && <p className="text-base">Your cart is empty.</p>}
            {cart.map((x, i) => (
              <div key={`${x.court.facility_id}-${x.date}-${x.start}`} className="border-b border-brand-100 pb-2 text-base">
                <p className="font-semibold">{longDate(x.date)}</p>
                <p>{nice(x.from)} to {nice(x.from + x.hours)}</p>
                <p className="flex justify-between"><span>{x.court.name}</span><span>{rm(x.price)}</span></p>
                <button className="text-red-600 underline" onClick={() => setCart(cart.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
            <label className="block text-base">Purpose
              <input value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="Example: family badminton" className="input" />
            </label>
            <p className="flex justify-between text-base"><span>Rental</span><span>{rm(rental)}</span></p>
            <p className="flex justify-between text-base"><span>Deposit (refundable)</span><span>{rm(deposit)}</span></p>
            <p className="flex justify-between text-2xl font-bold"><span>Total</span><span>{rm(rental + deposit)}</span></p>
          </div>

          <div className="rounded-xl bg-brand-100 p-3 text-base">
            <b>Booking policy</b>
            <p>Each request needs admin approval. You can cancel it while it is still pending.</p>
          </div>
          {error && <p role="alert" className="text-red-600">{error}</p>}
          <button className="btn w-full" disabled={!cart.length || busy} onClick={checkout}>{busy ? 'Sending...' : 'Request booking'}</button>
        </aside>
      </div>
    </main>
  )
}
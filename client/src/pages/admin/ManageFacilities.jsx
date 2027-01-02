import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const STATUSES = ['available', 'cleaning', 'maintenance', 'inactive']
const colours = { available: 'bg-green-100 text-green-800', cleaning: 'bg-amber-100 text-amber-800',
  maintenance: 'bg-red-100 text-red-800', inactive: 'bg-slate-200 text-slate-600' }
const fields = [['name', 'Name'], ['type', 'Activity / purpose'], ['category', 'Category'], ['location', 'Venue / location'],
  ['capacity', 'Capacity', 'number'], ['operating_hours', 'Operating hours'],
  ['rental_rate', 'Rate per hour (RM)', 'number'], ['deposit_amount', 'Deposit (RM)', 'number']]
const unique = (list, key) => [...new Set(list.map(f => f[key]).filter(Boolean))].sort()

function Editor({ facility, list, onClose, onSaved }) {
  const [status, setStatus] = useState(facility.status ?? 'available')
  const [preview, setPreview] = useState(facility.photo_url ?? '')
  const [removed, setRemoved] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function choose(e) {
    const file = e.target.files[0]
    if (!file) return
    setPreview(URL.createObjectURL(file)); setRemoved(false)
  }

  async function save(e) {
    e.preventDefault()
    const { photo, ...row } = Object.fromEntries(new FormData(e.target))
    for (const k in row) row[k] = row[k].trim() || null
    row.deposit_amount ??= 0
    if (removed) row.photo_url = null
    setBusy(true); setError('')
    if (photo.size) {
      const path = `${Date.now()}.${photo.name.split('.').pop()}`
      const up = await supabase.storage.from('facility-photos').upload(path, photo)
      if (up.error) { setBusy(false); return setError(up.error.message) }
      row.photo_url = supabase.storage.from('facility-photos').getPublicUrl(path).data.publicUrl
    }
    const res = facility.facility_id
      ? await supabase.from('facilities').update(row).eq('facility_id', facility.facility_id)
      : await supabase.from('facilities').insert(row)
    setBusy(false)
    if (res.error) return setError(res.error.code === '23505'
      ? 'An active facility with this name already exists at this venue.' : res.error.message)
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-black/50 p-4">
      <form onSubmit={save} className="card mx-auto max-w-2xl space-y-3" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-900">{facility.facility_id ? 'Edit facility' : 'Add facility'}</h2>
          <button type="button" className="underline" onClick={onClose}>Close</button>
        </div>
        {preview && !removed
          ? <img src={preview} alt="Facility" className="h-56 w-full rounded-xl object-cover" />
          : <div className="grid h-32 place-items-center rounded-xl bg-brand-100 text-brand-700">No picture yet</div>}
        <label className="block">Photo<input name="photo" type="file" accept="image/*" onChange={choose} className="input" /></label>
        {facility.photo_url && !removed && <button type="button" className="text-red-600 underline" onClick={() => setRemoved(true)}>Remove picture</button>}
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(([name, label, kind]) => (
            <label key={name} className="block">{label}
              <input name={name} type={kind ?? 'text'} min="0" step={name === 'capacity' ? 1 : 0.01}
                required={name === 'name' || name === 'type' || name === 'location' || (name === 'rental_rate' && status !== 'inactive')}
                list={`list-${name}`} defaultValue={facility[name] ?? ''} className="input" />
              {!kind && <datalist id={`list-${name}`}>{unique(list, name).map(v => <option key={v} value={v} />)}</datalist>}
            </label>
          ))}
        </div>
        <label className="block">Status
          <select name="status" value={status} onChange={e => setStatus(e.target.value)} className="input">
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">Description<textarea name="description" rows="3" defaultValue={facility.description ?? ''} className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        <button type="button" className="ml-3 underline" onClick={onClose}>Cancel</button>
      </form>
    </div>
  )
}

export default function ManageFacilities() {
  const [list, setList] = useState(null)
  const [edit, setEdit] = useState(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState({ status: '', category: '', type: '', location: '' })
  const load = () => supabase.from('facilities').select('*').order('location').order('name')
    .then(({ data, error }) => error ? alert(error.message) : setList(data))
  useEffect(() => { load() }, [])
  if (!list) return <p className="p-4">Loading...</p>

  const shown = list.filter(f => `${f.name} ${f.location}`.toLowerCase().includes(q.toLowerCase()) &&
    Object.entries(filter).every(([key, value]) => !value || f[key] === value))
  const groups = Object.entries(shown.reduce((all, f) => {
    (all[f.location || 'No location'] ??= []).push(f)
    return all
  }, {}))
  const filtering = q || Object.values(filter).some(Boolean)

  async function remove(f) {
    if (!confirm(`Delete ${f.name}? This cannot be undone.`)) return
    const { error } = await supabase.from('facilities').delete().eq('facility_id', f.facility_id)
    if (error?.code === '23503') {
      if (!confirm('This facility has bookings, tickets or tasks, so it cannot be deleted. Set it to inactive instead?')) return
      const res = await supabase.from('facilities').update({ status: 'inactive' }).eq('facility_id', f.facility_id)
      if (res.error) alert(res.error.message)
    } else if (error) alert(error.message)
    load()
  }

  const dropdown = (key, label, options) => (
    <select aria-label={label} className="input" value={filter[key]} onChange={e => setFilter({ ...filter, [key]: e.target.value })}>
      <option value="">{label}</option>
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  )

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-bold text-brand-900">Manage facilities</h1>
        <button className="btn" onClick={() => setEdit({})}>+ Add facility</button>
      </div>
      <div className="card space-y-3">
        <input className="input" placeholder="Search venue or facility name" value={q} onChange={e => setQ(e.target.value)} />
        <div className="grid gap-2 sm:grid-cols-2">
          {dropdown('status', 'All statuses', STATUSES)}
          {dropdown('category', 'All categories', unique(list, 'category'))}
          {dropdown('type', 'All activities', unique(list, 'type'))}
          {dropdown('location', 'All locations', unique(list, 'location'))}
        </div>
        <div className="flex justify-between text-base">
          <span>{shown.length} of {list.length} facilities at {groups.length} venue(s)</span>
          {filtering && <button className="underline" onClick={() => { setQ(''); setFilter({ status: '', category: '', type: '', location: '' }) }}>Clear filters</button>}
        </div>
      </div>
      {groups.map(([venue, items]) => (
        <details key={venue} open={Boolean(filtering)} className="card">
          <summary className="cursor-pointer font-semibold text-brand-900">{venue} ({items.length})</summary>
          {items.map(f => (
            <div key={f.facility_id} className="mt-3 flex flex-wrap items-center gap-3 border-t border-brand-100 pt-3">
              {f.photo_url ? <img src={f.photo_url} alt="" className="h-14 w-20 rounded-lg object-cover" />
                : <span className="grid h-14 w-20 place-items-center rounded-lg bg-brand-50 text-xs text-slate-500">No photo</span>}
              <div className="min-w-0 flex-1">
                <b>{f.name}</b>
                <p className="text-base">{f.type} · {f.rental_rate === null ? 'No price yet' : `RM ${Number(f.rental_rate).toFixed(2)} / hour`}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-sm ${colours[f.status]}`}>{f.status}</span>
              <button className="btn" onClick={() => setEdit(f)}>Edit</button>
              <button className="text-red-600 underline" onClick={() => remove(f)}>Delete</button>
            </div>
          ))}
        </details>
      ))}
      {shown.length === 0 && <p>No facilities match.</p>}
      {edit && <Editor facility={edit} list={list} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}
    </main>
  )
}
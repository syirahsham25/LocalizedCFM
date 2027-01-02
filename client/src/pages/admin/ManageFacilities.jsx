import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const fields = [['name', 'Name'], ['type', 'Type'], ['location', 'Location'],
  ['description', 'Description'], ['capacity', 'Capacity', 'number'],
  ['operating_hours', 'Operating hours'], ['rental_rate', 'Rate per hour (RM)', 'number'],
  ['deposit_amount', 'Deposit (RM)', 'number'], ['category', 'Category']]

export default function ManageFacilities() {
  const [list, setList] = useState([])
  const [edit, setEdit] = useState({})
  const [error, setError] = useState('')
  const load = () => supabase.from('facilities').select('*').order('name')
    .then(({ data }) => setList(data ?? []))
  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    const form = e.target
    const { photo, ...row } = Object.fromEntries(new FormData(form))
    for (const k in row) if (row[k] === '') row[k] = null
    if (photo.size) {
      const path = `${Date.now()}.${photo.name.split('.').pop()}`
      const up = await supabase.storage.from('facility-photos').upload(path, photo)
      if (up.error) return setError(up.error.message)
      row.photo_url = supabase.storage.from('facility-photos').getPublicUrl(path).data.publicUrl
    }
    const res = edit.facility_id
      ? await supabase.from('facilities').update(row).eq('facility_id', edit.facility_id)
      : await supabase.from('facilities').insert(row)
    if (res.error) return setError(res.error.message)
    setError(''); setEdit({}); form.reset(); load()
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Manage facilities</h1>
      <form key={edit.facility_id ?? 'new'} onSubmit={save} className="card space-y-3">
        {fields.map(([name, label, kind]) => (
          <label key={name} className="block">{label}
            <input name={name} type={kind ?? 'text'} min="0" step={name === 'capacity' ? 1 : 0.01}
              required={name === 'name' || name === 'type' || name === 'rental_rate'}
              defaultValue={edit[name] ?? ''} className="input" />
          </label>
        ))}
        <label className="block">Status
          <select name="status" defaultValue={edit.status ?? 'available'} className="input">
            {['available', 'cleaning', 'maintenance', 'inactive'].map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">Photo<input name="photo" type="file" accept="image/*" className="input" /></label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button className="btn">{edit.facility_id ? 'Save changes' : 'Add facility'}</button>
        {edit.facility_id && <button type="button" className="ml-3 underline" onClick={() => setEdit({})}>Cancel</button>}
      </form>
      {list.map(f => (
        <div key={f.facility_id} className="card flex items-center justify-between">
          <span>{f.name} ({f.status})</span>
          <button className="btn" onClick={() => { setEdit(f); window.scrollTo(0, 0) }}>Edit</button>
        </div>
      ))}
    </main>
  )
}
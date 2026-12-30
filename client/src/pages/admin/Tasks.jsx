import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

const tabs = { pending: 'To do', in_progress: 'In progress', completed: 'Completed' }

export default function Tasks() {
  const { profile } = useAuth()
  const [facilities, setFacilities] = useState([])
  const [list, setList] = useState([])
  const [tab, setTab] = useState('pending')
  const [edit, setEdit] = useState({})
  const load = () => supabase.from('operational_tasks').select('*, facilities(name), inspections(*)')
    .order('due_date').then(({ data, error }) => error ? alert(error.message) : setList(data))
  useEffect(() => {
    supabase.from('facilities').select('facility_id, name').order('name')
      .then(({ data }) => setFacilities(data ?? []))
    load()
  }, [])

  async function save(e) {
    e.preventDefault()
    const form = e.target
    const row = Object.fromEntries(new FormData(form))
    const res = edit.task_id
      ? await supabase.from('operational_tasks').update(row).eq('task_id', edit.task_id)
      : await supabase.from('operational_tasks').insert(row)
    if (res.error) return alert(res.error.message)
    setEdit({}); form.reset(); load()
  }

  async function remove(id) {
    if (!confirm('Delete this task?')) return
    const { error } = await supabase.from('operational_tasks').delete().eq('task_id', id)
    if (error) alert(error.message)
    load()
  }

  async function inspect(e, id) {
    e.preventDefault()
    const form = e.target
    const { photo, ...row } = Object.fromEntries(new FormData(form))
    if (photo.size) {
      const path = `${profile.user_id}/task-${id}-${Date.now()}`
      const up = await supabase.storage.from('evidence').upload(path, photo)
      if (up.error) return alert(up.error.message)
      row.photo_url = path
    }
    const res = await supabase.from('inspections').insert({ ...row, task_id: id })
    if (res.error) return alert(res.error.message)
    const status = row.result === 'pass' ? 'completed' : 'in_progress'
    const upd = await supabase.from('operational_tasks').update({ status }).eq('task_id', id)
    if (upd.error) return alert(upd.error.message)
    form.reset(); load()
  }

  async function view(path) {
    const win = window.open()
    const { data, error } = await supabase.storage.from('evidence').createSignedUrl(path, 60)
    if (error) { win.close(); return alert(error.message) }
    win.location = data.signedUrl
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Tasks</h1>
      <form key={edit.task_id ?? 'new'} onSubmit={save} className="card space-y-3">
        <label className="block">Task<input name="title" required defaultValue={edit.title} className="input" /></label>
        <label className="block">Facility
          <select name="facility_id" required value={edit.facility_id} onChange={e => setEdit({ ...edit, facility_id: e.target.value })} className="input">
            {facilities.map(f => <option key={f.facility_id} value={f.facility_id}>{f.name}</option>)}
          </select>
        </label>
        <label className="block">Responsible party<input name="responsible_party" required defaultValue={edit.responsible_party} className="input" /></label>
        <label className="block">Priority
          <select name="priority" defaultValue={edit.priority ?? 'medium'} className="input">
            <option>low</option><option>medium</option><option>high</option>
          </select>
        </label>
        <label className="block">Due date<input name="due_date" type="date" required min={new Date().toLocaleDateString('en-CA')} defaultValue={edit.due_date} className="input" /></label>
        <button className="btn">{edit.task_id ? 'Save changes' : 'Add task'}</button>
        {edit.task_id && <button type="button" className="ml-3 underline" onClick={() => setEdit({})}>Cancel</button>}
      </form>
      <div className="flex flex-wrap gap-2">
        {Object.entries(tabs).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 ${tab === key ? 'bg-brand-600 text-white' : 'bg-brand-100'}`}>
            {label} ({list.filter(t => t.status === key).length})
          </button>
        ))}
      </div>
      {list.filter(t => t.status === tab).map(t => (
        <div key={t.task_id} className="card space-y-2">
          <b>{t.title} · {t.facilities?.name}</b>
          <p>{t.responsible_party} · {t.priority} priority · due {t.due_date}</p>
          {t.inspections.map(i => (
            <p key={i.inspection_id}>Inspection: {i.result}. {i.remarks}{' '}
              {i.photo_url && <button className="underline" onClick={() => view(i.photo_url)}>Photo</button>}</p>
          ))}
          {t.status !== 'completed' && (
            <form onSubmit={e => inspect(e, t.task_id)} className="space-y-2">
              <select name="result" className="input"><option value="pass">Pass</option><option value="fail">Fail</option></select>
              <input name="remarks" placeholder="Remarks" className="input" />
              <input name="photo" type="file" accept="image/*" className="input" />
              <button className="btn">Record inspection</button>
            </form>
          )}
          <button className="mr-3 underline" onClick={() => { setEdit(t); window.scrollTo(0, 0) }}>Edit</button>
          <button className="text-red-600 underline" onClick={() => remove(t.task_id)}>Delete</button>
        </div>
      ))}
    </main>
  )
}
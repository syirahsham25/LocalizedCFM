import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

function Visit({ r, facilities, reload }) {
  const { session } = useAuth()
  const recorder = useRef(null)
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState('')

  async function record() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      const chunks = []
      rec.ondataavailable = e => chunks.push(e.data)
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        setBusy('Uploading...')
        const path = `visit-${r.report_id}-${Date.now()}.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`
        const up = await supabase.storage.from('recordings').upload(path, new Blob(chunks, { type: rec.mimeType }))
        const res = up.error ? up : await supabase.from('audio_recordings').insert({ report_id: r.report_id, file_url: path })
        setBusy('')
        if (res.error) alert(res.error.message)
        reload()
      }
      rec.start()
      recorder.current = rec
      setRecording(true)
    } catch (e) { alert(`Microphone: ${e.message}`) }
  }

  function stop() { recorder.current.stop(); setRecording(false) }

  async function api(step) {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/visits/${r.report_id}/${step}`,
      { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
  }

  async function submit(e) {
    e.preventDefault()
    const action = e.nativeEvent.submitter.value
    const { facility_id, category, location, ...row } = Object.fromEntries(new FormData(e.target))
    setBusy('Working...')
    try {
      const saved = await supabase.from('community_visit_reports').update(row).eq('report_id', r.report_id)
      if (saved.error) throw saved.error
      if (action === 'transcribe' || action === 'draft') await api(action)
      if (action === 'approve') {
        if (!row.reported_issues.trim() || !location.trim()) throw new Error('Fill in the issues and location first.')
        const c = await supabase.from('complaints').insert({
          user_id: null, report_id: r.report_id, facility_id: facility_id || null, category, location,
          description: `${row.reported_issues}\n\nFollow-up: ${row.follow_up_action}` })
        if (c.error) throw c.error
        const done = await supabase.from('community_visit_reports').update({ status: 'approved' }).eq('report_id', r.report_id)
        if (done.error) throw done.error
      }
    } catch (err) { alert(err.message) }
    setBusy('')
    reload()
  }

  return (
    <div className="card space-y-2">
      <b>{r.visit_date} · {r.resident_details}</b>
      <p>Status: {r.status} · Consent: {r.consent_given ? 'given' : 'not given (written notes only)'}</p>
      {r.status === 'draft' && <>
        {r.consent_given && <>
          <button className="btn" onClick={recording ? stop : record}>{recording ? '■ Stop recording' : '● Record'}</button>
          <p>{r.audio_recordings.length} recording(s) saved</p>
        </>}
        <form key={`${r.transcript}${r.reported_issues}${r.follow_up_action}`} onSubmit={submit} className="space-y-2">
          <label className="block">Transcript or notes<textarea name="transcript" rows="5" defaultValue={r.transcript ?? ''} className="input" /></label>
          <label className="block">Reported issues<textarea name="reported_issues" defaultValue={r.reported_issues ?? ''} className="input" /></label>
          <label className="block">Follow-up action<textarea name="follow_up_action" defaultValue={r.follow_up_action ?? ''} className="input" /></label>
          <label className="block">Location<input name="location" className="input" /></label>
          <label className="block">Facility
            <select name="facility_id" className="input"><option value="">Surrounding area</option>
              {facilities.map(f => <option key={f.facility_id} value={f.facility_id}>{f.name}</option>)}
            </select>
          </label>
          <label className="block">Category
            <select name="category" className="input">
              {['Damaged equipment', 'Cleanliness', 'Water leakage', 'Electrical', 'Booking', 'Other'].map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          {busy && <p role="status">{busy}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn" value="save" disabled={!!busy || recording}>Save</button>
            {r.consent_given && <button className="btn" value="transcribe" disabled={!!busy || recording}>Transcribe</button>}
            {r.consent_given && <button className="btn" value="draft" disabled={!!busy || recording}>Generate draft</button>}
            <button className="btn" value="approve" disabled={!!busy || recording}>Approve and create ticket</button>
          </div>
        </form>
      </>}
    </div>
  )
}

export default function Visits() {
  const [list, setList] = useState([])
  const [facilities, setFacilities] = useState([])
  const load = () => supabase.from('community_visit_reports').select('*, audio_recordings(*)')
    .order('report_id', { ascending: false })
    .then(({ data, error }) => error ? alert(error.message) : setList(data))
  useEffect(() => {
    supabase.from('facilities').select('facility_id, name').then(({ data }) => setFacilities(data ?? []))
    load()
  }, [])

  async function add(e) {
    e.preventDefault()
    const form = e.target
    const row = Object.fromEntries(new FormData(form))
    row.consent_given = row.consent_given === 'on'
    const { error } = await supabase.from('community_visit_reports').insert(row)
    if (error) return alert(error.message)
    form.reset(); load()
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Community visits</h1>
      <form onSubmit={add} className="card space-y-3">
        <label className="block">Resident details<input name="resident_details" required className="input" /></label>
        <label className="block">Visit date<input name="visit_date" type="date" required defaultValue={new Date().toLocaleDateString('en-CA')} className="input" /></label>
        <label className="block"><input name="consent_given" type="checkbox" /> The resident agrees to be recorded and to the recording being processed by AI</label>
        <button className="btn">Add visit</button>
      </form>
      {list.map(r => <Visit key={r.report_id} r={r} facilities={facilities} reload={load} />)}
    </main>
  )
}
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { checkDetails, checkPassword, passwordHint } from '../lib/validate'

const editable = [['full_name', 'Full name', 'text'], ['contact_no', 'Contact number', 'tel'], ['address', 'Address', 'text']]
const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'

function Note({ note }) {
  if (!note) return null
  return <p role={note.ok ? 'status' : 'alert'} className={note.ok ? 'text-green-700' : 'text-red-600'}>{note.text}</p>
}

function Header() {
  const { profile, refreshProfile } = useAuth()
  const [picture, setPicture] = useState({})
  const [note, setNote] = useState(null)
  const path = profile.avatar_path
  const url = picture.path === path ? picture.url : ''

  useEffect(() => {
    if (path) supabase.storage.from('avatars').createSignedUrl(path, 3600)
      .then(({ data }) => setPicture({ path, url: data?.signedUrl }))
  }, [path])

  async function setAvatar(avatar_path, message) {
    const { error } = await supabase.from('profiles').update({ avatar_path }).eq('user_id', profile.user_id)
    if (error) return setNote({ text: error.message })
    if (path) await supabase.storage.from('avatars').remove([path])
    await refreshProfile()
    setNote({ ok: true, text: message })
  }

  async function upload(e) {
    const input = e.target
    const file = input.files[0]
    input.value = ''
    if (!file) return
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type]
    if (!ext || file.size > 2 * 1024 * 1024) return setNote({ text: 'Choose a JPG, PNG or WEBP under 2 MB.' })
    setNote({ ok: true, text: 'Uploading...' })
    const newPath = `${profile.user_id}/avatar-${Date.now()}.${ext}`
    const up = await supabase.storage.from('avatars').upload(newPath, file)
    if (up.error) return setNote({ text: up.error.message })
    await setAvatar(newPath, 'Profile picture updated.')
  }

  return (
    <section className="card flex flex-col items-center gap-2 text-center">
      <div className="relative">
        {url ? <img src={url} alt="Your profile" className="h-28 w-28 rounded-full object-cover ring-4 ring-brand-100" />
          : <span className="grid h-28 w-28 place-items-center rounded-full bg-brand-100 text-5xl font-bold text-brand-700">{profile.full_name.charAt(0).toUpperCase()}</span>}
        <label title="Change picture" className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-brand-600 p-2 text-white focus-within:outline-2 focus-within:outline-brand-900">
          <Camera size={20} />
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="sr-only" aria-label="Change picture" />
        </label>
      </div>
      <h2 className="text-2xl font-bold text-brand-900">{profile.full_name}</h2>
      <p className="text-base">{profile.email}</p>
      <span className="rounded-full bg-brand-100 px-3 py-1 text-sm">{profile.role === 'admin' ? 'Administrator' : 'Resident'}</span>
      {path && <button className="text-base underline" onClick={() => confirm('Remove your picture?') && setAvatar(null, 'Picture removed.')}>Remove picture</button>}
      <Note note={note} />
    </section>
  )
}

function Details() {
  const { profile, refreshProfile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)

  async function save(e) {
    e.preventDefault()
    const row = Object.fromEntries(new FormData(e.target))
    const problem = checkDetails(row)
    if (problem) return setNote({ text: problem })
    for (const key in row) row[key] = row[key].trim()
    setBusy(true)
    const { error } = await supabase.from('profiles').update(row).eq('user_id', profile.user_id).select().single()
    setBusy(false)
    if (error) return setNote({ text: error.message })
    await refreshProfile()
    setEditing(false)
    setNote({ ok: true, text: 'Profile saved.' })
  }

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-semibold text-brand-900">Personal information</h2>
      {editing ? (
        <form onSubmit={save} className="space-y-3">
          {editable.map(([name, label, type]) => (
            <label key={name} className="block">{label}
              <input name={name} type={type} required defaultValue={profile[name] ?? ''} className="input" />
            </label>
          ))}
          <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
          <button type="button" className="ml-3 underline" onClick={() => { setEditing(false); setNote(null) }}>Cancel</button>
        </form>
      ) : <>
        <dl className="grid gap-3 sm:grid-cols-2">
          {editable.map(([name, label]) => (
            <div key={name}><dt className="text-base text-slate-500">{label}</dt><dd>{profile[name] || 'Not set'}</dd></div>
          ))}
        </dl>
        <button className="btn" onClick={() => { setEditing(true); setNote(null) }}>Edit profile</button>
      </>}
      <Note note={note} />
    </section>
  )
}

function Activity() {
  const { profile, session } = useAuth()
  const [counts, setCounts] = useState({})
  useEffect(() => {
    const count = table => supabase.from(table).select('*', { count: 'exact', head: true }).eq('user_id', profile.user_id)
    Promise.all([count('bookings'), count('complaints')])
      .then(([b, c]) => setCounts({ bookings: b.count, tickets: c.count }))
  }, [profile.user_id])
  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-semibold text-brand-900">Account overview</h2>
      <div className="grid grid-cols-2 gap-3 text-center">
        <Link to="/bookings" className="rounded-xl bg-brand-50 p-3"><b className="block text-3xl text-brand-700">{counts.bookings ?? '-'}</b>My bookings</Link>
        <Link to="/complaints" className="rounded-xl bg-brand-50 p-3"><b className="block text-3xl text-brand-700">{counts.tickets ?? '-'}</b>My tickets</Link>
      </div>
      <p>Member since {day(session.user.created_at)}</p>
      <p>Last sign in {day(session.user.last_sign_in_at)}</p>
      <p>Email {session.user.email_confirmed_at ? 'verified ✔' : 'not verified'}</p>
    </section>
  )
}

function Security() {
  const [open, setOpen] = useState(false)
  const [show, setShow] = useState(false)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const close = () => { setOpen(false); setShow(false) }

  async function save(e) {
    e.preventDefault()
    const { current, password, confirm } = Object.fromEntries(new FormData(e.target))
    const problem = checkPassword(password, confirm)
    if (problem) return setNote({ text: problem })
    if (password === current) return setNote({ text: 'The new password must be different.' })
    setBusy(true); setNote(null)
    const { error } = await supabase.auth.updateUser({ password, current_password: current })
    setBusy(false)
    if (error) return setNote({ text: error.message })
    close()
    setNote({ ok: true, text: 'Password changed.' })
  }

  async function signOutOthers() {
    if (!confirm('Sign out of all other devices?')) return
    const { error } = await supabase.auth.signOut({ scope: 'others' })
    setNote(error ? { text: error.message } : { ok: true, text: 'Other devices have been signed out.' })
  }

  const password = (name, label, auto) => (
    <label className="block">{label}
      <input name={name} type={show ? 'text' : 'password'} required autoComplete={auto} className="input" />
    </label>
  )

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-semibold text-brand-900">Security</h2>
      {open ? (
        <form onSubmit={save} className="space-y-3">
          {password('current', 'Current password', 'current-password')}
          {password('password', 'New password', 'new-password')}
          <p className="text-base">{passwordHint}.</p>
          {password('confirm', 'Confirm new password', 'new-password')}
          <label className="block"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} /> Show passwords</label>
          <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save new password'}</button>
          <button type="button" className="ml-3 underline" onClick={() => { close(); setNote(null) }}>Cancel</button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn" onClick={() => { setOpen(true); setNote(null) }}>Change password</button>
          <button className="underline" onClick={signOutOthers}>Sign out other devices</button>
        </div>
      )}
      <Note note={note} />
    </section>
  )
}

export default function Profile() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">My profile</h1>
      <Header />
      <Details />
      <Activity />
      <Security />
    </main>
  )
}
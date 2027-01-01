import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createClient } from '@supabase/supabase-js'
import OpenAI, { toFile } from 'openai'

const env = process.env
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
const ai = new OpenAI()
const app = express()
app.use(cors({ origin: env.CLIENT_URL }))

async function adminOnly(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Please log in' })
  const { data } = await db.auth.getUser(token)
  if (!data.user) return res.status(401).json({ error: 'Please log in' })
  const { data: p } = await db.from('profiles').select('role, is_active').eq('user_id', data.user.id).single()
  if (p?.role !== 'admin' || !p.is_active) return res.status(403).json({ error: 'Admins only' })
  next()
}

const getReport = id => db.from('community_visit_reports')
  .select('*, audio_recordings(*)').eq('report_id', id).eq('status', 'draft').single()
const update = (id, row) => db.from('community_visit_reports').update(row).eq('report_id', id)
const text = v => Array.isArray(v) ? v.join('\n') : String(v ?? '')

app.post('/visits/:id/transcribe', adminOnly, async (req, res) => {
  const { data: r } = await getReport(req.params.id)
  if (!r?.consent_given || !r.audio_recordings.length)
    return res.status(400).json({ error: 'No consented recording' })
  const path = r.audio_recordings.sort((a, b) => b.recording_id - a.recording_id)[0].file_url
  const { data: file, error } = await db.storage.from('recordings').download(path)
  if (error) throw error
  const out = await ai.audio.transcriptions.create({
    file: await toFile(Buffer.from(await file.arrayBuffer()), path.split('/').pop()),
    model: env.TRANSCRIBE_MODEL })
  await update(r.report_id, { transcript: out.text })
  res.json({ ok: true })
})

app.post('/visits/:id/draft', adminOnly, async (req, res) => {
  const { data: r } = await getReport(req.params.id)
  if (!r?.consent_given || !r.transcript) return res.status(400).json({ error: 'Transcript needed first' })
  const out = await ai.responses.create({
    model: env.REPORT_MODEL,
    instructions: 'Summarise the visit. Return JSON with reported_issues and follow_up_action as strings. Use only what the transcript says.',
    input: `Reply in JSON.\nTranscript (Malay and/or English):\n${r.transcript}`,
    text: { format: { type: 'json_object' } } })
  const json = JSON.parse(out.output_text)
  await update(r.report_id, { reported_issues: text(json.reported_issues), follow_up_action: text(json.follow_up_action) })
  res.json({ ok: true })
})

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: err.message })
})

app.listen(4000, () => console.log('API running on port 4000'))
import { useEffect, useState } from 'react'
import { Bar } from 'react-chartjs-2'
import 'chart.js/auto'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { supabase } from '../../lib/supabase'

const count = (rows, key) => rows.reduce((all, r) => ({ ...all, [key(r)]: (all[key(r)] ?? 0) + 1 }), {})

export default function Dashboard() {
  const [month, setMonth] = useState(new Date().toLocaleDateString('en-CA').slice(0, 7))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!month) return
    const [y, m] = month.split('-').map(Number)
    const from = new Date(y, m - 1, 1), to = new Date(y, m, 1)
    const between = (table, columns, field, iso) => supabase.from(table).select(columns)
      .gte(field, iso ? from.toISOString() : from.toLocaleDateString('en-CA'))
      .lt(field, iso ? to.toISOString() : to.toLocaleDateString('en-CA'))
    setData(null)
    Promise.all([
      between('bookings', 'status, facilities(name)', 'booking_date'),
      between('payments', 'amount, status', 'paid_at', true),
      between('complaints', 'status', 'created_at', true),
      between('operational_tasks', 'status', 'due_date'),
    ]).then(results => {
      const failed = results.find(r => r.error)
      if (failed) return setError(failed.error.message)
      const [bookings, payments, tickets, tasks] = results.map(r => r.data)
      setError('')
      setData({ bookings, payments, tickets, tasks })
    })
  }, [month])

  const collected = data?.payments.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.amount), 0) ?? 0
  const cards = data ? [
    ['Bookings', data.bookings.length], ['Collected (with deposits)', `RM ${collected.toFixed(2)}`],
    ['Tickets', data.tickets.length], ['Tasks due', data.tasks.length],
  ] : []
  const charts = data ? [
    ['Bookings by facility', count(data.bookings, b => b.facilities?.name ?? 'Unknown')],
    ['Tickets by status', count(data.tickets, t => t.status)],
    ['Tasks by status', count(data.tasks, t => t.status)],
  ] : []

  function download() {
    const doc = new jsPDF()
    doc.text(`LCFMS monthly report: ${month}`, 14, 16)
    autoTable(doc, { startY: 22, head: [['Summary', 'Total']], body: cards })
    charts.forEach(([title, values]) => autoTable(doc, {
      head: [[title, 'Count']], body: Object.entries(values).length ? Object.entries(values) : [['No data', 0]] }))
    doc.save(`lcfms-report-${month}.pdf`)
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <h1 className="text-3xl font-bold text-brand-900">Dashboard</h1>
      <input type="month" className="input" value={month} onChange={e => setMonth(e.target.value)} />
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {!data && !error && <p>Loading...</p>}
      <div className="grid grid-cols-2 gap-4">
        {cards.map(([label, value]) => <div key={label} className="card">{label}<b className="block text-3xl text-brand-700">{value}</b></div>)}
      </div>
      {charts.map(([title, values]) => (
        <div key={title} className="card">
          <h2 className="font-semibold">{title}</h2>
          {Object.keys(values).length === 0 ? <p>No data for this month.</p> :
            <Bar data={{ labels: Object.keys(values), datasets: [{ label: 'Count', data: Object.values(values), backgroundColor: '#7c3aed' }] }} />}
        </div>
      ))}
      {data && <button className="btn" onClick={download}>Download PDF report</button>}
    </main>
  )
}
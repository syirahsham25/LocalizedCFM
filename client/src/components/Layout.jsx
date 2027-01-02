import { Component, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Building2, CalendarDays, CircleUserRound, ClipboardList, CreditCard, Inbox, LayoutDashboard, LogOut, Menu, Mic, Receipt, Settings2, Ticket, Wrench, X } from 'lucide-react'
import { supabase, endRecovery } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

class PageError extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (this.state.error) return <p role="alert" className="p-4 text-red-600">This page has an error: {this.state.error.message}</p>
    return this.props.children
  }
}

// [heading, admin only, links]
const menu = [
  ['Overview', true, [['/admin/dashboard', 'Dashboard', LayoutDashboard]]],
  ['My services', false, [['/', 'Facilities', Building2], ['/bookings', 'My bookings', CalendarDays],
    ['/payments', 'My payments', CreditCard], ['/complaints', 'My tickets', Ticket]]],
  ['Facility management', true, [['/admin/facilities', 'Manage facilities', Settings2],
    ['/admin/bookings', 'Booking requests', Inbox], ['/admin/payments', 'Payment records', Receipt]]],
  ['Operations', true, [['/admin/complaints', 'All tickets', ClipboardList],
    ['/admin/tasks', 'Tasks', Wrench], ['/admin/visits', 'Community visits', Mic]]],
]

const link = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 ${isActive ? 'bg-white text-brand-900 font-semibold' : 'text-white hover:bg-brand-700'}`

export default function Layout() {
  const { profile } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  async function logout() {
    if (!confirm('Log out of LCFMS?')) return
    endRecovery()
    const { error } = await supabase.auth.signOut()
    if (error) alert(error.message)
  }

  return (
    <div className="min-h-screen md:flex">
      <header className="flex items-center gap-3 bg-brand-900 p-4 text-white md:hidden">
        <button aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
        <b className="text-2xl">LCFMS</b>
      </header>
      {open && <div className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={close} />}

      <aside className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-20 w-64 flex-col bg-brand-900 text-base md:sticky md:top-0 md:flex md:h-screen md:shrink-0`}>
        <div className="flex items-center justify-between p-4 text-white">
          <b className="text-2xl">LCFMS</b>
          <button className="md:hidden" aria-label="Close menu" onClick={close}><X /></button>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3">
          {menu.filter(([, adminOnly]) => !adminOnly || profile.role === 'admin').map(([heading, , links]) => (
            <div key={heading}>
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-brand-100/70">{heading}</p>
              {links.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} end className={link} onClick={close}><Icon size={20} />{label}</NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/20 p-3">
          <NavLink to="/profile" className={link} onClick={close}>
            <CircleUserRound size={28} />
            <span className="truncate">{profile.full_name || 'My profile'}</span>
          </NavLink>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-white hover:bg-brand-700" onClick={logout}>
            <LogOut size={20} />Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <PageError key={pathname}><Outlet /></PageError>
      </div>
    </div>
  )
}
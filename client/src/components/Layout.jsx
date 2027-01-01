import { Component } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

class PageError extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (this.state.error) return <p role="alert" className="p-4 text-red-600">This page has an error: {this.state.error.message}</p>
    return this.props.children
  }
}

export default function Layout() {
  const { profile } = useAuth()
  const { pathname } = useLocation()
  const link = ({ isActive }) => `rounded-lg px-3 py-2 ${isActive ? 'bg-white text-brand-900' : 'text-white'}`
  const admin = profile.role === 'admin'
  return (
    <>
      <nav className="flex flex-wrap items-center gap-2 bg-brand-900 p-4">
        <b className="mr-4 text-2xl text-white">LCFMS</b>
        <NavLink to="/" end className={link}>Facilities</NavLink>
        <NavLink to="/bookings" className={link}>My bookings</NavLink>
        <NavLink to="/payments" className={link}>My payments</NavLink>
        <NavLink to="/complaints" className={link}>My tickets</NavLink>
        {admin && <NavLink to="/admin/dashboard" className={link}>Dashboard</NavLink>}
        {admin && <NavLink to="/admin/facilities" className={link}>Manage facilities</NavLink>}
        {admin && <NavLink to="/admin/bookings" className={link}>Requests</NavLink>}
        {admin && <NavLink to="/admin/payments" className={link}>Payment records</NavLink>}
        {admin && <NavLink to="/admin/complaints" className={link}>All tickets</NavLink>}
        {admin && <NavLink to="/admin/tasks" className={link}>Tasks</NavLink>}
        {admin && <NavLink to="/admin/visits" className={link}>Community visits</NavLink>}
        <span className="ml-auto text-white">{profile.full_name}</span>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Log out</button>
      </nav>
      <PageError key={pathname}><Outlet /></PageError>
    </>
  )
}
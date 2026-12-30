import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const { profile } = useAuth()
  const link = ({ isActive }) => `rounded-lg px-3 py-2 ${isActive ? 'bg-white text-brand-900' : 'text-white'}`
  const admin = profile.role === 'admin'
  return (
    <>
      <nav className="flex flex-wrap items-center gap-2 bg-brand-900 p-4">
        <b className="mr-4 text-2xl text-white">LCFMS</b>
        <NavLink to="/" end className={link}>Facilities</NavLink>
        <NavLink to="/bookings" className={link}>My bookings</NavLink>
        <NavLink to="/complaints" className={link}>My tickets</NavLink>
        {admin && <NavLink to="/admin/facilities" className={link}>Manage facilities</NavLink>}
        {admin && <NavLink to="/admin/bookings" className={link}>Requests</NavLink>}
        {admin && <NavLink to="/admin/complaints" className={link}>All tickets</NavLink>}
        {admin && <NavLink to="/admin/tasks" className={link}>Maintenance</NavLink>}
        <span className="ml-auto text-white">{profile.full_name}</span>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Log out</button>
      </nav>
      <Outlet />
    </>
  )
}
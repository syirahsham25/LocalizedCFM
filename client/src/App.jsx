import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { supabase, isRecovery } from './lib/supabase'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Profile from './pages/Profile'
import Facilities from './pages/Facilities'
import BookFacility from './pages/BookFacility'
import MyBookings from './pages/MyBookings'
import MyPayments from './pages/MyPayments'
import Complaints from './pages/Complaints'
import Dashboard from './pages/admin/Dashboard'
import ManageFacilities from './pages/admin/ManageFacilities'
import Bookings from './pages/admin/Bookings'
import Payments from './pages/admin/Payments'
import ManageComplaints from './pages/admin/ManageComplaints'
import Tasks from './pages/admin/Tasks'
import Visits from './pages/admin/Visits'

function Protected({ role }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <p className="p-6">Loading...</p>
  if (!session) return <Navigate to="/login" />
  if (isRecovery()) return <Navigate to="/reset-password" />
  if (profile.error || !profile.is_active) return (
    <div className="space-y-3 p-6">
      <p role="alert">{profile.error ? `Could not load your account: ${profile.error}` : 'This account has been deactivated.'}</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Log out</button>
    </div>
  )
  if (role && profile.role !== role) return <Navigate to="/" />
  return <Outlet />
}

export default function App() {
  return (
    <AuthProvider><BrowserRouter><Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<Protected />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Facilities />} />
          <Route path="/book/:id" element={<BookFacility />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/payments" element={<MyPayments />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/complaints" element={<Complaints />} />
          <Route element={<Protected role="admin" />}>
            <Route path="/admin/dashboard" element={<Dashboard />} />
            <Route path="/admin/facilities" element={<ManageFacilities />} />
            <Route path="/admin/bookings" element={<Bookings />} />
            <Route path="/admin/payments" element={<Payments />} />
            <Route path="/admin/complaints" element={<ManageComplaints />} />
            <Route path="/admin/tasks" element={<Tasks />} />
            <Route path="/admin/visits" element={<Visits />} />
          </Route>
          <Route path="*" element={<p className="p-4">Page not found.</p>} />
        </Route>
      </Route>
    </Routes></BrowserRouter></AuthProvider>
  )
}
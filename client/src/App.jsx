import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Facilities from './pages/Facilities'
import BookFacility from './pages/BookFacility'
import MyBookings from './pages/MyBookings'
import Complaints from './pages/Complaints'
import ManageFacilities from './pages/admin/ManageFacilities'
import Bookings from './pages/admin/Bookings'
import ManageComplaints from './pages/admin/ManageComplaints'
import Tasks from './pages/admin/Tasks'

function Protected({ role }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <p className="p-6">Loading...</p>
  if (!session) return <Navigate to="/login" />
  if (role && profile.role !== role) return <Navigate to="/" />
  return <Outlet />
}

export default function App() {
  return (
    <AuthProvider><BrowserRouter><Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Facilities />} />
          <Route path="/book/:id" element={<BookFacility />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/complaints" element={<Complaints />} />
          <Route element={<Protected role="admin" />}>
            <Route path="/admin/facilities" element={<ManageFacilities />} />
            <Route path="/admin/bookings" element={<Bookings />} />
            <Route path="/admin/complaints" element={<ManageComplaints />} />
            <Route path="/admin/tasks" element={<Tasks />} />
          </Route>
        </Route>
      </Route>
    </Routes></BrowserRouter></AuthProvider>
  )
}
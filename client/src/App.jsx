import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Facilities from './pages/Facilities'

function Protected() {
  const { session, loading } = useAuth()
  if (loading) return <p className="p-6">Loading...</p>
  return session ? <Outlet /> : <Navigate to="/login" />
}

export default function App() {
  return (
    <AuthProvider><BrowserRouter><Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected />}>
        <Route path="/" element={<Facilities />} />
      </Route>
    </Routes></BrowserRouter></AuthProvider>
  )
}
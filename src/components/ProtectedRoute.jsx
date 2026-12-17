import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

// Wrap routes that need a logged-in user. Set managerOnly for manager pages.
// This only improves the UX: the real protection is RLS in the database.
export default function ProtectedRoute({ managerOnly = false }) {
  const { user, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="p-8 text-center text-slate-500">Loading…</p>
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (managerOnly && !isManager) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}

import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { buttonClass, inputClass } from '../lib/ui'
import { useAuth } from '../lib/auth'
import { DEMO_MANAGER } from '../lib/constants'
import { supabase } from '../lib/supabase'

export default function Login() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to={location.state?.from || '/'} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(location.state?.from || '/', { replace: true })
  }

  function fillDemo() {
    setEmail(DEMO_MANAGER.email)
    setPassword(DEMO_MANAGER.password)
  }

  return (
    <AuthCard title="Log in to your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
          <input type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
          <input type="password" required autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </label>
        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={submitting} className={`w-full ${buttonClass}`}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        No account yet?{' '}
        <Link to="/signup" className="font-medium text-indigo-600 hover:underline">Sign up</Link>
      </p>

      <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <p className="font-medium">Demo manager account</p>
        <p>Email: <code>{DEMO_MANAGER.email}</code></p>
        <p>Password: <code>{DEMO_MANAGER.password}</code></p>
        <button type="button" onClick={fillDemo} className="mt-2 text-amber-800 underline">
          Fill in demo manager
        </button>
      </div>
    </AuthCard>
  )
}

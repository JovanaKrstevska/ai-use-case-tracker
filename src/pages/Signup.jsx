import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { buttonClass, inputClass } from '../lib/ui'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'

export default function Signup() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [departments, setDepartments] = useState([])
  const [form, setForm] = useState({ fullName: '', departmentId: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError('Could not load departments: ' + error.message)
        else setDepartments(data)
      })
  }, [])

  if (!loading && user) return <Navigate to="/" replace />

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.fullName.trim()) return setError('Please enter your full name.')
    if (!form.departmentId) return setError('Please choose your department.')
    if (form.password.length < 6) return setError('Password must be at least 6 characters.')

    setSubmitting(true)
    // full_name and department_id are read by the handle_new_user trigger.
    // The role is never sent: the database always sets 'employee'.
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: { data: { full_name: form.fullName.trim(), department_id: form.departmentId } },
    })
    setSubmitting(false)
    if (error) return setError(error.message)
    if (!data.session) {
      return setError('Account created, but email confirmation is on. Turn it off in Supabase or confirm your email.')
    }
    navigate('/', { replace: true })
  }

  return (
    <AuthCard title="Create an employee account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Full name</span>
          <input required value={form.fullName} onChange={update('fullName')}
            autoComplete="name" className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Department</span>
          <select required value={form.departmentId} onChange={update('departmentId')} className={inputClass}>
            <option value="">Choose a department…</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
          <input type="email" required value={form.email} onChange={update('email')}
            autoComplete="email" className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
          <input type="password" required minLength={6} value={form.password} onChange={update('password')}
            autoComplete="new-password" className={inputClass} />
          <span className="mt-1 block text-xs text-slate-500">At least 6 characters.</span>
        </label>
        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={submitting} className={`w-full ${buttonClass}`}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:underline">Log in</Link>
      </p>
    </AuthCard>
  )
}

import { useAuth } from '../lib/auth'

// Placeholder: built on feature/use-case-form.
export default function MyUseCases() {
  const { profile } = useAuth()
  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-800">My use cases</h1>
      <p className="mt-2 text-slate-600">
        Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}! Your use cases will appear here.
      </p>
    </div>
  )
}

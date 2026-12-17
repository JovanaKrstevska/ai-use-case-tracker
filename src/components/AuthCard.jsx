import Footer from './Footer'

export const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
export const buttonClass =
  'w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50'

export default function AuthCard({ title, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <h1 className="mb-1 text-center text-2xl font-semibold text-slate-800">AI Use-Case Tracker</h1>
          <p className="mb-6 text-center text-sm text-slate-500">{title}</p>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

import Footer from './Footer'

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

import { GITHUB_URL } from '../lib/constants'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 py-4 text-center text-sm text-slate-500">
      AI Use-Case Tracker ·{' '}
      <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
        View the code on GitHub
      </a>
    </footer>
  )
}

import { Navigate } from 'react-router-dom'
import type { ScenarioState } from '../lib/scenarioResolver'

/** While a club conversation loads; an unknown id goes home as before; a failed load can be retried. */
export default function ScenarioLoadState({ state }: { state: Exclude<ScenarioState, { status: 'ready' }> }) {
  if (state.status === 'missing') return <Navigate to="/" replace />
  if (state.status === 'loading') return <div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>
  return (
    <div className="max-w-2xl space-y-3 py-12 text-center">
      <p className="text-sm text-slate-600">This conversation couldn’t be loaded. Check your connection and try again.</p>
      <button type="button" onClick={() => window.location.reload()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
        Try again
      </button>
    </div>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { Bell, Copy } from 'lucide-react'
import { createAdminJam, fetchAdminJam, setAdminJamActive, type AdminJamCode, type AdminJamData } from '../../lib/adminApi'

const DAY_OPTIONS: [number, string][] = [
  [1, '1 day'],
  [7, '7 days'],
  [30, '30 days'],
  [0, 'Never'],
]

/**
 * Admin overview: codes for the secret Carol of the Bells jam. A visitor types one into the bell
 * on the top bar; everyone with the same code plays in the same room at /bells.
 */
export default function AdminJamCard() {
  const [data, setData] = useState<AdminJamData | null>(null)
  const [label, setLabel] = useState('')
  const [days, setDays] = useState(7)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAdminJam()
      .then(setData)
      .catch(() => setError("Couldn't load the jam codes."))
  }, [])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!label.trim()) return
    setBusy(true)
    setError(null)
    try {
      setData(await createAdminJam(label.trim(), days))
      setLabel('')
    } catch {
      setError("Couldn't create the code. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  async function toggle(code: AdminJamCode) {
    setError(null)
    try {
      setData(await setAdminJamActive(code.id, !code.active))
    } catch {
      setError("Couldn't change the code. Please try again.")
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="font-medium text-slate-700">Carol of the Bells jam codes</h2>
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <p className="text-sm text-slate-500">
          The secret jam opens from the bell on the top bar. Everyone who types the same code plays together in one room.
        </p>
        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-2">
          <label className="min-w-[14rem] flex-1 text-sm text-slate-600">
            <span className="mb-1 block">Who is the code for?</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              placeholder="e.g. Club night 17 December"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Works for</span>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              {DAY_OPTIONS.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={busy || !label.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <Bell className="h-4 w-4" aria-hidden />
            Generate code
          </button>
        </form>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {!data ? (
          !error && <p className="text-sm text-slate-400">Loading...</p>
        ) : data.codes.length === 0 ? (
          <p className="text-sm text-slate-500">No codes yet. Name the first one above.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.codes.map((code) => (
              <JamCodeRow key={code.id} code={code} onToggle={() => toggle(code)} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function JamCodeRow({ code, onToggle }: { code: AdminJamCode; onToggle: () => void }) {
  const [copied, setCopied] = useState(false)
  const expired = code.expiresAt !== null && new Date(code.expiresAt).getTime() < Date.now()
  const works = code.active && !expired

  async function copy() {
    try {
      await navigator.clipboard.writeText(code.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard blocked: the code is selectable on screen.
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
      <span className={`select-all font-mono text-base font-semibold ${works ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
        {code.code}
      </span>
      <button type="button" onClick={copy} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline">
        <Copy className="h-3.5 w-3.5" aria-hidden />
        {copied ? 'Copied' : 'Copy'}
      </button>
      <span className="min-w-0 flex-1 text-slate-600">{code.label}</span>
      <span className="text-xs text-slate-500">
        {expired
          ? 'Expired'
          : code.expiresAt
            ? `Until ${new Date(code.expiresAt).toLocaleDateString()}`
            : 'No end date'}
      </span>
      <button
        type="button"
        onClick={onToggle}
        className={`rounded-md border px-2 py-1 text-xs font-medium ${
          code.active ? 'border-slate-300 text-slate-600 hover:bg-slate-50' : 'border-indigo-300 text-indigo-700 hover:bg-indigo-50'
        }`}
      >
        {code.active ? 'Turn off' : 'Turn on'}
      </button>
    </li>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { CEFR_LEVELS, CLUB_LIMITS, MAX_PARTICIPANTS, PROGRAMME_MINUTES, type ClubEventSummary } from '../lib/clubEvents'
import {
  clubErrorMessage,
  createClubEvent,
  deleteClubEvent,
  duplicateClubEvent,
  listClubEvents,
  restoreClubEvent,
} from '../lib/clubEventsApi'
import { Field, buttonClass, inputClass, primaryButtonClass } from '../components/clubEvents/fields'

/** The next Wednesday (the club's day), as YYYY-MM-DD in local time. */
function nextWednesday(): string {
  const d = new Date()
  d.setDate(d.getDate() + ((3 - d.getDay() + 7) % 7 || 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/** Admin: the on-site club's event plans. */
export default function AdminClubEventsPage() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<ClubEventSummary[] | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [form, setForm] = useState({ eventDate: nextWednesday(), theme: '', level: 'B2', expectedParticipants: 12 })

  const load = useCallback(() => {
    listClubEvents(showArchived)
      .then(setEvents)
      .catch((err) => setError(clubErrorMessage(err)))
  }, [showArchived])

  useEffect(() => {
    load()
  }, [load])

  async function act(key: string, fn: () => Promise<void>) {
    setBusy(key)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(clubErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  function remove(e: ClubEventSummary) {
    const name = `${formatDate(e.eventDate)}${e.theme ? ` – ${e.theme}` : ''}`
    const ok = e.firstPublishedAt
      ? window.confirm(
          `Delete “${name}”?\n\nThis event has been published, so it will be archived instead of deleted: its practice page and its new conversations stay reachable, because printed QR codes link to them. You can restore it from the archive.`,
        )
      : window.confirm(`Delete “${name}”?\n\nIt has never been published. The event and its unpublished new conversations are deleted for good.`)
    if (!ok) return
    act(`delete:${e.id}`, async () => {
      await deleteClubEvent(e.id)
      load()
    })
  }

  const visible = events?.filter((e) => showArchived || !e.archivedAt) ?? null

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <Link to="/admin" className="text-sm text-indigo-600 hover:underline">
          ← Admin
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-slate-800">Club events</h1>
        <p className="mt-1 text-sm text-slate-500">
          Plan each on-site club session: six parts in exactly {PROGRAMME_MINUTES} minutes, then networking. Drafts can be saved at any stage.
        </p>
      </div>

      <form
        className="grid items-end gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-[auto_1fr_auto_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault()
          act('create', async () => {
            const { event } = await createClubEvent(form)
            navigate(`/admin/club-events/${event.id}`)
          })
        }}
      >
        <Field label="Date">
          <input type="date" required value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Theme">
          <input value={form.theme} maxLength={CLUB_LIMITS.theme} placeholder="e.g. Neighbours" onChange={(e) => setForm({ ...form, theme: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Level">
          <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={inputClass}>
            {CEFR_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Field>
        <Field label="Participants">
          <input
            type="number"
            min={1}
            max={MAX_PARTICIPANTS}
            value={form.expectedParticipants}
            onChange={(e) => setForm({ ...form, expectedParticipants: Math.max(1, Math.min(MAX_PARTICIPANTS, Math.round(Number(e.target.value) || 1))) })}
            className={`${inputClass} w-20`}
          />
        </Field>
        <button type="submit" disabled={busy !== null} className={primaryButtonClass}>
          <Plus className="h-4 w-4" /> New event
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Events</h2>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived
        </label>
      </div>

      {visible === null ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-slate-500">No events yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {visible.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/admin/club-events/${e.id}`} className="font-medium text-slate-800 hover:underline">
                  {formatDate(e.eventDate)} · {e.theme || 'Untitled'}
                </Link>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {e.archivedAt ? (
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 font-medium text-slate-700">Archived</span>
                  ) : e.status === 'published' ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">Published</span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">Draft</span>
                  )}
                  <span>{e.level}</span>
                  <span>{e.expectedParticipants} people</span>
                  <span className={e.programmeMinutes === PROGRAMME_MINUTES ? '' : 'font-medium text-red-600'}>
                    Parts 1–6: {e.programmeMinutes} min
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/admin/club-events/${e.id}`} className={buttonClass}>
                  <Pencil className="h-4 w-4" /> Edit
                </Link>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={busy !== null}
                  onClick={() =>
                    act(`dup:${e.id}`, async () => {
                      const { event } = await duplicateClubEvent(e.id)
                      navigate(`/admin/club-events/${event.id}`)
                    })
                  }
                >
                  <Copy className="h-4 w-4" /> Duplicate
                </button>
                {e.archivedAt ? (
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={busy !== null}
                    onClick={() =>
                      act(`restore:${e.id}`, async () => {
                        await restoreClubEvent(e.id)
                        load()
                      })
                    }
                  >
                    Restore
                  </button>
                ) : (
                  <button type="button" className={buttonClass} disabled={busy !== null} onClick={() => remove(e)}>
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { fetchLyricsActivities, fetchLyricsLibrary } from '../../lib/teacherToolsApi'
import { CLUB_LIMITS, type SongProblem, type SongSection as Song } from '../../lib/clubEvents'
import { Field, LinesField, TextArea, buttonClass, inputClass } from './fields'

interface Option {
  id: string
  title: string
  artist: string
  group: 'mine' | 'library'
  author?: string
}

const PROBLEM_TEXT: Record<Exclude<SongProblem, null>, string> = {
  missing: 'The chosen lyrics activity has been deleted.',
  private: 'The chosen lyrics activity has been made private by its author.',
  hidden: 'The chosen lyrics activity has been hidden from the public library.',
}

/** Part 6: a lyrics activity from the admin's own list or the public library (its gap-fill prints as the programme's second page). */
export default function SongSection({ value, onChange, problem }: { value: Song; onChange: (next: Song) => void; problem: SongProblem }) {
  const [options, setOptions] = useState<Option[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [mine, library] = await Promise.all([fetchLyricsActivities(), fetchLyricsLibrary()])
      const own: Option[] = mine.map((a) => ({ id: a.id, title: a.title, artist: a.artist, group: 'mine' }))
      const ownIds = new Set(own.map((o) => o.id))
      const shared: Option[] = library.activities
        .filter((a) => !a.mine && !a.hidden && !ownIds.has(a.id))
        .map((a) => ({ id: a.id, title: a.title, artist: a.artist, group: 'library', author: a.authorName }))
      setOptions([...own, ...shared])
    } catch {
      setLoadError('Could not load the lyrics activities.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const chosenAvailable = !value.activityId || !options || options.some((o) => o.id === value.activityId)
  const label = (o: Option) => `${o.title}${o.artist ? ` — ${o.artist}` : ''}${o.author ? ` (by ${o.author})` : ''}`

  return (
    <div className="space-y-4">
      <Field label="Lyrics activity" hint="Prints on the programme’s second page with the activity’s gaps, word bank or options.">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={value.activityId ?? ''}
            onChange={(e) => {
              const o = options?.find((x) => x.id === e.target.value)
              onChange(o ? { ...value, activityId: o.id, title: o.title, artist: o.artist } : { ...value, activityId: null, title: '', artist: '' })
            }}
            className={`${inputClass} max-w-md flex-1`}
          >
            <option value="">{options ? 'Choose a song…' : 'Loading…'}</option>
            {value.activityId && !chosenAvailable && <option value={value.activityId}>{value.title || 'Unavailable activity'} (unavailable)</option>}
            {options && (
              <>
                <optgroup label="My activities">
                  {options.filter((o) => o.group === 'mine').map((o) => (
                    <option key={o.id} value={o.id}>
                      {label(o)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Public library">
                  {options.filter((o) => o.group === 'library').map((o) => (
                    <option key={o.id} value={o.id}>
                      {label(o)}
                    </option>
                  ))}
                </optgroup>
              </>
            )}
          </select>
          <button type="button" className={buttonClass} onClick={load} disabled={loading} title="Reload the list (after creating a new activity)">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <a href="/teacher/tools/lyrics/new" target="_blank" rel="noreferrer" className={buttonClass}>
            <ExternalLink className="h-4 w-4" /> Create new
          </a>
          {value.activityId && chosenAvailable && (
            <a
              href={`/teacher/tools/lyrics/${options?.find((o) => o.id === value.activityId)?.group === 'library' ? 'library/' : ''}${value.activityId}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-indigo-600 hover:underline"
            >
              Open
            </a>
          )}
        </div>
      </Field>
      <p className="text-[11px] text-slate-400">“Create new” opens the lyrics editor in a new tab, so nothing here is lost. Save it there, then press Refresh.</p>
      {loadError && <p className="text-sm text-red-600">{loadError}</p>}
      {(problem || (value.activityId && options && !chosenAvailable)) && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {problem ? PROBLEM_TEXT[problem] : 'The chosen lyrics activity is no longer available to you.'} The documents still name “{value.title}”, but pick another song before
          publishing.
        </p>
      )}
      <Field label="Why it fits the theme">
        <TextArea value={value.why} onChange={(why) => onChange({ ...value, why })} max={CLUB_LIMITS.songWhy} rows={2} />
      </Field>
      <LinesField label="Questions about the song" value={value.questions} onChange={(questions) => onChange({ ...value, questions })} maxItems={CLUB_LIMITS.songQuestionsMax} maxChars={CLUB_LIMITS.question} rows={2} />
      <p className="text-[11px] text-slate-400">The AI writes only the note and the questions: it never writes or quotes lyrics.</p>
    </div>
  )
}

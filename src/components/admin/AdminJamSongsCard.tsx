import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ExternalLink, Music, Pencil } from 'lucide-react'
import { fetchAdminJamSongs, saveAdminJamSong, type AdminJamSong } from '../../lib/adminApi'
import { METERS, meterInfo, parseChart, type Meter } from '../../lib/bells/chart'
import { youTubeId } from '../../lib/lyricsGapFill'

const EMPTY: AdminJamSong = {
  title: '',
  artist: '',
  youtubeId: '',
  meter: '4/4',
  bpm: 100,
  firstBeat: 0,
  key: '',
  chords: '',
  active: true,
  sortOrder: 0,
}

/**
 * Admin overview: the video songs in the jam's song menu (/bells). The video is the main part;
 * the tap-in instruments follow the meter, tempo, first beat and chord chart given here.
 */
export default function AdminJamSongsCard() {
  const [songs, setSongs] = useState<AdminJamSong[] | null>(null)
  const [form, setForm] = useState<AdminJamSong>(EMPTY)
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAdminJamSongs()
      .then((data) => setSongs(data.songs))
      .catch(() => setError("Couldn't load the songs."))
  }, [])

  const videoId = youTubeId(link) ?? (/^[\w-]{11}$/.test(link.trim()) ? link.trim() : null)
  const chart = useMemo(() => parseChart(form.chords), [form.chords])
  const barSeconds = useMemo(() => {
    const { ticksPerBar, secondsPerTick } = meterInfo(form.meter, form.bpm || 100)
    return ticksPerBar * secondsPerTick
  }, [form.meter, form.bpm])
  const valid = form.title.trim() && videoId && form.bpm >= 30 && form.bpm <= 240 && form.firstBeat >= 0 && form.firstBeat <= 600

  const set = <K extends keyof AdminJamSong>(key: K, value: AdminJamSong[K]) => setForm((f) => ({ ...f, [key]: value }))

  function edit(song: AdminJamSong) {
    setForm(song)
    setLink(`https://www.youtube.com/watch?v=${song.youtubeId}`)
    setError(null)
  }

  function reset() {
    setForm(EMPTY)
    setLink('')
  }

  async function save(song: AdminJamSong) {
    setBusy(true)
    setError(null)
    try {
      setSongs((await saveAdminJamSong(song)).songs)
      return true
    } catch {
      setError("Couldn't save the song. Please try again.")
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid || !videoId) return
    if (await save({ ...form, youtubeId: videoId })) reset()
  }

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400'

  return (
    <section className="space-y-3">
      <h2 className="font-medium text-slate-700">Jam songs</h2>
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">
          YouTube songs in the jam's song menu, after the built-in Carol of the Bells. The video plays as the main part; the
          instruments people tap in follow the meter, tempo and chords below, so set them by ear.
        </p>

        {!songs ? (
          !error && <p className="text-sm text-slate-400">Loading...</p>
        ) : songs.length === 0 ? (
          <p className="text-sm text-slate-500">No songs yet. Add the first one below.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {songs.map((song) => (
              <li key={song.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className={`font-medium ${song.active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                  {song.title}
                  {song.artist && <span className="font-normal text-slate-500"> · {song.artist}</span>}
                </span>
                <span className="text-xs text-slate-500">
                  {song.meter} · {song.bpm} bpm{song.key ? ` · ${song.key}` : ''} · bar 1 at {song.firstBeat}s
                </span>
                <a
                  href={`https://www.youtube.com/watch?v=${song.youtubeId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  Video
                </a>
                <span className="flex-1" />
                <button type="button" onClick={() => edit(song)} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline">
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void save({ ...song, active: !song.active })}
                  className={`rounded-md border px-2 py-1 text-xs font-medium ${
                    song.active ? 'border-slate-300 text-slate-600 hover:bg-slate-50' : 'border-indigo-300 text-indigo-700 hover:bg-indigo-50'
                  }`}
                >
                  {song.active ? 'Hide' : 'Show'}
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-medium text-slate-700">{form.id ? `Edit “${form.title}”` : 'Add a song'}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-600 sm:col-span-2">
              <span className="mb-1 block">YouTube link</span>
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className={input} />
              {link && !videoId && <span className="mt-1 block text-xs text-red-600">That doesn't look like a YouTube video link.</span>}
            </label>
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Title</span>
              <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={80} className={input} />
            </label>
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Artist / version</span>
              <input value={form.artist} onChange={(e) => set('artist', e.target.value)} maxLength={80} placeholder="e.g. Sia (a cappella)" className={input} />
            </label>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <label className="text-sm text-slate-600">
                <span className="mb-1 block">Meter</span>
                <select value={form.meter} onChange={(e) => set('meter', e.target.value as Meter)} className={input}>
                  {METERS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-600">
                <span className="mb-1 block">Tempo (bpm)</span>
                <input type="number" min={30} max={240} step={0.1} value={form.bpm} onChange={(e) => set('bpm', Number(e.target.value))} className={input} />
              </label>
              <label className="text-sm text-slate-600">
                <span className="mb-1 block">Bar 1 starts at (s)</span>
                <input type="number" min={0} max={600} step={0.01} value={form.firstBeat} onChange={(e) => set('firstBeat', Number(e.target.value))} className={input} />
              </label>
            </div>
            <p className="-mt-1 text-xs text-slate-500 sm:col-span-2">
              In 6/8 and 12/8 the tempo counts the felt beat (dotted quarter). One bar lasts {barSeconds.toFixed(2)} s.
            </p>
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Key (shown only to you)</span>
              <input value={form.key} onChange={(e) => set('key', e.target.value)} maxLength={12} placeholder="e.g. Db" className={input} />
            </label>
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Menu order</span>
              <input type="number" step={1} value={form.sortOrder} onChange={(e) => set('sortOrder', Math.round(Number(e.target.value)))} className={input} />
            </label>
            <label className="text-sm text-slate-600 sm:col-span-2">
              <span className="mb-1 block">Chords, one per bar</span>
              <textarea
                value={form.chords}
                onChange={(e) => set('chords', e.target.value)}
                rows={3}
                maxLength={4000}
                placeholder="[Ebm Ab Db Db]x2 [F Bbm Gb Db]x2"
                className={`${input} font-mono`}
              />
              <span className="mt-1 block text-xs text-slate-500">
                Spaces or | between bars. [ … ]x4 repeats, % repeats the bar before, - is a bar with no chord, C,G splits a bar. The
                chart starts again from the top when it runs out.{' '}
                {chart.bars.length > 0 && `${chart.bars.length} bars (${Math.round(chart.bars.length * barSeconds)} s) before it repeats.`}
              </span>
              {chart.unknown.length > 0 && (
                <span className="mt-1 block text-xs text-red-600">Can't read: {chart.unknown.slice(0, 8).join(', ')}</span>
              )}
            </label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || !valid}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              <Music className="h-4 w-4" aria-hidden />
              {form.id ? 'Save changes' : 'Add song'}
            </button>
            {(form.id || link || form.title) && (
              <button type="button" onClick={reset} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}

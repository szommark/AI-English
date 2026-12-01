import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ShadowingRunner, { type ShadowItem } from '../components/PronunciationPractice/ShadowingRunner'
import { getPhoneme } from '../data/phonemes'
import { clubPracticeCheckId, sanitizeShadowing, type ShadowingSection } from '../lib/clubEvents'
import { practiceItems, practiceSeconds } from '../lib/clubPractice'
import { supabase } from '../lib/supabase'
import { useLanguage, type Lang } from '../lib/i18n'

/**
 * A club event's 5-minute shadowing practice (signed in; the QR code on the host script and the
 * programme). Read through club_event_practice(), which only answers for an event that has been
 * published, and only with its shadowing part.
 */

const COPY: Record<Lang, { kicker: string; title: string; intro: (min: number) => string; sound: string; round2: string; missing: string; error: string; retry: string; club: string; done: string }> = {
  hu: {
    kicker: 'Klubalkalom',
    title: 'Shadowing gyakorlás',
    intro: (min) => `Kb. ${min} perc: a szavak, a minimálpárok, aztán a nyelvtörő, kétszer körbe. Hallgasd meg, várd meg a sípszót, és mondd utána.`,
    sound: 'Célhang',
    round2: '2. kör',
    missing: 'Ez a gyakorlás nem található. Lehet, hogy a link hibás, vagy az alkalom még nincs közzétéve.',
    error: 'A gyakorlást most nem sikerült betölteni.',
    retry: 'Újra',
    club: 'A klubról',
    done: 'Kész!',
  },
  en: {
    kicker: 'Club session',
    title: 'Shadowing practice',
    intro: (min) => `About ${min} minute${min === 1 ? '' : 's'}: the words, the minimal pairs, then the tongue twister, twice round. Listen, wait for the beep, then repeat.`,
    sound: 'Target sound',
    round2: 'Round 2',
    missing: 'This practice can’t be found. The link may be wrong, or the session isn’t published yet.',
    error: 'The practice couldn’t be loaded right now.',
    retry: 'Try again',
    club: 'About the club',
    done: 'Done!',
  },
  de: {
    kicker: 'Clubtreffen',
    title: 'Shadowing-Übung',
    intro: (min) => `Etwa ${min} ${min === 1 ? 'Minute' : 'Minuten'}: die Wörter, die Minimalpaare, dann der Zungenbrecher, zwei Runden. Hör zu, warte auf den Piepton und sprich nach.`,
    sound: 'Ziellaut',
    round2: 'Runde 2',
    missing: 'Diese Übung wurde nicht gefunden. Vielleicht ist der Link falsch, oder das Treffen ist noch nicht veröffentlicht.',
    error: 'Die Übung konnte gerade nicht geladen werden.',
    retry: 'Erneut versuchen',
    club: 'Über den Club',
    done: 'Fertig!',
  },
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface Practice {
  eventDate: string
  theme: string
  shadowing: ShadowingSection
}

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ready'; practice: Practice }

function formatDate(iso: string, lang: Lang): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(lang === 'hu' ? 'hu-HU' : lang === 'de' ? 'de-DE' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function ClubPracticePage() {
  const { eventId } = useParams()
  const { lang } = useLanguage()
  const copy = COPY[lang]
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!eventId || !UUID_RE.test(eventId)) {
      setState({ status: 'missing' })
      return
    }
    let alive = true
    setState({ status: 'loading' })
    supabase
      .rpc('club_event_practice', { p_event_id: eventId })
      .then(({ data, error }) => {
        if (!alive) return
        if (error) {
          setState({ status: 'error' })
          return
        }
        const row = (Array.isArray(data) ? data[0] : data) as { event_date: string; theme: string; shadowing: unknown } | undefined
        setState(row ? { status: 'ready', practice: { eventDate: row.event_date, theme: row.theme, shadowing: sanitizeShadowing(row.shadowing) } } : { status: 'missing' })
      })
    return () => {
      alive = false
    }
  }, [eventId, attempt])

  const practice = state.status === 'ready' ? state.practice : null
  const plan = useMemo(() => (practice ? practiceItems(practice.shadowing) : []), [practice])
  const items: ShadowItem[] = useMemo(
    () =>
      plan.map((p, i) => ({
        text: p.text,
        display: p.label,
        // Round 2 is marked on its first item.
        speaker: p.round === 2 && plan[i - 1]?.round === 1 ? copy.round2 : undefined,
      })),
    [plan, copy.round2],
  )

  if (state.status === 'loading') return <div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>
  if (state.status !== 'ready' || !practice || !eventId) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-12 text-center">
        <p className="text-sm text-slate-600">{state.status === 'error' ? copy.error : copy.missing}</p>
        <div className="flex justify-center gap-4">
          {state.status === 'error' && (
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
              {copy.retry}
            </button>
          )}
          <Link to="/club" className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
            {copy.club}
          </Link>
        </div>
      </div>
    )
  }

  const phoneme = getPhoneme(practice.shadowing.phonemeId)
  const minutes = Math.max(1, Math.round(practiceSeconds(plan) / 60))

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6d14]">
          {copy.kicker} · {formatDate(practice.eventDate, lang)}
          {practice.theme ? ` · ${practice.theme}` : ''}
        </p>
        <h1 className="mt-1 font-brand text-3xl font-semibold text-[#0f2a24]">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{copy.intro(minutes)}</p>
        {phoneme && (
          <p className="mt-2 text-sm text-slate-700">
            {copy.sound}: <span className="font-semibold">/{phoneme.ipaSymbol}/</span>
          </p>
        )}
      </div>
      {items.length > 0 ? (
        <ShadowingRunner key={eventId} items={items} checkId={clubPracticeCheckId(eventId)} fallbackToListenOnly finishedLabel={copy.done} />
      ) : (
        <p className="text-sm text-slate-600">{copy.missing}</p>
      )}
    </div>
  )
}

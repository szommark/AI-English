import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  Baby, Bell, BellRing, Church, Circle, Disc3, Drum, Feather, Guitar, Megaphone, MicVocal, Music, Music2, Music3, Music4,
  Piano, Snowflake, Sparkles, Star, Triangle, Users, Waves, Wind, type LucideIcon,
} from 'lucide-react'
import { bellsCopy } from '../data/bellsCopy'
import { useLanguage } from '../lib/i18n'
import { BellsEngine } from '../lib/bells/engine'
import { JamRoom, checkJamCode, playerId, saveJamCode, saveName, savedJamCode, savedName, type Member } from '../lib/bells/room'
import { BEATS_PER_BAR, PART_GROUPS, SECONDS_PER_BEAT, SECTIONS, SONG_SECONDS, TOTAL_BARS, TOTAL_BEATS, sectionAt, type PartId, type Section } from '../lib/bells/score'
import JamCodeForm from '../components/Bells/JamCodeForm'

/**
 * The secret Carol of the Bells jam, opened with an admin-made code from the bell on the top bar.
 * Anyone in the room presses Start and the carol plays through to the end (no pause, no seeking);
 * each person picks an instrument and keeps tapping to bring it in. "Hear everyone" adds the parts
 * the others are tapping; "Only me" plays just your own. Everyone sees who is in the room.
 */

const MUSIC_SECONDS = TOTAL_BEATS * SECONDS_PER_BEAT
/** Taps are sent to the room at most this often; each one holds the part for about a bar. */
const SEND_EVERY_MS = 300
/** How long a player's name glows after their tap. */
const GLOW_MS = 600

const PART_ICONS: Record<PartId, LucideIcon> = {
  chimes: BellRing,
  handbells: Bell,
  celesta: Sparkles,
  glock: Star,
  sleigh: Snowflake,
  triangle: Triangle,
  choirMale: Users,
  choirFemale: MicVocal,
  choirChildren: Baby,
  violin: Music,
  cello: Music2,
  strings: Music3,
  bass: Guitar,
  harp: Music4,
  flute: Wind,
  oboe: Feather,
  clarinet: Waves,
  horn: Disc3,
  trumpet: Megaphone,
  tuba: Circle,
  piano: Piano,
  organ: Church,
  timpani: Drum,
  snare: Drum,
}

/** The verses on the bar: where each begins and ends. */
const VERSES = SECTIONS.reduce<{ verse: Section['verse']; startBar: number; endBar: number }[]>((list, s) => {
  const last = list[list.length - 1]
  if (last?.verse === s.verse) return list
  if (last) last.endBar = s.startBar
  return [...list, { verse: s.verse, startBar: s.startBar, endBar: TOTAL_BARS }]
}, [])

/** 0:00 style. */
function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

type Phase = 'checking' | 'code' | 'lobby' | 'room'

export default function BellsJamPage() {
  const { lang } = useLanguage()
  const c = bellsCopy[lang]

  const [phase, setPhase] = useState<Phase>('checking')
  const [roomId, setRoomId] = useState<string | null>(null)
  const [name, setName] = useState(savedName)
  const [members, setMembers] = useState<Member[]>([])
  const [connected, setConnected] = useState(false)
  const [part, setPart] = useState<PartId | null>(null)
  const [hearOthers, setHearOthers] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [hasPlayed, setHasPlayed] = useState(false)
  const [audioError, setAudioError] = useState(false)

  const me = useMemo(() => playerId(), [])
  const engineRef = useRef<BellsEngine | null>(null)
  const roomRef = useRef<JamRoom | null>(null)
  const lastSentRef = useRef(0)
  const lastTapRef = useRef(new Map<string, number>())
  const memberIdsRef = useRef(new Set<string>())
  const padRef = useRef<HTMLButtonElement | null>(null)

  // A saved or linked (?code=) code opens the room straight away; otherwise ask for one.
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get('code')
    const code = fromLink ?? savedJamCode()
    if (!code) {
      setPhase('code')
      return
    }
    let cancelled = false
    checkJamCode(code)
      .then((id) => {
        if (cancelled) return
        if (id) {
          saveJamCode(code.trim().toUpperCase())
          setRoomId(id)
          setPhase('lobby')
        } else {
          saveJamCode(null)
          setPhase('code')
        }
      })
      .catch(() => !cancelled && setPhase('code'))
    return () => {
      cancelled = true
    }
  }, [])

  // Leave the room and close the audio when the page closes.
  useEffect(
    () => () => {
      roomRef.current?.leave()
      engineRef.current?.dispose()
    },
    [],
  )

  // Song position, section and the name glows.
  useEffect(() => {
    if (phase !== 'room') return
    const id = window.setInterval(() => {
      setNow(Date.now())
      setElapsed(engineRef.current?.elapsed() ?? 0)
    }, 100)
    return () => window.clearInterval(id)
  }, [phase])

  const enterRoom = useCallback(() => {
    if (!roomId) return
    let engine: BellsEngine
    try {
      engine = new BellsEngine()
    } catch {
      setAudioError(true)
      return
    }
    void engine.unlock()
    engine.onEnd = () => setPlaying(false)
    engineRef.current = engine

    const trimmed = name.trim().slice(0, 24) || savedName()
    saveName(trimmed)
    setName(trimmed)

    const startFrom = (seconds: number) => {
      engine.start(seconds)
      setPlaying(true)
      setHasPlayed(true)
    }

    roomRef.current = new JamRoom(roomId, { id: me, name: trimmed, part: null }, {
      onMembers: (list) => {
        setConnected(true)
        setMembers(list)
        const ids = new Set(list.map((m) => m.id))
        for (const id of memberIdsRef.current) if (!ids.has(id)) engine.forget(id)
        memberIdsRef.current = ids
      },
      onStart: () => {
        // Already playing: tell the starter where we are, the longest-running song wins.
        if (engine.isPlaying && engine.elapsed() < MUSIC_SECONDS) roomRef.current?.state(engine.elapsed())
        else startFrom(0.08)
      },
      onState: (theirs) => {
        const target = theirs + 0.1
        if (target >= MUSIC_SECONDS - 1) return
        if (!engine.isPlaying || target - engine.elapsed() > 1) startFrom(target)
      },
      onHello: () => {
        if (engine.isPlaying && engine.elapsed() < MUSIC_SECONDS) roomRef.current?.state(engine.elapsed())
      },
      onTap: (from, tapped) => {
        engine.tap(tapped, from)
        lastTapRef.current.set(from, Date.now())
      },
    })
    setPhase('room')
  }, [roomId, name, me])

  const start = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return
    engine.start(0)
    setPlaying(true)
    setHasPlayed(true)
    roomRef.current?.start()
  }, [])

  const tap = useCallback(() => {
    const engine = engineRef.current
    if (!engine || !part) return
    void engine.unlock()
    engine.tap(part)
    lastTapRef.current.set(me, Date.now())
    // Restart the gold ring pulse on every tap.
    const pad = padRef.current
    if (pad) {
      pad.classList.remove('bells-pulse')
      void pad.offsetWidth
      pad.classList.add('bells-pulse')
    }
    const t = Date.now()
    if (t - lastSentRef.current >= SEND_EVERY_MS) {
      lastSentRef.current = t
      roomRef.current?.tap(part)
    }
  }, [part, me])

  // The space bar taps too (unless typing somewhere).
  useEffect(() => {
    if (phase !== 'room') return
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      e.preventDefault()
      tap()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, tap])

  const choosePart = (next: PartId) => {
    setPart(next)
    roomRef.current?.update({ part: next })
    // The pad sits above the long instrument list: bring it into view on small screens.
    window.requestAnimationFrame(() => padRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const toggleHear = (on: boolean) => {
    setHearOthers(on)
    engineRef.current?.setHearOthers(on)
  }

  const changeCode = () => {
    roomRef.current?.leave()
    roomRef.current = null
    engineRef.current?.dispose()
    engineRef.current = null
    saveJamCode(null)
    setPlaying(false)
    setMembers([])
    setConnected(false)
    setRoomId(null)
    setPhase('code')
  }

  const progress = Math.min(1, elapsed / MUSIC_SECONDS)
  const currentBar = Math.floor(elapsed / (SECONDS_PER_BEAT * BEATS_PER_BAR))
  const currentSection = playing ? sectionAt(Math.min(currentBar, TOTAL_BARS - 1)) : null

  return (
    <div className="relative">
      <Snowfall />
      <div className="relative z-10 mx-auto max-w-3xl border-2 border-[var(--club-gold)] bg-[var(--club-green)] p-1.5 text-[var(--club-cream)] shadow-xl">
        <div className="space-y-6 border border-[rgba(201,162,39,0.55)] px-5 py-7 sm:px-8">
          <header className="text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--club-gold)]">✦ {c.composer} ✦</p>
            <h1 className="mt-2 font-brand text-4xl font-semibold text-[var(--club-gold-light)] sm:text-5xl">{c.title}</h1>
          </header>

          {phase === 'checking' && <p className="text-center text-sm text-[var(--club-gold-light)]">{c.codeChecking}</p>}

          {phase === 'code' && (
            <div className="mx-auto max-w-sm">
              <JamCodeForm
                onOpen={(code, id) => {
                  saveJamCode(code)
                  setRoomId(id)
                  setPhase('lobby')
                }}
              />
            </div>
          )}

          {phase === 'lobby' && (
            <div className="mx-auto max-w-md space-y-4 text-center">
              <p className="text-[var(--club-cream)]">{c.enterIntro}</p>
              <label className="block text-left text-sm text-[var(--club-gold-light)]">
                {c.yourName}
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={24}
                  className="mt-1 w-full border border-[var(--club-gold)] bg-[var(--club-paper)] px-3 py-2 text-[var(--club-green)] focus:outline-none focus:ring-2 focus:ring-[var(--club-gold-light)]"
                />
              </label>
              {audioError && <p className="text-sm text-red-200">{c.noAudio}</p>}
              <button
                type="button"
                onClick={enterRoom}
                className="bg-[var(--club-gold)] px-6 py-3 font-semibold text-[var(--club-green)] hover:bg-[var(--club-gold-light)]"
              >
                {c.enter}
              </button>
            </div>
          )}

          {phase === 'room' && (
            <>
              {/* Where the song is: the watch, the status and the verse bar */}
              <section aria-label={c.playing} className="flex items-center gap-4">
                <SongWatch progress={progress} elapsed={elapsed} caption={c.songLength} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-[var(--club-gold-light)]">
                      {currentSection ? `${c.verses[currentSection.verse]} · ${c.sections[currentSection.id]}` : c.waiting}
                    </p>
                    {!playing && (
                      <button
                        type="button"
                        onClick={start}
                        className="bg-[var(--club-gold)] px-5 py-2 text-sm font-semibold text-[var(--club-green)] hover:bg-[var(--club-gold-light)]"
                      >
                        {hasPlayed ? c.again : c.start}
                      </button>
                    )}
                  </div>
                  <div
                    className="relative h-3 border border-[var(--club-gold)] bg-[var(--club-green-soft)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress * 100)}
                  >
                    <div className="h-full bg-[var(--club-gold)] transition-[width] duration-100 ease-linear" style={{ width: `${progress * 100}%` }} />
                    {/* A thin mark at each part, a full-height one where a verse begins. */}
                    {SECTIONS.slice(1).map((s, i) => {
                      const verseStart = SECTIONS[i].verse !== s.verse
                      return (
                        <span
                          key={`${s.verse}-${s.id}`}
                          aria-hidden
                          className={`absolute w-px bg-[var(--club-gold-light)] ${verseStart ? '-top-1 h-[calc(100%+0.5rem)] w-0.5' : 'top-1/2 h-1/2'}`}
                          style={{ left: `${(s.startBar / TOTAL_BARS) * 100}%` }}
                        />
                      )
                    })}
                  </div>
                  <div className="relative h-4 text-[11px]">
                    {VERSES.map((v) => (
                      <span
                        key={v.verse}
                        className={`absolute truncate px-1 ${currentSection?.verse === v.verse ? 'font-semibold text-[var(--club-gold-light)]' : 'text-[var(--club-gold)]'}`}
                        style={{ left: `${(v.startBar / TOTAL_BARS) * 100}%`, width: `${((v.endBar - v.startBar) / TOTAL_BARS) * 100}%` }}
                      >
                        {c.verses[v.verse]}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              {/* Tap pad */}
              {part && (
                <section className="space-y-2 text-center">
                  <button
                    ref={padRef}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault()
                      tap()
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') tap()
                    }}
                    className={`mx-auto flex h-40 w-40 select-none touch-manipulation flex-col items-center justify-center gap-2 rounded-full border-4 border-[var(--club-gold)] bg-[var(--club-green-soft)] text-[var(--club-gold-light)] active:scale-95 sm:h-48 sm:w-48`}
                  >
                    {(() => {
                      const Icon = PART_ICONS[part]
                      return <Icon className="h-12 w-12" aria-hidden />
                    })()}
                    <span className="px-3 text-sm font-semibold">{c.tapPad(c.parts[part])}</span>
                  </button>
                  <p className="text-xs text-[var(--club-gold-light)]">{c.tapHint}</p>
                </section>
              )}

              {/* Instrument picker, by group */}
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--club-gold)]">{c.pickPart}</h2>
                {PART_GROUPS.map((group) => (
                  <div key={group.id} className="space-y-1.5">
                    <h3 className="text-xs text-[var(--club-gold-light)]">{c.groups[group.id]}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {group.parts.map((id) => {
                        const Icon = PART_ICONS[id]
                        const selected = part === id
                        const taken = members.filter((m) => m.id !== me && m.part === id).length
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => choosePart(id)}
                            aria-pressed={selected}
                            className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-sm ${
                              selected
                                ? 'border-[var(--club-gold-light)] bg-[var(--club-gold)] font-semibold text-[var(--club-green)]'
                                : 'border-[var(--club-gold)] text-[var(--club-cream)] hover:bg-[var(--club-green-soft)]'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden />
                            {c.parts[id]}
                            {taken > 0 && (
                              <span className="rounded-full bg-[var(--club-cream)] px-1.5 text-[11px] font-semibold leading-4 text-[var(--club-green)]">{taken}</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </section>

              {/* Listening mode */}
              <section className="flex flex-wrap items-center justify-center gap-2 text-sm">
                <span className="text-[var(--club-gold)]">{c.modeLabel}:</span>
                {([true, false] as const).map((on) => (
                  <button
                    key={String(on)}
                    type="button"
                    onClick={() => toggleHear(on)}
                    aria-pressed={hearOthers === on}
                    className={`border px-3 py-1.5 ${
                      hearOthers === on
                        ? 'border-[var(--club-gold-light)] bg-[var(--club-gold)] font-semibold text-[var(--club-green)]'
                        : 'border-[var(--club-gold)] text-[var(--club-cream)] hover:bg-[var(--club-green-soft)]'
                    }`}
                  >
                    {on ? c.hearEveryone : c.onlyMe}
                  </button>
                ))}
              </section>

              {/* Who is here */}
              <section className="space-y-2 border-t border-[rgba(201,162,39,0.55)] pt-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--club-gold)]">
                  {connected ? c.inRoom(members.length) : c.connecting}
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const glowing = now - (lastTapRef.current.get(m.id) ?? 0) < GLOW_MS
                    const Icon = m.part ? PART_ICONS[m.part] : null
                    return (
                      <li
                        key={m.id}
                        className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-sm transition-colors ${
                          glowing
                            ? 'border-[var(--club-gold-light)] bg-[var(--club-gold)] text-[var(--club-green)]'
                            : 'border-[var(--club-gold)] text-[var(--club-cream)]'
                        }`}
                      >
                        {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
                        <span className="font-medium">{m.name}</span>
                        {m.id === me && <span className="text-xs">({c.you})</span>}
                        <span className="text-xs opacity-80">· {m.part ? c.parts[m.part] : c.noPart}</span>
                      </li>
                    )
                  })}
                </ul>
              </section>

              <div className="text-center">
                <button type="button" onClick={changeCode} className="text-xs text-[var(--club-gold)] underline-offset-4 hover:underline">
                  {c.changeCode}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * A stopwatch face: the song's full length in the middle, a hand that goes round once over the
 * song, and the time played so far beneath it.
 */
function SongWatch({ progress, elapsed, caption }: { progress: number; elapsed: number; caption: string }) {
  const r = 40
  const circumference = 2 * Math.PI * r
  const angle = progress * 360
  return (
    <figure className="flex shrink-0 flex-col items-center gap-1">
      <svg viewBox="0 0 100 112" className="h-28 w-24" role="img" aria-label={`${caption}: ${clock(SONG_SECONDS)}`}>
        {/* Crown and buttons of the stopwatch */}
        <rect x="45" y="2" width="10" height="7" fill="var(--club-gold)" />
        <rect x="41" y="8" width="18" height="4" fill="var(--club-gold)" />
        <rect x="78" y="16" width="8" height="5" fill="var(--club-gold)" transform="rotate(45 82 18)" />
        <g transform="translate(50 62)">
          <circle r={r + 6} fill="var(--club-green-soft)" stroke="var(--club-gold)" strokeWidth="2.5" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="0" y1={-r} x2="0" y2={-r + (i % 3 === 0 ? 6 : 3)} stroke="var(--club-gold-light)" strokeWidth="1.5" transform={`rotate(${i * 30})`} />
          ))}
          {/* Time played so far, as a gold arc */}
          <circle
            r={r - 9}
            fill="none"
            stroke="var(--club-gold)"
            strokeWidth="3"
            strokeDasharray={`${progress * 2 * Math.PI * (r - 9)} ${circumference}`}
            transform="rotate(-90)"
          />
          <text y="2" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--club-cream)" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {clock(SONG_SECONDS)}
          </text>
          <text y="15" textAnchor="middle" fontSize="9" fill="var(--club-gold-light)" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {clock(elapsed)}
          </text>
          {/* The hand: a pointer at the rim, so it never covers the numbers */}
          <line x1="0" y1={-(r - 15)} x2="0" y2={-(r + 2)} stroke="var(--club-gold-light)" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${angle})`} />
        </g>
      </svg>
      <figcaption className="text-[11px] text-[var(--club-gold)]">{caption}</figcaption>
    </figure>
  )
}

/** Snow over the whole page while the jam is open. */
function Snowfall() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 8 + Math.random() * 14,
        duration: 9 + Math.random() * 12,
        delay: -Math.random() * 20,
        drift: (Math.random() - 0.5) * 120,
        opacity: 0.45 + Math.random() * 0.5,
      })),
    [],
  )
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="bells-flake"
          style={
            {
              left: `${f.left}%`,
              fontSize: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              textShadow: '0 0 3px rgba(15, 42, 36, 0.6)',
              '--drift': `${f.drift}px`,
            } as CSSProperties
          }
        >
          {/* Text style (U+FE0E), so it is a white flake, not a blue emoji. */}
          {'\u2744\uFE0E'}
        </span>
      ))}
    </div>
  )
}

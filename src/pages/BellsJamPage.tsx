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
import { BUILTIN_PLAN, BUILTIN_SONG_ID, listJamSongs, videoPlan, type VideoSong } from '../lib/bells/songs'
import { YT_STATE, loadYouTube, type YTPlayer } from '../lib/bells/youtube'
import JamCodeForm from '../components/Bells/JamCodeForm'

/**
 * The secret jam, opened with an admin-made code from the bell on the top bar. The room picks a
 * song from the menu: the built-in Carol of the Bells (all synthesised) or a YouTube recording the
 * admin added, where the video is the main part. Anyone presses Start and the song plays through to
 * the end (no pause, no seeking); each person picks an instrument and keeps tapping to bring it in.
 * "Hear everyone" adds the parts the others are tapping; "Only me" plays just your own.
 */

const MUSIC_SECONDS = TOTAL_BEATS * SECONDS_PER_BEAT
/** Taps are sent to the room at most this often; each one holds the part for about a bar. */
const SEND_EVERY_MS = 300
/** How long a player's name glows after their tap. */
const GLOW_MS = 600
/** A video song's parts are written this far ahead until the video tells its own length. */
const VIDEO_PLAN_SECONDS = 900
/** How far (seconds) the instruments may drift from the video before they are moved. */
const VIDEO_DRIFT = 0.08
/** A video that hasn't started this long after Start was probably blocked by the browser. */
const JOIN_CHECK_MS = 2500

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
  const [code, setCode] = useState<string | null>(null)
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
  const [songs, setSongs] = useState<VideoSong[]>([])
  const [songId, setSongId] = useState(BUILTIN_SONG_ID)
  const [videoLength, setVideoLength] = useState<number | null>(null)
  const [needsJoin, setNeedsJoin] = useState(false)
  const [videoError, setVideoError] = useState(false)

  const me = useMemo(() => playerId(), [])
  const engineRef = useRef<BellsEngine | null>(null)
  const roomRef = useRef<JamRoom | null>(null)
  const lastSentRef = useRef(0)
  const lastTapRef = useRef(new Map<string, number>())
  const memberIdsRef = useRef(new Set<string>())
  const padRef = useRef<HTMLButtonElement | null>(null)
  // Song state the room's handlers read (they are made once, when entering the room).
  const songsRef = useRef<VideoSong[]>([])
  const songIdRef = useRef(BUILTIN_SONG_ID)
  /** A song someone else picked before the menu had loaded. */
  const wantedSongRef = useRef<string | null>(null)
  const playingRef = useRef(false)
  const durationRef = useRef(0)
  // The YouTube player.
  const videoBoxRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YTPlayer | null>(null)
  const playerReadyRef = useRef(false)
  /** Where the room's song should be: seconds in at performance.now() `at`. */
  const roomClockRef = useRef<{ from: number; at: number } | null>(null)
  const videoStartedRef = useRef(false)
  const lastVideoTimeRef = useRef(-1)
  const driftRef = useRef<number[]>([])
  const joinTimerRef = useRef<number | null>(null)

  const videoSong = songs.find((s) => s.id === songId) ?? null

  /** Everything that plays, switches or follows the song. Uses refs only, so it is made once. */
  const jam = useMemo(() => {
    const videoOf = (id: string) => songsRef.current.find((s) => s.id === id) ?? null
    const isBuiltin = () => songIdRef.current === BUILTIN_SONG_ID

    const setRunning = (on: boolean) => {
      playingRef.current = on
      setPlaying(on)
      if (on) setHasPlayed(true)
    }

    /** Seconds into the room's song. */
    const position = (): number => {
      if (!playingRef.current) return 0
      if (isBuiltin()) return engineRef.current?.elapsed() ?? 0
      const p = playerRef.current
      if (p && playerReadyRef.current && videoStartedRef.current) return p.getCurrentTime()
      const clockNow = roomClockRef.current
      return clockNow ? clockNow.from + (performance.now() - clockNow.at) / 1000 : 0
    }

    /** The song's length in seconds (Infinity while a video hasn't said). */
    const length = () => (isBuiltin() ? MUSIC_SECONDS : durationRef.current || Infinity)

    const playVideoAt = (from: number) => {
      const p = playerRef.current
      if (!p || !playerReadyRef.current) return // onReady picks it up from roomClockRef
      videoStartedRef.current = false
      p.seekTo(from, true)
      p.playVideo()
      if (joinTimerRef.current !== null) window.clearTimeout(joinTimerRef.current)
      joinTimerRef.current = window.setTimeout(() => {
        const state = playerRef.current?.getPlayerState()
        if (playingRef.current && state !== YT_STATE.playing && state !== YT_STATE.buffering) setNeedsJoin(true)
      }, JOIN_CHECK_MS)
    }

    /** Plays the chosen song from `from` seconds, here only (the caller tells the room). */
    const startLocal = (from: number) => {
      const engine = engineRef.current
      if (!engine) return
      roomClockRef.current = { from, at: performance.now() }
      setRunning(true)
      if (isBuiltin()) {
        engine.start(from)
        return
      }
      engine.stop()
      driftRef.current = []
      playVideoAt(from)
    }

    const stopLocal = () => {
      engineRef.current?.stop()
      if (!isBuiltin() && playerReadyRef.current) playerRef.current?.pauseVideo()
      setRunning(false)
    }

    /** Switches the menu to `id` (only while nothing plays). */
    const selectSong = (id: string) => {
      if (playingRef.current) return
      if (id !== BUILTIN_SONG_ID && !videoOf(id)) {
        wantedSongRef.current = id
        return
      }
      wantedSongRef.current = null
      if (id === songIdRef.current) return
      if (playerReadyRef.current) playerRef.current?.stopVideo()
      songIdRef.current = id
      setSongId(id)
      setVideoError(false)
      setNeedsJoin(false)
      setHasPlayed(false)
      durationRef.current = 0
      setVideoLength(null)
      const song = videoOf(id)
      engineRef.current?.setPlan(song ? videoPlan(song, VIDEO_PLAN_SECONDS) : BUILTIN_PLAN)
    }

    /** The YouTube player's state changed. */
    const onVideoState = (state: number) => {
      const p = playerRef.current
      const engine = engineRef.current
      if (!p || !engine || isBuiltin()) return
      if (state === YT_STATE.playing) {
        setNeedsJoin(false)
        const d = p.getDuration()
        if (d > 0 && d !== durationRef.current) {
          durationRef.current = d
          setVideoLength(d)
          const song = videoOf(songIdRef.current)
          if (song && d > VIDEO_PLAN_SECONDS) engine.setPlan(videoPlan(song, d))
        }
        if (!playingRef.current) {
          // Someone clicked the video itself: that counts as Start.
          roomClockRef.current = { from: p.getCurrentTime(), at: performance.now() }
          setRunning(true)
          roomRef.current?.start(songIdRef.current)
        }
        videoStartedRef.current = true
        driftRef.current = []
        lastVideoTimeRef.current = -1
        engine.align(p.getCurrentTime())
      } else if (state === YT_STATE.buffering) {
        engine.stop()
      } else if (state === YT_STATE.paused) {
        engine.stop()
        // No pausing in the jam: a click on the video starts it again.
        if (playingRef.current && videoStartedRef.current) p.playVideo()
        else if (playingRef.current) setNeedsJoin(true)
      } else if (state === YT_STATE.ended) {
        engine.stop()
        videoStartedRef.current = false
        setRunning(false)
      }
    }

    /** Keeps the instruments on the video's clock (called every 100 ms). */
    const followVideo = () => {
      if (!playingRef.current || isBuiltin()) return
      const p = playerRef.current
      const engine = engineRef.current
      if (!p || !engine || !playerReadyRef.current || p.getPlayerState() !== YT_STATE.playing) return
      const t = p.getCurrentTime()
      if (t === lastVideoTimeRef.current) return // no fresh reading yet
      lastVideoTimeRef.current = t
      if (!engine.isPlaying) {
        engine.align(t)
        driftRef.current = []
        return
      }
      // The player's time arrives late, never early: the largest gap of the last few is the truest.
      const gaps = driftRef.current
      gaps.push(t - engine.elapsed())
      if (gaps.length > 8) gaps.shift()
      if (gaps.length < 4) return
      const gap = Math.max(...gaps)
      if (Math.abs(gap) > VIDEO_DRIFT) {
        engine.align(engine.elapsed() + gap)
        driftRef.current = []
      }
    }

    /** The video player is ready: play it if a Start came in while it loaded. */
    const onVideoReady = () => {
      playerReadyRef.current = true
      const clockNow = roomClockRef.current
      if (playingRef.current && clockNow && !isBuiltin()) playVideoAt(clockNow.from + (performance.now() - clockNow.at) / 1000)
    }

    /** The browser blocked the video: a click here plays it at the room's position. */
    const joinVideo = () => {
      setNeedsJoin(false)
      void engineRef.current?.unlock()
      playVideoAt(position())
    }

    return { videoOf, isBuiltin, position, length, startLocal, stopLocal, selectSong, onVideoState, followVideo, onVideoReady, joinVideo }
  }, [])

  // A saved or linked (?code=) code opens the room straight away; otherwise ask for one.
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get('code')
    const saved = fromLink ?? savedJamCode()
    if (!saved) {
      setPhase('code')
      return
    }
    let cancelled = false
    checkJamCode(saved)
      .then((id) => {
        if (cancelled) return
        if (id) {
          const clean = saved.trim().toUpperCase()
          saveJamCode(clean)
          setCode(clean)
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

  // The song menu: the admin's video songs, read with the room's code.
  useEffect(() => {
    if (!code) return
    let cancelled = false
    listJamSongs(code)
      .then((list) => {
        if (cancelled) return
        songsRef.current = list
        setSongs(list)
        if (wantedSongRef.current) jam.selectSong(wantedSongRef.current)
      })
      .catch(() => {
        // Only the built-in carol then.
      })
    return () => {
      cancelled = true
    }
  }, [code, jam])

  // Leave the room and close the audio and the video when the page closes.
  useEffect(
    () => () => {
      roomRef.current?.leave()
      engineRef.current?.dispose()
      playerRef.current?.destroy()
      if (joinTimerRef.current !== null) window.clearTimeout(joinTimerRef.current)
    },
    [],
  )

  // Song position, section, the name glows, and the instruments following the video.
  useEffect(() => {
    if (phase !== 'room') return
    const id = window.setInterval(() => {
      jam.followVideo()
      setNow(Date.now())
      setElapsed(jam.position())
    }, 100)
    return () => window.clearInterval(id)
  }, [phase, jam])

  // The YouTube player: made the first time a video song is chosen, then reused for the others.
  useEffect(() => {
    if (phase !== 'room' || !videoSong) return
    if (playerRef.current) {
      if (playerReadyRef.current) playerRef.current.cueVideoById(videoSong.youtubeId)
      return
    }
    let cancelled = false
    loadYouTube()
      .then((YT) => {
        const box = videoBoxRef.current
        if (cancelled || !box || playerRef.current) return
        const holder = document.createElement('div')
        box.appendChild(holder)
        playerRef.current = new YT.Player(holder, {
          videoId: videoSong.youtubeId,
          width: '100%',
          height: '100%',
          playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: window.location.origin },
          events: {
            onReady: () => jam.onVideoReady(),
            onStateChange: (e) => jam.onVideoState(e.data),
            onError: () => setVideoError(true),
          },
        })
      })
      .catch(() => setVideoError(true))
    return () => {
      cancelled = true
    }
  }, [phase, videoSong, jam])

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
    engine.onEnd = () => {
      playingRef.current = false
      setPlaying(false)
    }
    engineRef.current = engine
    const chosen = jam.videoOf(songIdRef.current)
    if (chosen) engine.setPlan(videoPlan(chosen, VIDEO_PLAN_SECONDS))

    const trimmed = name.trim().slice(0, 24) || savedName()
    saveName(trimmed)
    setName(trimmed)

    roomRef.current = new JamRoom(roomId, { id: me, name: trimmed, part: null }, {
      onMembers: (list) => {
        setConnected(true)
        setMembers(list)
        const ids = new Set(list.map((m) => m.id))
        for (const id of memberIdsRef.current) if (!ids.has(id)) engine.forget(id)
        memberIdsRef.current = ids
      },
      onStart: (song) => {
        // Already playing: tell the starter where we are, the longest-running song wins.
        if (playingRef.current) {
          roomRef.current?.state(jam.position(), songIdRef.current)
          return
        }
        jam.selectSong(song)
        if (songIdRef.current !== song) return // a video this page doesn't know (yet)
        jam.startLocal(jam.isBuiltin() ? 0.08 : 0)
      },
      onState: (theirs, song) => {
        const target = theirs + 0.1
        const sameSong = song === songIdRef.current
        if (song === BUILTIN_SONG_ID && target >= MUSIC_SECONDS - 1) return
        if (sameSong && target >= jam.length() - 1) return
        if (song !== BUILTIN_SONG_ID && !jam.videoOf(song)) return
        if (playingRef.current) {
          if (target - jam.position() <= 1) return
          if (sameSong) {
            // Theirs has run longer: jump to it.
            if (jam.isBuiltin()) jam.startLocal(target)
            else playerRef.current?.seekTo(target, true)
            return
          }
          jam.stopLocal()
        }
        jam.selectSong(song)
        jam.startLocal(target)
      },
      onSong: (song) => {
        if (!playingRef.current) jam.selectSong(song)
      },
      onHello: () => {
        if (playingRef.current) roomRef.current?.state(jam.position(), songIdRef.current)
        else roomRef.current?.song(songIdRef.current)
      },
      onTap: (from, tapped) => {
        engine.tap(tapped, from)
        lastTapRef.current.set(from, Date.now())
      },
    })
    setPhase('room')
  }, [roomId, name, me, jam])

  const start = useCallback(() => {
    if (!engineRef.current) return
    void engineRef.current.unlock()
    jam.startLocal(0)
    roomRef.current?.start(songIdRef.current)
  }, [jam])

  const chooseSong = (id: string) => {
    jam.selectSong(id)
    roomRef.current?.song(id)
  }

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
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return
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
    playerRef.current?.destroy()
    playerRef.current = null
    playerReadyRef.current = false
    playingRef.current = false
    songIdRef.current = BUILTIN_SONG_ID
    songsRef.current = []
    saveJamCode(null)
    setSongs([])
    setSongId(BUILTIN_SONG_ID)
    setPlaying(false)
    setMembers([])
    setConnected(false)
    setRoomId(null)
    setCode(null)
    setPhase('code')
  }

  const total = videoSong ? videoLength : MUSIC_SECONDS
  const progress = total ? Math.min(1, elapsed / total) : 0
  const currentBar = Math.floor(elapsed / (SECONDS_PER_BEAT * BEATS_PER_BAR))
  const currentSection = playing && !videoSong ? sectionAt(Math.min(currentBar, TOTAL_BARS - 1)) : null
  const status = !playing
    ? c.waiting
    : videoSong
      ? [videoSong.title, videoSong.artist].filter(Boolean).join(' · ')
      : currentSection
        ? `${c.verses[currentSection.verse]} · ${c.sections[currentSection.id]}`
        : c.playing

  return (
    <div className="relative">
      <Snowfall />
      <div className="relative z-10 mx-auto max-w-3xl border-2 border-[var(--club-gold)] bg-[var(--club-green)] p-1.5 text-[var(--club-cream)] shadow-xl">
        <div className="space-y-6 border border-[rgba(201,162,39,0.55)] px-5 py-7 sm:px-8">
          <header className="text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--club-gold)]">✦ {videoSong ? videoSong.artist || c.videoTag : c.composer} ✦</p>
            <h1 className="mt-2 font-brand text-4xl font-semibold text-[var(--club-gold-light)] sm:text-5xl">{videoSong ? videoSong.title : c.title}</h1>
          </header>

          {phase === 'checking' && <p className="text-center text-sm text-[var(--club-gold-light)]">{c.codeChecking}</p>}

          {phase === 'code' && (
            <div className="mx-auto max-w-sm">
              <JamCodeForm
                onOpen={(typed, id) => {
                  saveJamCode(typed)
                  setCode(typed)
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
              {/* The song menu */}
              <section className="space-y-1">
                <label className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold uppercase tracking-wider text-[var(--club-gold)]">{c.songMenu}</span>
                  <select
                    value={songId}
                    onChange={(e) => chooseSong(e.target.value)}
                    disabled={playing}
                    className="min-w-0 flex-1 border border-[var(--club-gold)] bg-[var(--club-paper)] px-3 py-2 text-[var(--club-green)] focus:outline-none focus:ring-2 focus:ring-[var(--club-gold-light)] disabled:opacity-70"
                  >
                    <option value={BUILTIN_SONG_ID}>
                      {c.title} · {c.builtinVersion}
                    </option>
                    {songs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {[s.title, s.artist].filter(Boolean).join(' · ')} ({c.videoTag})
                      </option>
                    ))}
                  </select>
                </label>
                {playing && <p className="text-xs text-[var(--club-gold-light)]">{c.songLocked}</p>}
              </section>

              {/* The video: the main part of a video song. Kept in the page so the player survives song changes. */}
              <section className={videoSong ? 'mx-auto w-full max-w-md space-y-2' : 'hidden'}>
                <div ref={videoBoxRef} className="aspect-video w-full overflow-hidden border border-[var(--club-gold)] bg-black [&>iframe]:h-full [&>iframe]:w-full" />
                {needsJoin && (
                  <button
                    type="button"
                    onClick={jam.joinVideo}
                    className="w-full bg-[var(--club-gold)] px-4 py-2 text-sm font-semibold text-[var(--club-green)] hover:bg-[var(--club-gold-light)]"
                  >
                    {c.joinVideo}
                  </button>
                )}
                {videoError && <p className="text-center text-sm text-red-200">{c.videoError}</p>}
              </section>

              {/* Where the song is: the watch, the status and the verse bar */}
              <section aria-label={c.playing} className="flex items-center gap-4">
                <SongWatch progress={progress} elapsed={elapsed} total={videoSong ? videoLength : SONG_SECONDS} caption={c.songLength} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-[var(--club-gold-light)]">{status}</p>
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
                    {/* A thin mark at each part, a full-height one where a verse begins (built-in carol only). */}
                    {!videoSong &&
                      SECTIONS.slice(1).map((s, i) => {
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
                  {!videoSong && (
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
                  )}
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
 * song, and the time played so far beneath it. `total` is null while a video hasn't said its length.
 */
function SongWatch({ progress, elapsed, total, caption }: { progress: number; elapsed: number; total: number | null; caption: string }) {
  const r = 40
  const circumference = 2 * Math.PI * r
  const angle = progress * 360
  const length = total ? clock(total) : '–:––'
  return (
    <figure className="flex shrink-0 flex-col items-center gap-1">
      <svg viewBox="0 0 100 112" className="h-28 w-24" role="img" aria-label={`${caption}: ${length}`}>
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
            {length}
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

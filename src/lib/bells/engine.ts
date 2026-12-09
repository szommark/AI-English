import { BEATS_PER_BAR, PART_IDS, SCORE, SECONDS_PER_BEAT, SONG_SECONDS, midiToFreq, type PartId, type ScoreEvent, type Voice } from './score'

/** What the engine plays: a score on a beat grid. */
export interface SongPlan {
  /** Sorted by beat. */
  score: ScoreEvent[]
  secondsPerBeat: number
  /** Seconds into the song where beat 0 falls (a video's first bar). */
  offset: number
  /** How long one tap keeps a part in: about a bar. */
  holdSeconds: number
  /** The song's length; Infinity when something else (a video) ends it. */
  length: number
}

/** The built-in carol: the main part and every added part are synthesised. */
export const BUILTIN_PLAN: SongPlan = {
  score: SCORE,
  secondsPerBeat: SECONDS_PER_BEAT,
  offset: 0,
  holdSeconds: SECONDS_PER_BEAT * BEATS_PER_BAR + 0.15,
  length: SONG_SECONDS,
}

/**
 * Plays a jam score with Web Audio — every sound is synthesised, no files. The built-in carol has
 * a main part that always plays; a video song has none (the video is the main part) and the page
 * keeps the engine's clock on the video's (align()).
 *
 * The main part always plays. An added part sounds only while it is being tapped: each tap keeps
 * that part alive for the plan's holdSeconds, so tapping steadily holds it in, and it drops out about a bar
 * after the tapping stops. Taps come from this player ("me") and, when "hear everyone" is on,
 * from the other people in the room; whoever taps, a part sounds once, in time with the beat.
 * A held sound (choir, organ, horns) that is already under way when its part comes in starts at
 * once for the rest of its length, instead of waiting for the next bar.
 */

const LOOKAHEAD_SECONDS = 0.15
const TICK_MS = 25
const ME = 'me'

type Wave = [type: OscillatorType, multiple: number, level: number, detuneCents?: number]

/** A sustained voice: oscillators through one filter, with an attack/hold/release envelope. */
interface HeldPreset {
  waves: Wave[]
  filter: BiquadFilterType
  cutoff: number
  q?: number
  attack: number
  release: number
  gain: number
  /** [rate Hz, depth cents] */
  vibrato?: [number, number]
}

const HELD: Partial<Record<Voice, HeldPreset>> = {
  lead: { waves: [['triangle', 1, 1], ['sine', 2, 0.25]], filter: 'lowpass', cutoff: 2600, attack: 0.05, release: 0.25, gain: 0.11, vibrato: [5.2, 7] },
  flute: { waves: [['sine', 1, 1], ['triangle', 1, 0.4], ['sine', 2, 0.12]], filter: 'lowpass', cutoff: 3200, attack: 0.06, release: 0.2, gain: 0.1, vibrato: [5, 10] },
  oboe: { waves: [['sawtooth', 1, 1], ['square', 1, 0.3]], filter: 'bandpass', cutoff: 1500, q: 0.9, attack: 0.04, release: 0.15, gain: 0.12, vibrato: [5.5, 8] },
  clarinet: { waves: [['square', 1, 1], ['sine', 1, 0.5]], filter: 'lowpass', cutoff: 1800, attack: 0.04, release: 0.15, gain: 0.07 },
  horn: { waves: [['sawtooth', 1, 1], ['triangle', 1, 0.5]], filter: 'lowpass', cutoff: 900, attack: 0.12, release: 0.35, gain: 0.09, vibrato: [4.5, 4] },
  trumpet: { waves: [['sawtooth', 1, 1, -5], ['sawtooth', 1, 0.8, 5]], filter: 'lowpass', cutoff: 2600, attack: 0.03, release: 0.12, gain: 0.06, vibrato: [5.5, 6] },
  tuba: { waves: [['sawtooth', 1, 1], ['sine', 0.5, 0.6]], filter: 'lowpass', cutoff: 480, attack: 0.06, release: 0.2, gain: 0.16 },
  violin: { waves: [['sawtooth', 1, 1, -8], ['sawtooth', 1, 1, 8]], filter: 'lowpass', cutoff: 3200, attack: 0.12, release: 0.3, gain: 0.035, vibrato: [5.8, 12] },
  cello: { waves: [['sawtooth', 1, 1, -6], ['sawtooth', 1, 1, 6]], filter: 'lowpass', cutoff: 1500, attack: 0.1, release: 0.3, gain: 0.06, vibrato: [5, 10] },
  strings: { waves: [['sawtooth', 1, 1, -7], ['sawtooth', 1, 1, 7]], filter: 'lowpass', cutoff: 1500, attack: 0.09, release: 0.3, gain: 0.03 },
  organ: { waves: [['sine', 0.5, 0.5], ['sine', 1, 1], ['sine', 2, 0.6], ['sine', 3, 0.3], ['sine', 4, 0.2]], filter: 'lowpass', cutoff: 5000, attack: 0.03, release: 0.12, gain: 0.04 },
}

/** Wordless choirs: buzzy voices shaped by three vowel formants ([Hz, level]). */
interface ChoirPreset {
  formants: [number, number][]
  attack: number
  release: number
  gain: number
}

const CHOIRS: Partial<Record<Voice, ChoirPreset>> = {
  choirMale: { formants: [[600, 1], [1040, 0.55], [2250, 0.25]], attack: 0.25, release: 0.5, gain: 0.5 }, // "aah"
  choirFemale: { formants: [[800, 1], [1150, 0.5], [2900, 0.3]], attack: 0.25, release: 0.5, gain: 0.42 }, // "aah"
  choirChildren: { formants: [[500, 1], [1000, 0.45], [2800, 0.2]], attack: 0.05, release: 0.25, gain: 0.45 }, // "loo"
}

export class BellsEngine {
  private ctx: AudioContext
  private out: GainNode
  private noise: AudioBuffer
  /** ctx time at which beat 0 of the song falls. */
  private songStart = 0
  private nextIndex = 0
  /** Every event up to this ctx time has been handled by tick(). */
  private scheduledUntil = 0
  private timer: number | null = null
  private endTimer: number | null = null
  private playing = false
  private hearOthers = true
  /** source id → part → ctx time of that source's last tap. */
  private taps = new Map<string, Map<PartId, number>>()
  private plan: SongPlan = BUILTIN_PLAN
  private byPart = new Map<PartId, ScoreEvent[]>()
  onEnd: (() => void) | null = null

  constructor() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    this.ctx = new Ctx()

    const compressor = this.ctx.createDynamicsCompressor()
    compressor.threshold.value = -16
    compressor.ratio.value = 5
    const master = this.ctx.createGain()
    master.gain.value = 0.9
    compressor.connect(master).connect(this.ctx.destination)

    // A small hall: dry signal plus a generated reverb tail.
    this.out = this.ctx.createGain()
    const reverb = this.ctx.createConvolver()
    reverb.buffer = this.impulse(2.4)
    const wet = this.ctx.createGain()
    wet.gain.value = 0.3
    this.out.connect(compressor)
    this.out.connect(reverb).connect(wet).connect(compressor)

    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.setPlan(BUILTIN_PLAN)
  }

  /** Switches the song (stops it first). */
  setPlan(plan: SongPlan) {
    this.stop()
    this.plan = plan
    this.byPart = new Map(PART_IDS.map((p) => [p, plan.score.filter((e) => e.part === p)]))
  }

  /** Call from a click or tap: browsers keep audio locked until the page is touched. */
  unlock(): Promise<void> {
    return this.ctx.state === 'suspended' ? this.ctx.resume() : Promise.resolve()
  }

  get isPlaying(): boolean {
    return this.playing
  }

  /** Seconds into the song (0 when stopped). */
  elapsed(): number {
    return this.playing ? Math.max(0, this.ctx.currentTime - this.songStart) : 0
  }

  /** Starts the song at `fromSeconds` in (0 = the beginning; later when joining a running song). */
  start(fromSeconds = 0) {
    this.stop()
    void this.unlock()
    const from = Math.max(0, fromSeconds)
    if (from >= this.plan.length) return
    this.songStart = this.ctx.currentTime + 0.12 - from
    this.scheduledUntil = this.ctx.currentTime
    this.nextIndex = this.indexAfter(this.ctx.currentTime + 0.11)
    this.playing = true
    this.timer = window.setInterval(() => this.tick(), TICK_MS)
    this.tick()
    if (Number.isFinite(this.plan.length)) {
      this.endTimer = window.setTimeout(() => {
        this.stop()
        this.onEnd?.()
      }, (this.plan.length - from) * 1000 + 150)
    }
  }

  /**
   * Moves the clock so that the song is `seconds` in right now, without starting over: notes
   * already sent stay, the next ones follow the new position. Used to follow a video.
   */
  align(seconds: number) {
    if (!this.playing) {
      this.start(seconds)
      // start() leaves a moment to schedule; a video is already sounding, so no lead-in.
      this.songStart = this.ctx.currentTime - seconds
      this.nextIndex = this.indexAfter(this.ctx.currentTime)
      return
    }
    const shift = this.ctx.currentTime - seconds - this.songStart
    this.songStart += shift
    const next = this.indexAfter(this.scheduledUntil)
    // A small step back would replay notes just sent: carry on from where we were instead.
    this.nextIndex = Math.abs(shift) < 1 ? Math.max(next, this.nextIndex) : next
  }

  /** The first score event that falls after ctx time `t`. */
  private indexAfter(t: number): number {
    const score = this.plan.score
    let lo = 0
    let hi = score.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (this.timeOf(score[mid]) <= t - 0.01) lo = mid + 1
      else hi = mid
    }
    return lo
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer)
    if (this.endTimer !== null) window.clearTimeout(this.endTimer)
    this.timer = null
    this.endTimer = null
    this.playing = false
  }

  dispose() {
    this.stop()
    void this.ctx.close()
  }

  setHearOthers(on: boolean) {
    this.hearOthers = on
  }

  /** A tap on `part`, by this player (source 'me') or by someone else in the room. */
  tap(part: PartId, source: string = ME) {
    const now = this.ctx.currentTime
    const audible = source === ME || this.hearOthers
    const wasActive = audible && this.isActive(part, now)
    // Events already passed by tick() that were silent then (part not active at their time).
    const missed =
      audible && !wasActive && this.playing
        ? (this.byPart.get(part) ?? []).filter((e) => {
            const t = this.timeOf(e)
            return t <= this.scheduledUntil && t + e.dur * this.plan.secondsPerBeat > now + 0.08 && !this.isActive(part, t)
          })
        : []

    let parts = this.taps.get(source)
    if (!parts) this.taps.set(source, (parts = new Map()))
    parts.set(part, now)

    for (const e of missed) {
      const t = this.timeOf(e)
      if (t >= now) this.play(e, t)
      else if (e.dur >= 1) {
        // A held note already under way: come in now for the rest of it.
        const start = now + 0.02
        this.play(e, start, (t + e.dur * this.plan.secondsPerBeat - start) / this.plan.secondsPerBeat)
      }
    }
  }

  /** Forget a player who left the room. */
  forget(source: string) {
    this.taps.delete(source)
  }

  private timeOf(e: ScoreEvent): number {
    return this.songStart + this.plan.offset + e.beat * this.plan.secondsPerBeat
  }

  /** Whether `part` would sound at ctx time `t`. */
  private isActive(part: PartId, t: number): boolean {
    for (const [source, parts] of this.taps) {
      if (source !== ME && !this.hearOthers) continue
      const at = parts.get(part)
      if (at !== undefined && t >= at - LOOKAHEAD_SECONDS && t <= at + this.plan.holdSeconds) return true
    }
    return false
  }

  private tick() {
    const now = this.ctx.currentTime
    const horizon = now + LOOKAHEAD_SECONDS
    const score = this.plan.score
    while (this.nextIndex < score.length) {
      const event = score[this.nextIndex]
      const t = this.timeOf(event)
      if (t > horizon) break
      this.nextIndex++
      if (t < now - 0.03) continue // fell behind (tab in the background): skip, don't pile up
      if (event.part === 'main' || this.isActive(event.part, t)) this.play(event, Math.max(t, now))
    }
    this.scheduledUntil = horizon
  }

  private play(e: ScoreEvent, t: number, durBeats = e.dur) {
    const dur = Math.max(0.05, durBeats * this.plan.secondsPerBeat)
    const f = midiToFreq(e.midi)
    const v = e.vel
    const held = HELD[e.voice]
    if (held) return this.held(held, t, f, dur, v)
    const choir = CHOIRS[e.voice]
    if (choir) return this.choir(choir, t, f, dur, v)
    switch (e.voice) {
      case 'bell':
        return this.partials(t, f, v, 0.16, Math.max(1.1, dur + 0.6), [[1, 1, 1], [2, 0.3, 0.5], [3.01, 0.12, 0.2]])
      case 'chimes':
        return this.partials(t, f, v, 0.075, Math.min(5, Math.max(2.5, dur)), [
          [0.5, 0.5, 1], [1, 1, 1], [1.19, 0.55, 0.8], [1.5, 0.4, 0.7], [2, 0.35, 0.6], [2.52, 0.2, 0.45], [3.01, 0.15, 0.35],
        ])
      case 'handbells':
        return this.partials(t, f, v, 0.08, 1.8, [[1, 1, 1], [2.99, 0.3, 0.5], [5.4, 0.1, 0.25]])
      case 'celesta':
        return this.partials(t, f, v, 0.07, 1.0, [[1, 1, 1], [4, 0.15, 0.3]])
      case 'glock':
        return this.partials(t, f, v, 0.06, 0.8, [[1, 1, 1], [2.76, 0.3, 0.3]])
      case 'triangle':
        return this.partials(t, 1, v, 0.022, Math.max(0.6, dur * 0.8), [[4100, 1, 1], [5650, 0.7, 0.8], [7200, 0.5, 0.6]])
      case 'bass':
        return this.pluck(t, f, v, 0.32, Math.min(1.6, dur + 0.4), 1400, 180, [['triangle', 1, 1], ['sawtooth', 1, 1, 4]])
      case 'harp':
        return this.pluck(t, f, v, 0.1, 1.5, 4000, 1200, [['triangle', 1, 1], ['sine', 2, 0.3]])
      case 'piano':
        return this.pluck(t, f, v, 0.1, Math.min(2.2, 0.9 + dur), 4500, 900, [['triangle', 1, 1], ['sine', 2, 0.5], ['sine', 3, 0.2]])
      case 'sleigh':
        return this.noiseHit(t, v, 0.22, 0.09 + 0.05 * v, 'bandpass', 8500, 1.4, 5000)
      case 'snare':
        this.noiseHit(t, v, 0.2, 0.15, 'highpass', 1200, 0.7)
        return this.partials(t, 190, v, 0.12, 0.07, [[1, 1, 1]])
      case 'timpani':
        return this.timpani(t, f, v)
    }
  }

  // ── Voices ────────────────────────────────────────────────────────────────

  /** A percussive envelope straight into the output. */
  private env(t: number, peak: number, attack: number, decay: number): GainNode {
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    g.connect(this.out)
    return g
  }

  /** An attack/hold/release envelope (not connected). */
  private holdEnv(t: number, dur: number, peak: number, attack: number, release: number): GainNode {
    const g = this.ctx.createGain()
    const a = Math.min(attack, dur * 0.6)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a)
    g.gain.setValueAtTime(Math.max(0.0002, peak), t + Math.max(a + 0.01, dur - 0.04))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release)
    return g
  }

  private osc(type: OscillatorType, freq: number, t: number, stop: number, dest: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    o.detune.value = detune
    o.connect(dest)
    o.start(t)
    o.stop(stop)
    return o
  }

  /** Vibrato on the given oscillators' pitch. */
  private vibrato(oscs: OscillatorNode[], t: number, stop: number, [rate, cents]: [number, number]) {
    const lfo = this.ctx.createOscillator()
    lfo.frequency.value = rate
    const depth = this.ctx.createGain()
    depth.gain.value = cents
    lfo.connect(depth)
    for (const o of oscs) depth.connect(o.detune)
    lfo.start(t)
    lfo.stop(stop)
  }

  /** Bells and metal: sine partials [ratio, level, length], each ringing down on its own. */
  private partials(t: number, f: number, vel: number, gain: number, ring: number, partials: [number, number, number][]) {
    for (const [ratio, level, length] of partials) {
      const decay = ring * length
      const g = this.env(t, gain * vel * level, 0.003, decay)
      this.osc('sine', f * ratio, t, t + decay + 0.1, g)
    }
  }

  private held(p: HeldPreset, t: number, f: number, dur: number, vel: number) {
    const g = this.holdEnv(t, dur, p.gain * vel, p.attack, p.release)
    const filter = this.ctx.createBiquadFilter()
    filter.type = p.filter
    filter.frequency.value = p.cutoff
    if (p.q) filter.Q.value = p.q
    g.connect(filter).connect(this.out)
    const stop = t + dur + p.release + 0.05
    const oscs = p.waves.map(([type, mul, level, detune]) => {
      const lg = this.ctx.createGain()
      lg.gain.value = level
      lg.connect(g)
      return this.osc(type, f * mul, t, stop, lg, detune ?? 0)
    })
    if (p.vibrato) this.vibrato(oscs, t, stop, p.vibrato)
  }

  private choir(p: ChoirPreset, t: number, f: number, dur: number, vel: number) {
    const g = this.holdEnv(t, dur, p.gain * vel, p.attack, p.release)
    g.connect(this.out)
    const source = this.ctx.createGain()
    for (const [freq, level] of p.formants) {
      const bp = this.ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = freq
      bp.Q.value = 6
      const lg = this.ctx.createGain()
      lg.gain.value = level
      source.connect(bp).connect(lg).connect(g)
    }
    const stop = t + dur + p.release + 0.05
    // Three slightly different singers per note make it sound like a section.
    const oscs = [-9, 0, 9].map((detune) => this.osc('sawtooth', f, t, stop, source, detune))
    this.vibrato(oscs, t, stop, [5.3, 9])
  }

  /** Plucked or struck strings: a filter that closes as the note decays. */
  private pluck(t: number, f: number, vel: number, gain: number, decay: number, open: number, closed: number, waves: Wave[]) {
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(open, t)
    lp.frequency.exponentialRampToValueAtTime(closed, t + Math.min(0.6, decay))
    const g = this.env(t, gain * vel, 0.005, decay)
    lp.connect(g)
    for (const [type, mul, level, detune] of waves) {
      const lg = this.ctx.createGain()
      lg.gain.value = level
      lg.connect(lp)
      this.osc(type, f * mul, t, t + decay + 0.1, lg, detune ?? 0)
    }
  }

  private noiseHit(t: number, vel: number, gain: number, decay: number, type: BiquadFilterType, freq: number, q: number, highpass?: number) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    const f1 = this.ctx.createBiquadFilter()
    f1.type = type
    f1.frequency.value = freq
    f1.Q.value = q
    let chain: AudioNode = src.connect(f1)
    if (highpass) {
      const hp = this.ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = highpass
      chain = chain.connect(hp)
    }
    chain.connect(this.env(t, gain * vel, 0.003, decay))
    src.start(t, Math.random() * 0.5)
    src.stop(t + decay + 0.1)
  }

  /** Kettle drum: a low tone that settles in pitch, plus a soft thump. */
  private timpani(t: number, f: number, vel: number) {
    const g = this.env(t, 0.32 * vel, 0.005, 1.3)
    const o = this.osc('sine', f * 1.04, t, t + 1.5, g)
    o.frequency.exponentialRampToValueAtTime(f, t + 0.1)
    this.osc('sine', f * 1.5, t, t + 0.8, this.env(t, 0.08 * vel, 0.005, 0.6))
    this.noiseHit(t, vel, 0.15, 0.08, 'lowpass', 300, 0.7)
  }

  private impulse(seconds: number): AudioBuffer {
    const rate = this.ctx.sampleRate
    const length = Math.floor(rate * seconds)
    const buffer = this.ctx.createBuffer(2, length, rate)
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6)
    }
    return buffer
  }
}

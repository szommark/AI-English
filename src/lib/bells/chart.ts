import { PART_IDS, type PartId, type ScoreEvent } from './score'

/**
 * Tap-in parts for a recorded song (a YouTube video in the jam's song menu). The recording is the
 * main part; every added part plays a simple accompaniment built from the song's meter, tempo and
 * chord chart, so it fits whatever the video is doing as long as those three are right.
 *
 * Time is counted in ticks: quarter notes in 2/4, 3/4 and 4/4; eighth notes in 6/8 and 12/8, where
 * the bpm is the felt beat (a dotted quarter = three ticks).
 */

export type Meter = '2/4' | '3/4' | '4/4' | '6/8' | '12/8'
export const METERS: Meter[] = ['2/4', '3/4', '4/4', '6/8', '12/8']

export interface MeterInfo {
  ticksPerBar: number
  /** Ticks per felt beat (1, or 3 in 6/8 and 12/8). */
  pulse: number
  secondsPerTick: number
}

export function meterInfo(meter: Meter, bpm: number): MeterInfo {
  const [top] = meter.split('/').map(Number)
  const compound = meter.endsWith('/8')
  return {
    ticksPerBar: top,
    pulse: compound ? 3 : 1,
    secondsPerTick: compound ? 60 / bpm / 3 : 60 / bpm,
  }
}

export interface ChartChord {
  /** Bass root, octave 2 (C2 = 36 … B2 = 47). */
  root: number
  /** Root, third, fifth above it (a power chord doubles the root an octave up). */
  intervals: [number, number, number]
  /** Slash bass, octave 2, when it differs from the root. */
  bass?: number
}

/** One bar: one chord, several that split the bar evenly, or null for a bar without chord. */
export type ChartBar = (ChartChord | null)[]

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

function pitchClass(name: string): number | null {
  const m = /^([A-Ga-g])([#b♯♭]?)$/.exec(name)
  if (!m) return null
  const base = LETTERS[m[1].toUpperCase()]
  const shift = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0
  return (base + shift + 12) % 12
}

/** "G#m", "Ebmaj7", "D5", "C/G", "Bdim", "Asus4" … → chord, or null when it can't be read. */
export function parseChord(symbol: string): ChartChord | null {
  const m = /^([A-Ga-g][#b♯♭]?)([^/]*)(?:\/([A-Ga-g][#b♯♭]?))?$/.exec(symbol.trim())
  if (!m) return null
  const pc = pitchClass(m[1])
  if (pc === null) return null
  const q = m[2]
  let intervals: [number, number, number]
  if (q === '5') intervals = [0, 7, 12]
  else if (/^(dim|°|o|ø|m7b5)/.test(q)) intervals = [0, 3, 6]
  else if (/^(aug|\+)/.test(q)) intervals = [0, 4, 8]
  else if (/^sus2/.test(q)) intervals = [0, 2, 7]
  else if (/^sus/.test(q)) intervals = [0, 5, 7]
  else if (/^(m(?!aj)|min|-)/.test(q)) intervals = [0, 3, 7]
  else if (q === '' || /^(maj|M|add|6|7|9|11|13)/.test(q)) intervals = [0, 4, 7]
  else return null
  const chord: ChartChord = { root: 36 + pc, intervals }
  if (m[3]) {
    const bass = pitchClass(m[3])
    if (bass === null) return null
    if (bass !== pc) chord.bass = 36 + bass
  }
  return chord
}

export interface ParsedChart {
  bars: ChartBar[]
  /** Symbols that could not be read (the chart still works without them). */
  unknown: string[]
}

/**
 * Reads a chord chart: one chord per bar separated by spaces or "|"; "[ … ]x4" repeats a group,
 * "%" repeats the bar before, "-" or "N.C." is a bar without chord, "C,G" splits one bar.
 */
export function parseChart(text: string): ParsedChart {
  const unknown: string[] = []
  const tokens = text.replace(/\|/g, ' ').replace(/\[/g, ' [ ').replace(/\](\s*[x×]\s*\d+)?/gi, (_, n) => ` ]${(n ?? '').replace(/\s/g, '')} `).split(/\s+/).filter(Boolean)

  const stack: ChartBar[][] = [[]]
  for (const token of tokens) {
    const top = stack[stack.length - 1]
    if (token === '[') {
      stack.push([])
    } else if (token.startsWith(']')) {
      if (stack.length === 1) continue
      const group = stack.pop()!
      const times = Math.min(64, Math.max(1, Number(token.replace(/^\][x×]?/i, '')) || 1))
      const parent = stack[stack.length - 1]
      for (let i = 0; i < times; i++) parent.push(...group)
    } else if (token === '%') {
      const prev = top[top.length - 1] ?? stack[stack.length - 2]?.slice(-1)[0]
      top.push(prev ?? [null])
    } else if (token === '-' || /^n\.?c\.?$/i.test(token)) {
      top.push([null])
    } else {
      top.push(
        token.split(',').filter(Boolean).map((sym) => {
          const chord = parseChord(sym)
          if (!chord) unknown.push(sym)
          return chord
        }),
      )
    }
  }
  while (stack.length > 1) {
    const group = stack.pop()!
    stack[stack.length - 1].push(...group)
  }
  return { bars: stack[0].slice(0, 4000), unknown }
}

type Add = (part: PartId, tick: number, midi: number, dur: number, vel: number) => void

interface Segment {
  /** First tick. */
  s: number
  /** Length in ticks. */
  len: number
  /** Felt beats in the segment (at least 1). */
  beats: number
  /** Ticks per felt beat. */
  pulse: number
  /** Short-note step: half a beat, or one eighth in 6/8. */
  step: number
  chord: ChartChord
}

/** Each part's accompaniment over one chord. */
const PATTERNS: Record<PartId, (add: Add, g: Segment) => void> = {
  // ── Bells ──
  chimes: (add, { s, len, beats, pulse, chord: { root, intervals } }) => {
    add('chimes', s, root + 12, len * 2, 0.85)
    if (beats > 1) add('chimes', s + (beats - 1) * pulse, root + 12 + intervals[2], len, 0.45)
  },
  handbells: (add, { s, beats, pulse, chord: { root, intervals } }) => {
    const top = [intervals[2] + 12, intervals[1] + 12, intervals[2] + 12, 12]
    for (let b = 0; b < beats; b++) add('handbells', s + b * pulse, root + 36 + top[b % 4], pulse, b === 0 ? 0.8 : 0.6)
  },
  celesta: (add, { s, beats, pulse, chord: { root, intervals } }) => {
    const notes = [intervals[2], intervals[1], 0, intervals[1]]
    for (let b = 0; b < beats; b++) add('celesta', s + b * pulse, root + 36 + notes[b % 4], pulse, b === 0 ? 0.8 : 0.6)
  },
  glock: (add, { s, len, step, chord: { root, intervals } }) => {
    const up = [0, intervals[1], intervals[2], 12, intervals[2], intervals[1]]
    for (let k = 0; k * step < len; k++) add('glock', s + k * step, root + 48 + up[k % up.length], step, k === 0 ? 0.8 : 0.55)
  },
  sleigh: (add, { s, len, step, pulse }) => {
    for (let k = 0; k * step < len; k++) add('sleigh', s + k * step, 0, step, (k * step) % pulse === 0 ? 1 : 0.55)
  },
  triangle: (add, { s, len, beats, pulse }) => {
    add('triangle', s, 0, Math.min(len, 2 * pulse), 0.9)
    if (beats > 1) add('triangle', s + len - pulse / 2, 0, pulse / 2, 0.45)
  },
  // ── Choirs (no words) ──
  choirMale: (add, { s, len, chord: { root, intervals } }) => {
    add('choirMale', s, root + 12, len, 0.8)
    add('choirMale', s, root + 12 + intervals[2], len, 0.7)
  },
  choirFemale: (add, { s, len, chord: { root, intervals } }) => {
    add('choirFemale', s, root + 24 + intervals[1], len, 0.75)
    add('choirFemale', s, root + 24 + intervals[2], len, 0.7)
  },
  choirChildren: (add, { s, len, beats, pulse, chord: { root, intervals } }) => {
    // A soft "loo" on the chord's top notes, one per beat.
    if (beats === 1) return add('choirChildren', s, root + 36, len, 0.75)
    const line = [12, intervals[2], intervals[1], intervals[2]]
    for (let b = 0; b < beats; b++) add('choirChildren', s + b * pulse, root + 24 + line[b % 4], pulse, b === 0 ? 0.8 : 0.65)
  },
  // ── Strings ──
  violin: (add, { s, len, chord: { root, intervals } }) => {
    add('violin', s, root + 36 + intervals[2], len, 0.7)
  },
  cello: (add, { s, len, beats, pulse, chord }) => {
    const low = (chord.bass ?? chord.root) + 12
    if (beats < 2) return add('cello', s, low, len, 0.8)
    const half = Math.floor(beats / 2) * pulse
    add('cello', s, low, half, 0.8)
    add('cello', s + half, chord.root + 12 + chord.intervals[2], len - half, 0.65)
  },
  strings: (add, { s, beats, pulse, chord: { root, intervals } }) => {
    for (let b = 0; b < beats; b++) for (const i of intervals) add('strings', s + b * pulse, root + 12 + i, pulse * 1.1, b === 0 ? 0.75 : 0.6)
  },
  bass: (add, { s, len, beats, pulse, chord }) => {
    const low = chord.bass ?? chord.root
    add('bass', s, low, beats > 1 ? pulse * 1.8 : len, 0.9)
    if (beats > 2) add('bass', s + Math.floor(beats / 2) * pulse, chord.root + 12, pulse * 0.9, 0.6)
  },
  harp: (add, { s, len, step, chord: { root, intervals } }) => {
    const up = [0, intervals[1], intervals[2], 12, 12 + intervals[1], 12 + intervals[2]]
    for (let k = 0; k * step < len; k++) add('harp', s + k * step, root + 24 + up[k % up.length], step * 3, k === 0 ? 0.85 : 0.65)
  },
  // ── Wind and brass ──
  flute: (add, { s, len, beats, pulse, chord: { root, intervals } }) => {
    if (beats < 2) return add('flute', s, root + 36 + intervals[2], len, 0.7)
    add('flute', s, root + 36 + intervals[2], pulse * 1.5, 0.7)
    add('flute', s + pulse * 1.5, root + 36 + intervals[1], len - pulse * 1.5, 0.6)
  },
  oboe: (add, { s, len, chord: { root, intervals } }) => {
    add('oboe', s, root + 24 + intervals[1], len, 0.65)
  },
  clarinet: (add, { s, beats, pulse, chord: { root, intervals } }) => {
    const notes = [0, intervals[1], intervals[2], intervals[1]]
    for (let b = 0; b < beats; b++) add('clarinet', s + b * pulse, root + 24 + notes[b % 4], pulse, b === 0 ? 0.75 : 0.6)
  },
  horn: (add, { s, len, chord: { root, intervals } }) => {
    add('horn', s, root + 12, len, 0.7)
    add('horn', s, root + 12 + intervals[2], len, 0.6)
  },
  trumpet: (add, { s, len, pulse, chord: { root, intervals } }) => {
    const short = pulse / 2
    add('trumpet', s, root + 24, short, 0.85)
    if (len > pulse) {
      add('trumpet', s + short, root + 24, short, 0.65)
      add('trumpet', s + pulse, root + 24 + intervals[2], len - pulse, 0.8)
    }
  },
  tuba: (add, { s, len, chord }) => {
    add('tuba', s, chord.bass ?? chord.root, len * 0.7, 0.9)
  },
  // ── Keys and drums ──
  piano: (add, { s, len, beats, pulse, chord: { root, intervals, bass } }) => {
    add('piano', s, (bass ?? root) + 12, Math.min(len, 2 * pulse), 0.8)
    add('piano', s, root + 24, Math.min(len, 2 * pulse), 0.6)
    for (let b = 1; b < beats; b++) for (const i of intervals) add('piano', s + b * pulse, root + 24 + i, pulse, 0.5)
  },
  organ: (add, { s, len, chord: { root, intervals } }) => {
    for (const i of intervals) add('organ', s, root + 24 + i, len, 0.7)
    add('organ', s, root + 12, len, 0.6)
  },
  timpani: (add, { s, beats, pulse, chord: { root, intervals } }) => {
    add('timpani', s, root, 2 * pulse, 0.9)
    if (beats > 1) add('timpani', s + (beats - 1) * pulse, root + intervals[2] - 12, pulse, 0.55)
  },
  snare: (add, { s, len, step, pulse }) => {
    for (let k = 0; k * step < len; k++) {
      const onBeat = (k * step) % pulse === 0
      // On the beats, plus a light flam before each bar ends.
      if (onBeat || k * step + step >= len) add('snare', s + k * step, 0, step, k === 0 ? 1 : onBeat ? 0.6 : 0.4)
    }
  },
}

/** Unpitched parts play even in bars without a chord. */
const RHYTHM_ONLY: PartId[] = ['sleigh', 'triangle', 'snare']

export interface ChartSong {
  meter: Meter
  bpm: number
  chords: string
}

/** All the added parts' notes for `bars` bars of a song (the chart loops). Beats are ticks. */
export function buildChartScore(song: ChartSong, bars: number): ScoreEvent[] {
  const { ticksPerBar, pulse } = meterInfo(song.meter, song.bpm)
  const step = pulse === 3 ? 1 : 0.5
  const chart = parseChart(song.chords).bars
  const events: ScoreEvent[] = []
  const add: Add = (part, beat, midi, dur, vel) => events.push({ beat, part, voice: part, midi, dur, vel })
  const silent: ChartChord = { root: 43, intervals: [0, 7, 12] }

  for (let bar = 0; bar < bars; bar++) {
    const chords = chart.length ? chart[bar % chart.length] : [null]
    const len = ticksPerBar / chords.length
    chords.forEach((chord, i) => {
      const s = bar * ticksPerBar + i * len
      const segment: Segment = { s, len, beats: Math.max(1, Math.round(len / pulse)), pulse, step, chord: chord ?? silent }
      for (const part of PART_IDS) {
        if (!chord && !RHYTHM_ONLY.includes(part)) continue
        PATTERNS[part](add, segment)
      }
    })
  }
  return events.sort((a, b) => a.beat - b.beat)
}

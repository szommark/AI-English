/**
 * Carol of the Bells — Avalon's own arrangement of "Shchedryk" by Mykola Leontovych (1877–1921),
 * whose music is in the public domain. Built on the piece's four-note bell figure (B♭ A B♭ G in
 * G minor, 3/4) over its falling bass G–F–E♭–D. The tune lines and the 24 added parts are written
 * for this jam. There are no words: the choirs sing on "aah", "ooh" and "loo" (the 1936 English
 * lyrics are still protected).
 *
 * Time is counted in beats (quarter notes). The main part always plays; an added part sounds only
 * while someone keeps tapping it (see engine.ts).
 */

export const TEMPO_BPM = 152
export const BEATS_PER_BAR = 3
export const SECONDS_PER_BEAT = 60 / TEMPO_BPM

export type PartGroupId = 'bells' | 'choirs' | 'strings' | 'winds' | 'keys'

/** The instruments, in picker order, by group. */
export const PART_GROUPS = [
  { id: 'bells', parts: ['chimes', 'handbells', 'celesta', 'glock', 'sleigh', 'triangle'] },
  { id: 'choirs', parts: ['choirMale', 'choirFemale', 'choirChildren'] },
  { id: 'strings', parts: ['violin', 'cello', 'strings', 'bass', 'harp'] },
  { id: 'winds', parts: ['flute', 'oboe', 'clarinet', 'horn', 'trumpet', 'tuba'] },
  { id: 'keys', parts: ['piano', 'organ', 'timpani', 'snare'] },
] as const satisfies readonly { id: PartGroupId; parts: readonly string[] }[]

export type PartId = (typeof PART_GROUPS)[number]['parts'][number]

export const PART_IDS: PartId[] = PART_GROUPS.flatMap((g) => [...g.parts])

/** 'bell' and 'lead' are the main part's voices; every added part has its own voice. */
export type Voice = PartId | 'bell' | 'lead'

export interface ScoreEvent {
  beat: number
  /** 'main' always sounds; a PartId only while that part is tapped. */
  part: PartId | 'main'
  voice: Voice
  /** MIDI note number (unused by unpitched percussion). */
  midi: number
  /** Length in beats. */
  dur: number
  /** 0–1 loudness. */
  vel: number
}

/**
 * The song follows the form of the carol as it is usually sung: each lyric line is two bars of the
 * bell figure, a verse is 16 lines (32 bars), the verse comes twice, and a short ending closes it.
 * Only the form is used — no words are shown or sung.
 */
export type SectionId = 'call' | 'dingdong' | 'echo' | 'rising' | 'peak' | 'merry' | 'farewell' | 'coda'
export type VerseId = 'verse1' | 'verse2' | 'ending'

export interface Section {
  id: SectionId
  verse: VerseId
  startBar: number
}

/** Bars of each part of a verse (two bars per lyric line). */
const VERSE_FORM: [SectionId, number][] = [
  ['call', 4], // 2 lines: the bells call
  ['dingdong', 8], // 4 lines, each ending "ding, dong"
  ['echo', 4], // 2 lines
  ['rising', 4], // 2 lines, the sound grows
  ['peak', 4], // 2 lines, the loudest part
  ['merry', 4], // 2 lines of "Merry Christmas": a long falling line
  ['farewell', 4], // 2 lines, the bells move away
]
const VERSE_BARS = VERSE_FORM.reduce((n, [, bars]) => n + bars, 0)

export const SECTIONS: Section[] = (() => {
  const list: Section[] = []
  let bar = 0
  for (const verse of ['verse1', 'verse2'] as const) {
    for (const [id, bars] of VERSE_FORM) {
      list.push({ id, verse, startBar: bar })
      bar += bars
    }
  }
  list.push({ id: 'coda', verse: 'ending', startBar: bar })
  return list
})()

/** Two verses, a four-bar ending and the final chord's bar. */
export const TOTAL_BARS = 2 * VERSE_BARS + 4 + 1
export const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR
/** Seconds the final chord rings after the last bar. */
export const TAIL_SECONDS = 3
export const SONG_SECONDS = TOTAL_BEATS * SECONDS_PER_BEAT + TAIL_SECONDS

// MIDI numbers used below.
const G4 = 67, A4 = 69, Bb4 = 70, C5 = 72, D5 = 74, Eb5 = 75, F5 = 77, G5 = 79, A5 = 81, Bb5 = 82

interface Chord {
  /** Bass root, octave 2. */
  root: number
  /** Root, third, fifth above it. */
  intervals: [number, number, number]
}

/** Chord of each bar in the four-bar cycle. */
const CYCLE: Chord[] = [
  { root: 43, intervals: [0, 3, 7] }, // G minor
  { root: 41, intervals: [0, 4, 7] }, // F
  { root: 39, intervals: [0, 4, 7] }, // E flat
  { root: 38, intervals: [0, 7, 12] }, // D (open, so the bell's B flat keeps its eerie colour)
]
const FINAL_CHORD = CYCLE[0]

/** The tune of the verse and the climax: 16 bars of [midi, beats]. */
const TUNE: [number, number][][] = [
  [[D5, 1], [D5, 1], [D5, 1]],
  [[C5, 1], [C5, 1], [C5, 1]],
  [[Bb4, 1], [Bb4, 1], [Bb4, 1]],
  [[A4, 3]],
  [[D5, 1], [Eb5, 1], [F5, 1]],
  [[F5, 2], [Eb5, 1]],
  [[D5, 1], [C5, 1], [Bb4, 1]],
  [[A4, 3]],
  [[G5, 1], [F5, 1], [Eb5, 1]],
  [[F5, 2], [C5, 1]],
  [[G5, 1], [F5, 1], [Eb5, 1]],
  [[D5, 3]],
  [[Bb4, 1], [C5, 1], [D5, 1]],
  [[C5, 1], [Bb4, 1], [A4, 1]],
  [[Bb4, 1], [A4, 1], [G4, 1]],
  [[A4, 3]],
]

/** The "Merry Christmas" lines: a long falling line, one note a bar. */
const FALLING_LINE = [G5, F5, Eb5, D5]

/** The rising lines: the tune climbs over the falling bass. */
const RISING: [number, number][][] = [
  [[G4, 1], [A4, 1], [Bb4, 1]],
  [[C5, 1], [D5, 1], [Eb5, 1]],
  [[Eb5, 1], [F5, 1], [G5, 1]],
  [[A5, 3]],
]

/** The bell figure: [beat in bar, midi, beats]. */
const MOTIF: [number, number, number][] = [
  [0, Bb5, 1],
  [1, A5, 0.5],
  [1.5, Bb5, 0.5],
  [2, G5, 1],
]

export function sectionAt(bar: number): Section {
  let found = SECTIONS[0]
  for (const s of SECTIONS) if (bar >= s.startBar) found = s
  return found
}

/** The tune notes of a bar ([midi, beats]), or null where the main part has no tune. */
function tuneAt(bar: number): [number, number][] | null {
  if (bar >= TOTAL_BARS - 1) return null
  const section = sectionAt(bar)
  const k = bar - section.startBar
  switch (section.id) {
    case 'dingdong':
      return TUNE[k]
    case 'echo':
    case 'peak':
      return TUNE[8 + k]
    case 'rising':
      return RISING[k]
    case 'merry':
      return [[FALLING_LINE[k], 3]]
    case 'farewell':
    case 'coda':
      return TUNE[12 + k]
    default:
      return null
  }
}

function ostinatoVelocity(bar: number): number {
  const section = sectionAt(bar)
  const k = bar - section.startBar
  const lift = section.verse === 'verse2' ? 0.06 : 0
  switch (section.id) {
    case 'call':
      return section.verse === 'verse1' ? 0.45 + (k / 4) * 0.2 : 0.7
    case 'rising':
      return 0.62 + lift + k * 0.05
    case 'peak':
    case 'merry':
      return 0.85
    case 'farewell':
      return 0.55 + lift
    case 'coda':
      return 0.5 - (k / 4) * 0.3
    default:
      return 0.62 + lift
  }
}

function tuneVelocity(section: Section): number {
  const lift = section.verse === 'verse2' ? 0.05 : 0
  const base: Record<SectionId, number> = { call: 0, dingdong: 0.62, echo: 0.68, rising: 0.72, peak: 0.85, merry: 0.8, farewell: 0.55, coda: 0.4 }
  return Math.min(0.9, base[section.id] + lift)
}

type Add = (part: PartId, beat: number, midi: number, dur: number, vel: number) => void

/** What each added part plays in an ordinary bar (b0 = the bar's first beat). */
const PATTERNS: Record<PartId, (add: Add, b0: number, chord: Chord, bar: number) => void> = {
  // ── Bells ──
  chimes: (add, b0, { root, intervals: [, , fifth] }) => {
    add('chimes', b0, root + 12, 6, 0.9)
    add('chimes', b0 + 2, root + 12 + fifth, 4, 0.5)
  },
  handbells: (add, b0) => {
    // The bell figure a third lower: G F G D.
    const notes = [G5, F5, G5, D5]
    MOTIF.forEach(([beat, , dur], i) => add('handbells', b0 + beat, notes[i], dur, i === 0 ? 0.8 : 0.6))
  },
  celesta: (add, b0, { root, intervals: [, third, fifth] }) => {
    ;[fifth, third, 0].forEach((i, k) => add('celesta', b0 + k, root + 36 + i, 1, k === 0 ? 0.8 : 0.6))
  },
  glock: (add, b0, { root, intervals: [, third, fifth] }) => {
    ;[0, third, fifth, 12, fifth, third].forEach((i, k) => add('glock', b0 + k * 0.5, root + 48 + i, 0.5, k === 0 ? 0.8 : 0.55))
  },
  sleigh: (add, b0) => {
    for (let k = 0; k < 6; k++) add('sleigh', b0 + k * 0.5, 0, 0.5, k % 2 === 0 ? 1 : 0.55)
  },
  triangle: (add, b0) => {
    add('triangle', b0, 0, 2, 0.9)
    add('triangle', b0 + 2.5, 0, 0.5, 0.45)
  },
  // ── Choirs (no words) ──
  choirMale: (add, b0, { root, intervals: [, , fifth] }) => {
    add('choirMale', b0, root + 12, 3, 0.8)
    add('choirMale', b0, root + 12 + fifth, 3, 0.7)
  },
  choirFemale: (add, b0, { root, intervals: [, third, fifth] }) => {
    add('choirFemale', b0, root + 24 + third, 3, 0.75)
    add('choirFemale', b0, root + 24 + fifth, 3, 0.7)
  },
  choirChildren: (add, b0) => {
    // The children sing the bell figure on "loo", an octave below the bells.
    MOTIF.forEach(([beat, midi, dur], i) => add('choirChildren', b0 + beat, midi - 12, dur, i === 0 ? 0.85 : 0.7))
  },
  // ── Strings ──
  violin: (add, b0, { root, intervals: [, , fifth] }) => {
    add('violin', b0, root + 36 + fifth, 3, 0.7)
  },
  cello: (add, b0, { root, intervals: [, , fifth] }) => {
    add('cello', b0, root + 12, 2, 0.8)
    add('cello', b0 + 2, root + 12 + fifth, 1, 0.65)
  },
  strings: (add, b0, { root, intervals }) => {
    for (let beat = 0; beat < BEATS_PER_BAR; beat++) {
      for (const i of intervals) add('strings', b0 + beat, root + 12 + i, 1.1, beat === 0 ? 0.75 : 0.6)
    }
  },
  bass: (add, b0, { root }) => {
    add('bass', b0, root, 1.8, 0.9)
    add('bass', b0 + 2, root + 12, 0.9, 0.6)
  },
  harp: (add, b0, { root, intervals: [, third, fifth] }) => {
    ;[0, third, fifth, 12, 12 + third, 12 + fifth].forEach((i, k) => add('harp', b0 + k * 0.5, root + 24 + i, 1.5, k === 0 ? 0.85 : 0.65))
  },
  // ── Wind and brass ──
  flute: (add, b0, { root, intervals: [, third, fifth] }) => {
    add('flute', b0, root + 36 + fifth, 1.5, 0.7)
    add('flute', b0 + 1.5, root + 36 + third, 0.5, 0.6)
    add('flute', b0 + 2, root + 36, 1, 0.65)
  },
  oboe: (add, b0, { root, intervals: [, third] }, bar) => {
    const tune = tuneAt(bar)
    if (!tune) {
      add('oboe', b0, root + 24 + third, 3, 0.65)
      return
    }
    let beat = b0
    for (const [midi, dur] of tune) {
      add('oboe', beat, midi, dur, 0.7)
      beat += dur
    }
  },
  clarinet: (add, b0, { root, intervals: [, third, fifth] }) => {
    ;[0, third, fifth].forEach((i, k) => add('clarinet', b0 + k, root + 24 + i, 1, k === 0 ? 0.75 : 0.6))
  },
  horn: (add, b0, { root, intervals: [, , fifth] }) => {
    add('horn', b0, root + 12, 3, 0.7)
    add('horn', b0, root + 12 + fifth, 3, 0.6)
  },
  trumpet: (add, b0, { root, intervals: [, , fifth] }) => {
    add('trumpet', b0, root + 24, 0.5, 0.85)
    add('trumpet', b0 + 0.5, root + 24, 0.5, 0.65)
    add('trumpet', b0 + 1, root + 24 + fifth, 2, 0.8)
  },
  tuba: (add, b0, { root }) => {
    add('tuba', b0, root, 2, 0.9)
  },
  // ── Keys and drums ──
  piano: (add, b0, { root, intervals }) => {
    add('piano', b0, root + 12, 2, 0.8)
    add('piano', b0, root + 24, 2, 0.6)
    for (const beat of [1, 2]) for (const i of intervals) add('piano', b0 + beat, root + 24 + i, 1, 0.5)
  },
  organ: (add, b0, { root, intervals }) => {
    for (const i of intervals) add('organ', b0, root + 24 + i, 3, 0.7)
    add('organ', b0, root + 12, 3, 0.6)
  },
  timpani: (add, b0, { root, intervals: [, , fifth] }) => {
    add('timpani', b0, root, 2, 0.9)
    add('timpani', b0 + 2, root + fifth - 12, 1, 0.55)
  },
  snare: (add, b0) => {
    // The bell figure's rhythm on the drum.
    MOTIF.forEach(([beat], i) => add('snare', b0 + beat, 0, 0.5, i === 0 ? 1 : 0.6))
  },
}

/** Every added part's last word: one long sound on the final chord. */
function finalNote(add: Add, part: PartId, b0: number, { root, intervals }: Chord) {
  const third = intervals[1]
  const pitch: Partial<Record<PartId, number[]>> = {
    chimes: [root + 12], handbells: [G4, D5], celesta: [root + 36], glock: [root + 48], triangle: [0], sleigh: [0],
    choirMale: [root + 12, root + 19], choirFemale: [root + 24 + third, root + 31], choirChildren: [G5 - 12],
    violin: [root + 43], cello: [root + 12], strings: intervals.map((i) => root + 12 + i), bass: [root], harp: intervals.map((i) => root + 24 + i),
    flute: [root + 36], oboe: [root + 24 + third], clarinet: [root + 24], horn: [root + 12, root + 19], trumpet: [root + 24], tuba: [root],
    piano: [root + 12, root + 24, root + 24 + third], organ: intervals.map((i) => root + 24 + i), timpani: [root], snare: [0],
  }
  for (const midi of pitch[part] ?? []) add(part, b0, midi, 6, 0.8)
}

function buildScore(): ScoreEvent[] {
  const events: ScoreEvent[] = []
  const lastBar = TOTAL_BARS - 1
  const add: Add = (part, beat, midi, dur, vel) => events.push({ beat, part, voice: part, midi, dur, vel })
  const main = (voice: Voice, beat: number, midi: number, dur: number, vel: number) =>
    events.push({ beat, part: 'main', voice, midi, dur, vel })

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b0 = bar * BEATS_PER_BAR
    const section = sectionAt(bar)
    const isLast = bar === lastBar
    const chord = isLast ? FINAL_CHORD : CYCLE[bar % 4]

    // ── Main part ──
    if (isLast) {
      for (const midi of [G5, D5, Bb4, G4]) main('bell', b0, midi, 6, 0.5)
    } else {
      const v = ostinatoVelocity(bar)
      MOTIF.forEach(([beat, midi, dur], i) => main('bell', b0 + beat, midi, dur, i === 0 ? v : v * 0.87))
      const tune = tuneAt(bar)
      if (tune) {
        const vel = tuneVelocity(section)
        const doubled = section.id === 'peak' || section.id === 'merry'
        let beat = b0
        for (const [midi, dur] of tune) {
          main('lead', beat, midi, dur, vel)
          if (doubled) main('lead', beat, midi - 12, dur, vel * 0.6)
          beat += dur
        }
      }
      // "Ding, dong" at the end of each ding-dong line: two deep bells.
      if (section.id === 'dingdong' && (bar - section.startBar) % 2 === 1) {
        main('chimes', b0 + 1, chord.root + 24 + chord.intervals[2], 1, 0.5)
        main('chimes', b0 + 2, chord.root + 24, 2, 0.55)
      }
    }

    // ── Added parts ──
    for (const part of PART_IDS) {
      if (isLast) finalNote(add, part, b0, chord)
      else PATTERNS[part](add, b0, chord, bar)
    }
  }

  return events.sort((a, b) => a.beat - b.beat)
}

export const SCORE: ScoreEvent[] = buildScore()

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

import { getScenario } from '../data/scenarios.js'
import { getRoleCards } from '../data/roleCards.js'
import { getPhoneme } from '../data/phonemes.js'
import { getPhonemePractice } from '../data/phonemePractice.js'
import type { VoiceGender } from './types.js'

/**
 * The on-site club's event plans (admin editor at /admin/club-events). Shared by the editor
 * and api/_lib/clubEvents.ts: types, the prefilled host tips, the timing rules, the length
 * limits (a role card must fit its third of an A4 page), sanitising and the publishing checks.
 *
 * The programme (single source of truth, also on the public /club page):
 *   1 Shadowing · 2 Introduction / opening round · 3 Topic work and situational
 *   English · 4 Conversation on the topic · 5 Panel discussion · 6 Song — exactly 60 minutes —
 *   then Networking, not numbered and outside the 60.
 */

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type CefrLevel = (typeof CEFR_LEVELS)[number]

export const PART_IDS = ['shadowing', 'opening', 'topic', 'conversation', 'panel', 'song'] as const
export type PartId = (typeof PART_IDS)[number]
export type TimedId = PartId | 'networking'

export const PART_TITLES: Record<TimedId, string> = {
  shadowing: 'Shadowing',
  opening: 'Introduction / opening round',
  topic: 'Topic work and situational English',
  conversation: 'Conversation on the topic',
  panel: 'Panel discussion',
  song: 'Song',
  networking: 'Networking',
}

export const PROGRAMME_MINUTES = 60
export const TOPIC_MAX_MINUTES = 12
export const MAX_PARTICIPANTS = 16
export const DEFAULT_START_TIME = '08:30'

/** Length limits. The role card ones are sized so a situation fits a third of an A4 page. */
export const CLUB_LIMITS = {
  theme: 120,
  word: 30,
  wordsMin: 6,
  wordsMax: 8,
  pairsMin: 3,
  pairsMax: 6,
  twisterChars: 120,
  /** Keeps a tongue twister inside one 12-second recording window (src/lib/pronunciationConfig.ts). */
  twisterWords: 16,
  tip: 200,
  tipsMax: 10,
  phrase: 90,
  phrasesMax: 10,
  vocabMin: 6,
  vocabMax: 8,
  term: 40,
  meaning: 120,
  task: 400,
  situationsMin: 3,
  situationsMax: 9,
  brief: 200,
  title: 60,
  name: 24,
  persona: 40,
  situation: 160,
  /** A situation from Conversational English has no name or goal on its card, so more room here. */
  existingSituation: 240,
  goal: 100,
  cardPhrase: 60,
  /** Useful phrases per role card (the cards carry no dialogue, so the phrases carry the talk). */
  cardPhrases: 4,
  /** Fewer than this stops publishing (events made when cards had 2 phrases stay publishable). */
  cardPhrasesMin: 2,
  linesMin: 4,
  linesMax: 8,
  lineChars: 110,
  question: 160,
  followUp: 160,
  questionsMin: 8,
  questionsMax: 10,
  panelQuestionsMin: 4,
  panelQuestionsMax: 6,
  framing: 300,
  moderatorNotes: 700,
  songWhy: 300,
  songQuestionsMax: 2,
  songTitle: 120,
} as const

// ---------------------------------------------------------------------------------------------
// Types

/** Where a shadowing word or pair came from: the Sound Bank, the AI, or typed by the admin. */
export type ItemSource = 'bank' | 'ai' | 'manual'

export interface ShadowWord {
  text: string
  source: ItemSource
  /** False for AI-written items until the admin has checked the pronunciation. */
  confirmed: boolean
}

export interface ShadowPair {
  a: string
  b: string
  source: ItemSource
  confirmed: boolean
}

export interface ShadowingSection {
  /** A Sound Bank id (src/data/phonemes.ts), '' until chosen. */
  phonemeId: string
  words: ShadowWord[]
  pairs: ShadowPair[]
  twister: string
  /** Host tips, one per entry. */
  tips: { words: string[]; pairs: string[]; twister: string[] }
}

export type GroupType = 'new' | 'long' | 'mixed'

export interface OpeningVersion {
  tips: string[]
  openers: string[]
  followUps: string[]
}

export interface OpeningSection {
  groupType: GroupType
  /** "Haven't talked before". */
  newcomers: OpeningVersion
  /** "Long-standing members" (no introductions). */
  regulars: OpeningVersion
}

export interface VocabItem {
  term: string
  meaning: string
}

export type CardRole = 'A' | 'B'

export interface RoleSide {
  name: string
  persona: string
  situation: string
  goal: string
  phrases: string[]
}

export interface DialogueLine {
  role: CardRole
  text: string
}

/** A conversation that already exists on the platform: its dialogue is the static script (read-only). */
export interface ExistingSituation {
  kind: 'existing'
  scenarioId: string
  title: string
  a: RoleSide
  b: RoleSide
}

/** A new conversation, stored in club_conversations and playable at /scenario/<id>/rehearsal. */
export interface NewSituation {
  kind: 'new'
  conversationId: string
  /** The admin's idea for the AI draft (not printed). */
  brief: string
  title: string
  a: RoleSide
  b: RoleSide
  lines: DialogueLine[]
  voiceGender: VoiceGender
  /** Published, so locked: printed cards link to it (set by the server). */
  locked: boolean
  /** Its picture in the course-images bucket ('' for none; set by the server from club_conversations). */
  photoPath: string
}

export type Situation = ExistingSituation | NewSituation

export interface TopicSection {
  vocab: VocabItem[]
  /** A short pair or small-group task leading into the situations. */
  task: string
  situations: Situation[]
}

export interface QuestionItem {
  question: string
  followUp: string
}

export interface ConversationSection {
  questions: QuestionItem[]
  phrases: string[]
}

export interface PanelSection {
  framing: string
  questions: QuestionItem[]
  moderatorNotes: string
  agree: string[]
  disagree: string[]
  build: string[]
}

export interface SongSection {
  /** A teacher_lyrics_activities id, or null. */
  activityId: string | null
  /** Copied when chosen, so the documents still name the song if the activity goes away. */
  title: string
  artist: string
  why: string
  questions: string[]
}

export interface ClubEventContent {
  /** 'HH:MM', the first part's start. */
  startTime: string
  minutes: Record<TimedId, number>
  /** Part 2 was set by hand (no longer follows the group size). */
  openingEdited: boolean
  /** Part 4 was set by hand (no longer 16 minus part 2). */
  conversationEdited: boolean
  shadowing: ShadowingSection
  opening: OpeningSection
  topic: TopicSection
  conversation: ConversationSection
  panel: PanelSection
  song: SongSection
}

export type ClubEventStatus = 'draft' | 'published'

export interface ClubEventMeta {
  id: string
  /** 'YYYY-MM-DD'. */
  eventDate: string
  theme: string
  level: CefrLevel
  expectedParticipants: number
  status: ClubEventStatus
  firstPublishedAt: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ClubEvent extends ClubEventMeta {
  content: ClubEventContent
}

/** Why a chosen song can't be used any more (null: fine or none chosen). */
export type SongProblem = 'missing' | 'private' | 'hidden' | null

export interface ClubEventSummary extends ClubEventMeta {
  programmeMinutes: number
}

// ---------------------------------------------------------------------------------------------
// Defaults

export const DEFAULT_TIPS = {
  words: [
    'Play or say each word.',
    'Repeat as a group, then in pairs.',
    'Tap the stressed syllable.',
    'Check mouth position with a phone camera.',
  ],
  pairs: [
    'The host says one word; the group shows one finger (first word) or two (second word).',
    'In pairs: one says a word, the other points to it.',
    'Finish with both words in short sentences.',
  ],
  twister: [
    'Say it slowly, in chunks.',
    'Build it up from the last chunk to the first.',
    'Three rounds, a little faster each time.',
    'Accuracy before speed.',
    'Only volunteers perform alone.',
  ],
  newcomers: [
    'Introduce yourself.',
    'Start with something you share.',
    'Ask open questions.',
    'Follow up on the answer.',
    'Say something about yourself.',
    'End politely.',
    'Leave age, money, health and politics for later.',
  ],
  regulars: [
    'Skip the introductions.',
    'Pick up from last time.',
    'Ask something more specific than “How are you?”',
    'Share your own news.',
    'React before changing the subject.',
  ],
}

/** Part 2 by group size: 5 min up to 8 people, 6 for 9–12 (7 can be chosen), 8 for 13 or more. */
export function suggestedOpeningMinutes(participants: number): number {
  if (participants <= 8) return 5
  if (participants <= 12) return 6
  return 8
}

/** Part 4 by default: 16 minus part 2. */
export function defaultConversationMinutes(openingMinutes: number): number {
  return Math.max(1, 16 - openingMinutes)
}

export function defaultMinutes(participants: number): Record<TimedId, number> {
  const opening = suggestedOpeningMinutes(participants)
  return {
    shadowing: 10,
    opening,
    topic: TOPIC_MAX_MINUTES,
    conversation: defaultConversationMinutes(opening),
    panel: 13,
    song: 9,
    networking: 20,
  }
}

const emptyRole = (): RoleSide => ({ name: '', persona: '', situation: '', goal: '', phrases: Array.from({ length: CLUB_LIMITS.cardPhrases }, () => '') })

export function newEventContent(participants: number): ClubEventContent {
  return {
    startTime: DEFAULT_START_TIME,
    minutes: defaultMinutes(participants),
    openingEdited: false,
    conversationEdited: false,
    shadowing: {
      phonemeId: '',
      words: [],
      pairs: [],
      twister: '',
      tips: { words: [...DEFAULT_TIPS.words], pairs: [...DEFAULT_TIPS.pairs], twister: [...DEFAULT_TIPS.twister] },
    },
    opening: {
      groupType: 'mixed',
      newcomers: { tips: [...DEFAULT_TIPS.newcomers], openers: [], followUps: [] },
      regulars: { tips: [...DEFAULT_TIPS.regulars], openers: [], followUps: [] },
    },
    topic: { vocab: [], task: '', situations: [] },
    conversation: { questions: [], phrases: [] },
    panel: { framing: '', questions: [], moderatorNotes: '', agree: [], disagree: [], build: [] },
    song: { activityId: null, title: '', artist: '', why: '', questions: [] },
  }
}

/** Re-applies the automatic times after the group size or part 2 changed (hand-set ones stay). */
export function applyAutoMinutes(content: ClubEventContent, participants: number): ClubEventContent {
  const minutes = { ...content.minutes }
  if (!content.openingEdited) minutes.opening = suggestedOpeningMinutes(participants)
  if (!content.conversationEdited) minutes.conversation = defaultConversationMinutes(minutes.opening)
  return { ...content, minutes }
}

// ---------------------------------------------------------------------------------------------
// Timing

export function programmeMinutes(minutes: Record<TimedId, number>): number {
  return PART_IDS.reduce((sum, id) => sum + (minutes[id] || 0), 0)
}

function parseClock(time: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time)
  if (!m) return 8 * 60 + 30
  return Math.min(23, Number(m[1])) * 60 + Math.min(59, Number(m[2]))
}

export function formatClock(totalMinutes: number): string {
  const m = ((totalMinutes % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

export interface TimelineRow {
  id: TimedId
  /** 1–6, or null for networking. */
  number: number | null
  title: string
  minutes: number
  start: string
  end: string
}

/** Parts 1–6 back to back from the start time, then networking. */
export function timeline(content: Pick<ClubEventContent, 'startTime' | 'minutes'>): TimelineRow[] {
  let t = parseClock(content.startTime)
  const ids: TimedId[] = [...PART_IDS, 'networking']
  return ids.map((id, i) => {
    const minutes = content.minutes[id] || 0
    const row: TimelineRow = {
      id,
      number: id === 'networking' ? null : i + 1,
      title: PART_TITLES[id],
      minutes,
      start: formatClock(t),
      end: formatClock(t + minutes),
    }
    t += minutes
    return row
  })
}

export function timingProblems(minutes: Record<TimedId, number>): string[] {
  const problems: string[] = []
  const total = programmeMinutes(minutes)
  if (total !== PROGRAMME_MINUTES) problems.push(`Parts 1–6 add up to ${total} minutes; they must total exactly ${PROGRAMME_MINUTES}.`)
  if (minutes.topic > TOPIC_MAX_MINUTES) problems.push(`Part 3 is ${minutes.topic} minutes; the maximum is ${TOPIC_MAX_MINUTES}.`)
  for (const id of PART_IDS) if (!(minutes[id] >= 1)) problems.push(`Part ${PART_IDS.indexOf(id) + 1} needs at least 1 minute.`)
  return problems
}

// ---------------------------------------------------------------------------------------------
// Sound Bank and existing scenarios

/** Words and minimal pairs for a sound from the Sound Bank data (offered before the AI's). */
export function soundBankItems(phonemeId: string): { words: string[]; pairs: [string, string][] } {
  const phoneme = getPhoneme(phonemeId)
  if (!phoneme) return { words: [], pairs: [] }
  const practice = getPhonemePractice(phonemeId)
  const words = [...phoneme.exampleWords.map((w) => w.word), ...(practice?.words ?? [])]
  const pairs: [string, string][] = [
    ...(practice?.minimalPairs ?? []).map(([a, b]) => [a, b] as [string, string]),
    ...(phoneme.minimalPairs ?? []).map((p) => [p.a, p.b] as [string, string]),
  ]
  const seen = new Set<string>()
  const uniqueWords = words.filter((w) => {
    const k = w.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  const seenPairs = new Set<string>()
  const uniquePairs = pairs.filter(([a, b]) => {
    const k = `${a.toLowerCase()}|${b.toLowerCase()}`
    if (seenPairs.has(k)) return false
    seenPairs.add(k)
    return true
  })
  return { words: uniqueWords, pairs: uniquePairs }
}

/** An existing scenario's script as A/B lines: the learner ("You") is A, the other speaker B. */
export function existingDialogue(scenarioId: string): DialogueLine[] {
  const scenario = getScenario(scenarioId)
  if (!scenario) return []
  return scenario.rehearsalScript.map((l) => ({ role: l.speaker === 'You' ? 'A' : 'B', text: l.line }))
}

/** Why an existing conversation can't be used ('' when it can): only when it no longer exists. */
export function existingScriptProblem(scenarioId: string): string {
  // The cards carry useful phrases, not the dialogue, so any script length is fine now.
  return getScenario(scenarioId) ? '' : 'This conversation no longer exists on the platform.'
}

/** A new situation entry for an existing scenario: its printed role cards when it has them. */
export function existingSituation(scenarioId: string): ExistingSituation | null {
  const scenario = getScenario(scenarioId)
  if (!scenario) return null
  const cards = getRoleCards(scenarioId)
  if (cards) {
    return {
      kind: 'existing',
      scenarioId,
      title: clip(cards.title, CLUB_LIMITS.title),
      a: sanitizeExistingRole(cards.a),
      b: sanitizeExistingRole(cards.b),
    }
  }
  // Filled from the scenario itself; what it doesn't have (Role A's persona, Role B's situation)
  // the editor drafts with AI straight away (existingRoleGaps).
  const fitting = (texts: string[]) => texts.map((t) => t.trim()).filter((t) => t && t.length <= CLUB_LIMITS.cardPhrase)
  const bLines = scenario.rehearsalScript.filter((l) => l.speaker !== 'You').map((l) => l.line)
  // A short partner line, or the first sentence of a longer one; no fragments ("Let me check...").
  const sentence = (t: string) => !/(\.\.\.|…)$/.test(t) && t.split(' ').length >= 3
  const bPhrases = [...new Set(fitting(bLines.flatMap((l) => [l, firstSentence(l)])).filter(sentence))]
  return {
    kind: 'existing',
    scenarioId,
    title: clip(scenario.title, CLUB_LIMITS.title),
    a: sanitizeExistingRole({ situation: scenario.description, phrases: fitting(scenario.rehearsalPhrases.map((p) => p.en)).slice(0, CLUB_LIMITS.cardPhrases) }),
    b: sanitizeExistingRole({ persona: personaFromRole(scenario.aiRole), phrases: bPhrases.slice(0, CLUB_LIMITS.cardPhrases) }),
  }
}

/** "a hotel receptionist" → "Hotel receptionist"; "Sam, a conference regular" → "Conference regular". */
export function personaFromRole(aiRole: string): string {
  let p = aiRole.trim()
  const comma = p.indexOf(', ')
  if (comma > 0 && comma < 25 && !p.slice(0, comma).includes(' ')) p = p.slice(comma + 2)
  for (const article of ['a ', 'an ', 'the ']) if (p.toLowerCase().startsWith(article)) p = p.slice(article.length)
  if (p.length > CLUB_LIMITS.persona) {
    const cut = [' at ', ' in ', ' selling ', ' taking ', ' for '].map((w) => p.indexOf(w)).filter((i) => i > 0)
    if (cut.length) p = p.slice(0, Math.min(...cut))
  }
  p = clip(p, CLUB_LIMITS.persona)
  return p ? p[0].toUpperCase() + p.slice(1) : ''
}

function firstSentence(text: string): string {
  const m = /^.*?[.!?](?=\s|$)/.exec(text.trim())
  return m ? m[0] : text
}

/** Which autofill fields of a Conversational English situation are still empty (drafted with AI). */
export function existingRoleGaps(s: ExistingSituation): string[] {
  const gaps: string[] = []
  for (const [label, r] of [['A', s.a], ['B', s.b]] as const) {
    if (!r.persona.trim()) gaps.push(`${label}.persona`)
    if (!r.situation.trim()) gaps.push(`${label}.situation`)
    if (r.phrases.filter((p) => p.trim()).length < CLUB_LIMITS.cardPhrases) gaps.push(`${label}.phrases`)
  }
  return gaps
}

const ID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789'

/** A new conversation id: `club-` + 10 characters, never clashing with a static scenario id. */
export function newConversationId(): string {
  const bytes = new Uint8Array(10)
  globalThis.crypto.getRandomValues(bytes)
  return `club-${Array.from(bytes, (b) => ID_CHARS[b % ID_CHARS.length]).join('')}`
}

export const CONVERSATION_ID_RE = /^club-[a-z0-9]{10}$/

/** A club conversation's picture in the course-images bucket (see the photo_path check). */
export const CLUB_PHOTO_PATH_RE = /^club-[a-z0-9]{10}\/[0-9a-f]{12}\.(jpg|png|webp)$/
export const CLUB_PHOTO_PROMPT_MAX = 400

/** Token/log `scenarioId` of an event's shadowing practice page: `club-event:<event id>`. */
export const CLUB_PRACTICE_PREFIX = 'club-event:'

export function clubPracticeCheckId(eventId: string): string {
  return `${CLUB_PRACTICE_PREFIX}${eventId}`
}

/** The practice page's path (its QR code goes on the host script and the programme). */
export function clubPracticePath(eventId: string): string {
  return `/club/events/${eventId}/practice`
}

export function isClubConversationId(id: string): boolean {
  return CONVERSATION_ID_RE.test(id)
}

export function newSituation(voiceGender: VoiceGender = 'female'): NewSituation {
  return {
    kind: 'new',
    conversationId: newConversationId(),
    brief: '',
    title: '',
    a: emptyRole(),
    b: emptyRole(),
    lines: [],
    voiceGender,
    locked: false,
    photoPath: '',
  }
}

export function situationKey(s: Situation): string {
  return s.kind === 'existing' ? s.scenarioId : s.conversationId
}

export function situationLines(s: Situation): DialogueLine[] {
  return s.kind === 'existing' ? existingDialogue(s.scenarioId) : s.lines
}

// ---------------------------------------------------------------------------------------------
// Sanitising (server on every save and draft; client on load)

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

/** Trimmed, inner whitespace collapsed (newlines too), cut to max. */
export function clip(v: unknown, max: number): string {
  return str(v).replace(/\s+/g, ' ').trim().slice(0, max)
}

/** Like clip, but keeps line breaks (for notes). */
function clipText(v: unknown, max: number): string {
  return str(v)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}

function list(v: unknown, maxItems: number, maxChars: number): string[] {
  return (Array.isArray(v) ? v : [])
    .map((x) => clip(x, maxChars))
    .filter(Boolean)
    .slice(0, maxItems)
}

const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)
const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const source = (v: unknown): ItemSource => (v === 'bank' || v === 'ai' || v === 'manual' ? v : 'manual')

function minutesValue(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? Math.max(0, Math.min(120, Math.round(n))) : fallback
}

export function sanitizeRole(v: unknown): RoleSide {
  const r = obj(v)
  const phrases = (Array.isArray(r.phrases) ? r.phrases : []).map((p) => clip(p, CLUB_LIMITS.cardPhrase)).slice(0, CLUB_LIMITS.cardPhrases)
  while (phrases.length < CLUB_LIMITS.cardPhrases) phrases.push('')
  return {
    name: clip(r.name, CLUB_LIMITS.name),
    persona: clip(r.persona, CLUB_LIMITS.persona),
    situation: clip(r.situation, CLUB_LIMITS.situation),
    goal: clip(r.goal, CLUB_LIMITS.goal),
    phrases,
  }
}

/** A Conversational English situation's card side: persona, situation and phrases only (no name, no goal). */
export function sanitizeExistingRole(v: unknown): RoleSide {
  const r = obj(v)
  return { ...sanitizeRole(v), name: '', goal: '', situation: clip(r.situation, CLUB_LIMITS.existingSituation) }
}

export function sanitizeLines(v: unknown): DialogueLine[] {
  return (Array.isArray(v) ? v : [])
    .map((x) => {
      const l = obj(x)
      return { role: (l.role === 'B' ? 'B' : 'A') as CardRole, text: clip(l.text, CLUB_LIMITS.lineChars) }
    })
    .filter((l) => l.text)
    .slice(0, CLUB_LIMITS.linesMax)
}

function sanitizeQuestions(v: unknown, max: number): QuestionItem[] {
  return (Array.isArray(v) ? v : [])
    .map((x) => {
      const q = obj(x)
      return { question: clip(q.question, CLUB_LIMITS.question), followUp: clip(q.followUp, CLUB_LIMITS.followUp) }
    })
    .filter((q) => q.question)
    .slice(0, max)
}

function sanitizeOpeningVersion(v: unknown, defaults: string[]): OpeningVersion {
  const o = obj(v)
  return {
    tips: Array.isArray(o.tips) ? list(o.tips, CLUB_LIMITS.tipsMax, CLUB_LIMITS.tip) : [...defaults],
    openers: list(o.openers, CLUB_LIMITS.phrasesMax, CLUB_LIMITS.phrase),
    followUps: list(o.followUps, CLUB_LIMITS.phrasesMax, CLUB_LIMITS.phrase),
  }
}

export function sanitizeSituation(v: unknown): Situation | null {
  const s = obj(v)
  if (s.kind === 'existing') {
    const scenarioId = str(s.scenarioId)
    if (!getScenario(scenarioId)) return null
    return {
      kind: 'existing',
      scenarioId,
      title: clip(s.title, CLUB_LIMITS.title),
      a: sanitizeExistingRole(s.a),
      b: sanitizeExistingRole(s.b),
    }
  }
  if (s.kind === 'new') {
    const conversationId = str(s.conversationId)
    if (!isClubConversationId(conversationId)) return null
    return {
      kind: 'new',
      conversationId,
      brief: clip(s.brief, CLUB_LIMITS.brief),
      title: clip(s.title, CLUB_LIMITS.title),
      a: sanitizeRole(s.a),
      b: sanitizeRole(s.b),
      lines: sanitizeLines(s.lines),
      voiceGender: s.voiceGender === 'male' ? 'male' : 'female',
      locked: bool(s.locked, false),
      photoPath: CLUB_PHOTO_PATH_RE.test(str(s.photoPath)) ? str(s.photoPath) : '',
    }
  }
  return null
}

export function sanitizeShadowing(v: unknown): ShadowingSection {
  const s = obj(v)
  const tips = obj(s.tips)
  const phonemeId = getPhoneme(str(s.phonemeId)) ? str(s.phonemeId) : ''
  const seen = new Set<string>()
  const words = (Array.isArray(s.words) ? s.words : [])
    .map((x) => {
      const w = obj(x)
      const src = source(w.source)
      return { text: clip(w.text, CLUB_LIMITS.word), source: src, confirmed: src === 'ai' ? bool(w.confirmed, false) : true }
    })
    .filter((w) => {
      const k = w.text.toLowerCase()
      if (!w.text || seen.has(k)) return false
      seen.add(k)
      return true
    })
    .slice(0, CLUB_LIMITS.wordsMax)
  const pairs = (Array.isArray(s.pairs) ? s.pairs : [])
    .map((x) => {
      const p = obj(x)
      const src = source(p.source)
      return { a: clip(p.a, CLUB_LIMITS.word), b: clip(p.b, CLUB_LIMITS.word), source: src, confirmed: src === 'ai' ? bool(p.confirmed, false) : true }
    })
    .filter((p) => p.a && p.b)
    .slice(0, CLUB_LIMITS.pairsMax)
  return {
    phonemeId,
    words,
    pairs,
    twister: clip(s.twister, CLUB_LIMITS.twisterChars),
    tips: {
      words: Array.isArray(tips.words) ? list(tips.words, CLUB_LIMITS.tipsMax, CLUB_LIMITS.tip) : [...DEFAULT_TIPS.words],
      pairs: Array.isArray(tips.pairs) ? list(tips.pairs, CLUB_LIMITS.tipsMax, CLUB_LIMITS.tip) : [...DEFAULT_TIPS.pairs],
      twister: Array.isArray(tips.twister) ? list(tips.twister, CLUB_LIMITS.tipsMax, CLUB_LIMITS.tip) : [...DEFAULT_TIPS.twister],
    },
  }
}

export function sanitizeOpening(v: unknown): OpeningSection {
  const o = obj(v)
  return {
    groupType: o.groupType === 'new' || o.groupType === 'long' ? o.groupType : 'mixed',
    newcomers: sanitizeOpeningVersion(o.newcomers, DEFAULT_TIPS.newcomers),
    regulars: sanitizeOpeningVersion(o.regulars, DEFAULT_TIPS.regulars),
  }
}

export function sanitizeTopic(v: unknown): TopicSection {
  const t = obj(v)
  const seen = new Set<string>()
  return {
    vocab: (Array.isArray(t.vocab) ? t.vocab : [])
      .map((x) => {
        const i = obj(x)
        return { term: clip(i.term, CLUB_LIMITS.term), meaning: clip(i.meaning, CLUB_LIMITS.meaning) }
      })
      .filter((i) => i.term)
      .slice(0, CLUB_LIMITS.vocabMax),
    task: clipText(t.task, CLUB_LIMITS.task),
    situations: (Array.isArray(t.situations) ? t.situations : [])
      .map(sanitizeSituation)
      .filter((s): s is Situation => {
        if (!s) return false
        const k = situationKey(s)
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
      .slice(0, CLUB_LIMITS.situationsMax),
  }
}

export function sanitizeConversation(v: unknown): ConversationSection {
  const c = obj(v)
  return {
    questions: sanitizeQuestions(c.questions, CLUB_LIMITS.questionsMax),
    phrases: list(c.phrases, CLUB_LIMITS.phrasesMax, CLUB_LIMITS.phrase),
  }
}

export function sanitizePanel(v: unknown): PanelSection {
  const p = obj(v)
  return {
    framing: clipText(p.framing, CLUB_LIMITS.framing),
    questions: sanitizeQuestions(p.questions, CLUB_LIMITS.panelQuestionsMax),
    moderatorNotes: clipText(p.moderatorNotes, CLUB_LIMITS.moderatorNotes),
    agree: list(p.agree, CLUB_LIMITS.phrasesMax, CLUB_LIMITS.phrase),
    disagree: list(p.disagree, CLUB_LIMITS.phrasesMax, CLUB_LIMITS.phrase),
    build: list(p.build, CLUB_LIMITS.phrasesMax, CLUB_LIMITS.phrase),
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function sanitizeSong(v: unknown): SongSection {
  const s = obj(v)
  const id = str(s.activityId)
  return {
    activityId: UUID_RE.test(id) ? id : null,
    title: clip(s.title, CLUB_LIMITS.songTitle),
    artist: clip(s.artist, CLUB_LIMITS.songTitle),
    why: clipText(s.why, CLUB_LIMITS.songWhy),
    questions: list(s.questions, CLUB_LIMITS.songQuestionsMax, CLUB_LIMITS.question),
  }
}

export function sanitizeContent(v: unknown, participants: number): ClubEventContent {
  const c = obj(v)
  const defaults = defaultMinutes(participants)
  const m = obj(c.minutes)
  const minutes = Object.fromEntries(
    ([...PART_IDS, 'networking'] as TimedId[]).map((id) => [id, minutesValue(m[id], defaults[id])]),
  ) as Record<TimedId, number>
  const startTime = /^\d{1,2}:\d{2}$/.test(str(c.startTime)) ? formatClock(parseClock(str(c.startTime))).padStart(5, '0') : DEFAULT_START_TIME
  return {
    startTime,
    minutes,
    openingEdited: bool(c.openingEdited, false),
    conversationEdited: bool(c.conversationEdited, false),
    shadowing: sanitizeShadowing(c.shadowing),
    opening: sanitizeOpening(c.opening),
    topic: sanitizeTopic(c.topic),
    conversation: sanitizeConversation(c.conversation),
    panel: sanitizePanel(c.panel),
    song: sanitizeSong(c.song),
  }
}

export function sanitizeLevel(v: unknown): CefrLevel | null {
  return CEFR_LEVELS.find((l) => l === v) ?? null
}

export function sanitizeParticipants(v: unknown): number | null {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isInteger(n) && n >= 1 && n <= MAX_PARTICIPANTS ? n : null
}

export function isIsoDate(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
}

// ---------------------------------------------------------------------------------------------
// Publishing checks

export interface PublishProblem {
  /** 'event', 'timing', a part id, or 'situation:<n>' (1-based). */
  where: string
  message: string
}

function twisterWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function roleProblems(role: RoleSide, label: string, existing = false): string[] {
  const out: string[] = []
  const fields = existing ? (['persona', 'situation'] as const) : (['name', 'persona', 'situation', 'goal'] as const)
  const missing = fields.filter((k) => !role[k].trim())
  if (missing.length) out.push(`${label}: add the ${missing.join(', ')}.`)
  const phrases = role.phrases.filter((p) => p.trim()).length
  if (phrases < CLUB_LIMITS.cardPhrasesMin) out.push(`${label}: add at least ${CLUB_LIMITS.cardPhrasesMin} useful phrases (up to ${CLUB_LIMITS.cardPhrases}).`)
  return out
}

export function situationProblems(s: Situation): string[] {
  const out: string[] = []
  if (!s.title.trim()) out.push('Add a title.')
  const existing = s.kind === 'existing'
  out.push(...roleProblems(s.a, 'Role A', existing), ...roleProblems(s.b, 'Role B', existing))
  if (s.kind === 'existing') {
    const problem = existingScriptProblem(s.scenarioId)
    if (problem) out.push(`${problem} Pick a different conversation or create a new one.`)
  } else {
    const lines = s.lines.filter((l) => l.text.trim())
    if (lines.length < CLUB_LIMITS.linesMin) out.push(`The dialogue needs at least ${CLUB_LIMITS.linesMin} lines.`)
    if (!lines.some((l) => l.role === 'A') || !lines.some((l) => l.role === 'B')) out.push('The dialogue needs lines for both A and B.')
  }
  return out
}

/** Everything that stops publishing; empty means the event can be published. */
export function publishProblems(event: Pick<ClubEvent, 'eventDate' | 'theme' | 'level' | 'expectedParticipants' | 'content'>, songProblem: SongProblem): PublishProblem[] {
  const out: PublishProblem[] = []
  const add = (where: string, message: string) => out.push({ where, message })
  const c = event.content

  if (!isIsoDate(event.eventDate)) add('event', 'Set the date.')
  if (!event.theme.trim()) add('event', 'Set the theme.')
  for (const p of timingProblems(c.minutes)) add('timing', p)

  // 1 Shadowing
  const sh = c.shadowing
  if (!sh.phonemeId) add('shadowing', 'Pick a target sound.')
  if (sh.words.length < CLUB_LIMITS.wordsMin) add('shadowing', `Add ${CLUB_LIMITS.wordsMin}–${CLUB_LIMITS.wordsMax} words (now ${sh.words.length}).`)
  if (sh.pairs.length < CLUB_LIMITS.pairsMin) add('shadowing', `Add at least ${CLUB_LIMITS.pairsMin} minimal pairs (now ${sh.pairs.length}).`)
  if (!sh.twister.trim()) add('shadowing', 'Add a tongue twister.')
  else if (twisterWords(sh.twister) > CLUB_LIMITS.twisterWords) add('shadowing', `The tongue twister has ${twisterWords(sh.twister)} words; at most ${CLUB_LIMITS.twisterWords} fit one recording.`)
  const unchecked = sh.words.filter((w) => !w.confirmed).length + sh.pairs.filter((p) => !p.confirmed).length
  if (unchecked) add('shadowing', `${unchecked} AI-written ${unchecked === 1 ? 'item is' : 'items are'} marked “check pronunciation”.`)
  if (!sh.tips.words.length || !sh.tips.pairs.length || !sh.tips.twister.length) add('shadowing', 'Add group practice tips for the words, the pairs and the tongue twister.')

  // 2 Opening round
  const op = c.opening
  const versions: [OpeningVersion, string][] = []
  if (op.groupType !== 'long') versions.push([op.newcomers, '“Haven’t talked before”'])
  if (op.groupType !== 'new') versions.push([op.regulars, '“Long-standing members”'])
  for (const [v, label] of versions) {
    if (!v.tips.length) add('opening', `${label}: add tips.`)
    if (!v.openers.length) add('opening', `${label}: add opening phrases.`)
    if (!v.followUps.length) add('opening', `${label}: add follow-up phrases.`)
  }

  // 3 Topic work and situational English
  const tp = c.topic
  if (tp.vocab.length < CLUB_LIMITS.vocabMin) add('topic', `Add ${CLUB_LIMITS.vocabMin}–${CLUB_LIMITS.vocabMax} words and phrases (now ${tp.vocab.length}).`)
  const noMeaning = tp.vocab.filter((v) => !v.meaning.trim()).length
  if (noMeaning) add('topic', `${noMeaning} topic ${noMeaning === 1 ? 'word has' : 'words have'} no meaning or example.`)
  if (!tp.task.trim()) add('topic', 'Add the pair or small-group task.')
  if (tp.situations.length < CLUB_LIMITS.situationsMin) add('topic', `Add at least ${CLUB_LIMITS.situationsMin} situations (now ${tp.situations.length}).`)
  tp.situations.forEach((s, i) => {
    for (const p of situationProblems(s)) add(`situation:${i + 1}`, p)
  })

  // 4 Conversation on the topic
  const cv = c.conversation
  if (cv.questions.length < CLUB_LIMITS.questionsMin) add('conversation', `Add ${CLUB_LIMITS.questionsMin}–${CLUB_LIMITS.questionsMax} questions (now ${cv.questions.length}).`)
  if (!cv.phrases.length) add('conversation', 'Add a few helpful phrases.')

  // 5 Panel discussion
  const pn = c.panel
  if (!pn.framing.trim()) add('panel', 'Add the framing statement.')
  if (pn.questions.length < CLUB_LIMITS.panelQuestionsMin) add('panel', `Add ${CLUB_LIMITS.panelQuestionsMin}–${CLUB_LIMITS.panelQuestionsMax} questions (now ${pn.questions.length}).`)
  if (!pn.moderatorNotes.trim()) add('panel', 'Add the moderator notes.')
  if (!pn.agree.length || !pn.disagree.length || !pn.build.length) add('panel', 'Add phrases for agreeing, disagreeing and building on a point.')

  // 6 Song
  const sg = c.song
  if (!sg.activityId) add('song', 'Pick a lyrics activity.')
  else if (songProblem === 'missing') add('song', 'The chosen lyrics activity has been deleted. Pick another one.')
  else if (songProblem === 'private') add('song', 'The chosen lyrics activity has been made private by its author. Pick another one.')
  else if (songProblem === 'hidden') add('song', 'The chosen lyrics activity has been hidden from the library. Pick another one.')
  if (!sg.why.trim()) add('song', 'Add a short note on why the song fits the theme.')
  if (!sg.questions.length) add('song', 'Add a question about the song.')

  return out
}

/** Short label for a problem's `where`, for the list in the editor. */
export function problemLabel(where: string): string {
  if (where === 'event') return 'Event'
  if (where === 'timing') return 'Timing'
  if (where.startsWith('situation:')) return `Situation ${where.slice('situation:'.length)}`
  const i = PART_IDS.indexOf(where as PartId)
  return i >= 0 ? `${i + 1}. ${PART_TITLES[where as PartId]}` : where
}

import type {
  ChatMessage,
  ExplainLanguage,
  FeedbackResult,
  GrammarLesson,
  GrammarSegment,
  GrammarWidget,
  LessonLanguage,
  VocabularyNote,
  VocabularyReason,
} from '../../src/lib/types.js'
import { stripNarrationTags } from '../../src/lib/narration.js'
import { WORD_PICK_MAX_WORDS_PER_TERM, type CefrLevel } from './prompts.js'
import { isValidSubtype, OTHER_SUBTYPE } from '../../src/data/mistakeTaxonomy.js'
import { recordGroqRateLimits } from './groqRateLimit.js'
import {
  DA_EXAMPLE_MAX_WORDS,
  DA_PRONUNCIATION_HINT_MAX_LENGTH,
  ITEM_FIELD_MAX_LENGTH,
  MAX_TUTOR_ITEMS_PER_SESSION,
  TERM_MAX_LENGTH,
  normalizeTerm,
  stripDanishMarker,
  termKey,
  termKind,
  tidyHyphens,
  VOCAB_POS,
  type DaArticle,
  type VocabKind,
  type VocabPos,
} from '../../src/lib/vocab.js'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const RETRY_DELAYS_MS = [1000, 2000, 4000]

export interface GroqUsage {
  prompt_tokens?: number
  completion_tokens?: number
  total_tokens?: number
}

export interface GroqResult {
  content: string
  usage: GroqUsage | null
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface ModelCallOptions {
  /** Ask for a JSON object reply (Groq json_object mode, Gemini application/json). */
  json?: boolean
  maxTokens?: number
  /** gpt-oss reasoning depth (Groq only). */
  reasoningEffort?: 'low' | 'medium' | 'high'
  temperature?: number
}

export async function callGroq(
  messages: ChatMessage[] | { role: string; content: string }[],
  model: string,
  options: ModelCallOptions = {},
): Promise<GroqResult> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('Missing GROQ_API_KEY environment variable.')

  let lastError: unknown = null

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.7,
        ...(options.json ? { response_format: { type: 'json_object' } } : {}),
        ...(options.maxTokens ? { max_completion_tokens: options.maxTokens } : {}),
        ...(options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {}),
      }),
    })

    // Headers ride on both successful and 429 responses; recording never throws.
    if (response.ok || response.status === 429) await recordGroqRateLimits(response.headers)

    if (response.status === 429 && attempt < RETRY_DELAYS_MS.length) {
      await sleep(RETRY_DELAYS_MS[attempt])
      continue
    }

    if (!response.ok) {
      const text = await response.text()
      lastError = new Error(`Groq API error ${response.status}: ${text}`)
      break
    }

    const json = await response.json()
    const content = json.choices?.[0]?.message?.content ?? ''
    return { content, usage: json.usage ?? null }
  }

  throw lastError ?? new Error('Groq API request failed after retries.')
}

const VALID_CEFR_LEVELS = new Set<string>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

export function parseFeedbackJson(raw: string): FeedbackResult {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed = JSON.parse(cleaned)
  const corrections = Array.isArray(parsed.corrections) ? parsed.corrections : []

  return {
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    corrections: corrections.map((c: Record<string, unknown>) => ({
      original: typeof c?.original === 'string' ? c.original : '',
      corrected: typeof c?.corrected === 'string' ? c.corrected : '',
      note: typeof c?.note === 'string' ? c.note : '',
      // Anything off-taxonomy — including the pre-taxonomy "category" field — becomes "other".
      subtype: isValidSubtype(c?.subtype) ? c.subtype : OTHER_SUBTYPE,
    })),
    vocabulary: parseVocabularyNotes(parsed.vocabulary),
  }
}

const VOCABULARY_REASONS = new Set<string>(['switched', 'asked', 'lacked'])
/** Defensive cap: the prompt asks for at most MAX_TUTOR_ITEMS_PER_SESSION. */
const MAX_VOCABULARY_NOTES = MAX_TUTOR_ITEMS_PER_SESSION * 2

function optionalLine(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim().replace(/\s+/g, ' ')
  return s && s.length <= ITEM_FIELD_MAX_LENGTH ? s : null
}

/**
 * Validates the feedback's "vocabulary" list: drops entries without a usable term,
 * dedupes on the normalized term, derives `kind` from the term rather than trusting the
 * model, and defaults an unknown reason to "lacked".
 */
export function parseVocabularyNotes(raw: unknown): VocabularyNote[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const notes: VocabularyNote[] = []
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) continue
    const e = entry as Record<string, unknown>
    if (typeof e.term !== 'string') continue
    const term = e.term.trim().replace(/\s+/g, ' ')
    const norm = normalizeTerm(term)
    if (!norm || term.length > TERM_MAX_LENGTH || seen.has(norm)) continue
    seen.add(norm)
    notes.push({
      term,
      kind: termKind(norm),
      learnerSaid: optionalLine(e.learnerSaid),
      betterVersion: optionalLine(e.betterVersion),
      reason: (typeof e.reason === 'string' && VOCABULARY_REASONS.has(e.reason) ? e.reason : 'lacked') as VocabularyReason,
    })
    if (notes.length >= MAX_VOCABULARY_NOTES) break
  }
  return notes
}

export interface PersonalizationUpdateResult {
  summary: string
  cefrLevel: CefrLevel
  rationale: string
}

/**
 * Same defensive parsing pattern as parseFeedbackJson — falls back to `currentCefr`
 * if the model returns a missing/invalid cefrLevel, rather than trusting it blindly.
 */
export function parsePersonalizationUpdateJson(raw: string, currentCefr: CefrLevel): PersonalizationUpdateResult {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed = JSON.parse(cleaned)

  const cefrLevel =
    typeof parsed.cefrLevel === 'string' && VALID_CEFR_LEVELS.has(parsed.cefrLevel)
      ? (parsed.cefrLevel as CefrLevel)
      : currentCefr

  return {
    summary: typeof parsed.summary === 'string' ? parsed.summary : '',
    cefrLevel,
    rationale: typeof parsed.rationale === 'string' ? parsed.rationale : '',
  }
}

const VOCAB_POS_SET = new Set<string>(VOCAB_POS)

export interface VocabEnrichmentEntry {
  term: string
  termNormalized: string
  kind: VocabKind
  pos: VocabPos | null
  cefrLevel: CefrLevel | null
  meaningHu: string
  definitionEn: string
  exampleEn: string
}

export interface VocabEnrichmentParseResult {
  /** Keyed by normalizeTerm(input term). */
  entries: Map<string, VocabEnrichmentEntry>
  /** Input terms (as given) with no valid result. */
  failed: string[]
}

/**
 * Same defensive pattern as parseFeedbackJson, for buildVocabEnrichmentPrompt's reply.
 * Results are matched back to `inputTerms` by normalizeTerm(term), never by array index,
 * so a reordered or partial reply still lands on the right terms. An entry missing
 * meaningHu, definitionEn or exampleEn is dropped (its input is reported as failed);
 * an invalid pos or cefrLevel is only nulled. `kind` is derived from the input term
 * rather than trusted from the model, so it always agrees with the cache key. Throws
 * only when the reply isn't JSON at all.
 */
export function parseVocabEnrichmentJson(raw: string, inputTerms: string[]): VocabEnrichmentParseResult {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed: unknown = JSON.parse(cleaned)

  // Tolerate a wrapper object like {"items": [...]} around the array we asked for.
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null
      ? ((Object.values(parsed).find(Array.isArray) as unknown[] | undefined) ?? [])
      : []

  const wanted = new Map(inputTerms.map((t) => [normalizeTerm(t), t]))
  const entries = new Map<string, VocabEnrichmentEntry>()

  for (const item of list) {
    if (typeof item !== 'object' || item === null) continue
    const e = item as Record<string, unknown>
    if (typeof e.term !== 'string') continue

    const termNormalized = normalizeTerm(e.term)
    const inputTerm = wanted.get(termNormalized)
    if (inputTerm === undefined || entries.has(termNormalized)) continue
    if (!isNonEmptyString(e.meaningHu) || !isNonEmptyString(e.definitionEn) || !isNonEmptyString(e.exampleEn)) continue

    entries.set(termNormalized, {
      term: inputTerm,
      termNormalized,
      kind: termKind(inputTerm),
      pos: typeof e.pos === 'string' && VOCAB_POS_SET.has(e.pos) ? (e.pos as VocabPos) : null,
      cefrLevel: typeof e.cefrLevel === 'string' && VALID_CEFR_LEVELS.has(e.cefrLevel) ? (e.cefrLevel as CefrLevel) : null,
      meaningHu: e.meaningHu.trim(),
      definitionEn: e.definitionEn.trim(),
      exampleEn: e.exampleEn.trim(),
    })
  }

  const failed = [...wanted].filter(([normalized]) => !entries.has(normalized)).map(([, term]) => term)
  return { entries, failed }
}

const WIDGET_ALLOWLIST =new Set(['rule-box', 'example-sentence', 'comparison-table', 'sentence-structure-diagram', 'bullet-list'])

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function validateWidget(widget: unknown): widget is GrammarWidget {
  if (typeof widget !== 'object' || widget === null) return false
  const w = widget as Record<string, unknown>
  if (typeof w.type !== 'string' || !WIDGET_ALLOWLIST.has(w.type)) return false

  switch (w.type) {
    case 'rule-box':
      return isNonEmptyString(w.title) && isNonEmptyString(w.text)
    case 'example-sentence':
      return (
        Array.isArray(w.tokens) &&
        w.tokens.length > 0 &&
        w.tokens.every((t) => typeof t === 'object' && t !== null && isNonEmptyString((t as Record<string, unknown>).text))
      )
    case 'comparison-table':
      return (
        Array.isArray(w.headers) &&
        w.headers.length >= 2 &&
        w.headers.every((h) => typeof h === 'string') &&
        Array.isArray(w.rows) &&
        w.rows.length > 0 &&
        w.rows.every((row) => Array.isArray(row) && row.length === (w.headers as unknown[]).length && row.every((c) => typeof c === 'string'))
      )
    case 'sentence-structure-diagram':
      return (
        Array.isArray(w.blocks) &&
        w.blocks.length > 0 &&
        w.blocks.every(
          (b) => typeof b === 'object' && b !== null && isNonEmptyString((b as Record<string, unknown>).label) && isNonEmptyString((b as Record<string, unknown>).text),
        )
      )
    case 'bullet-list':
      return Array.isArray(w.items) && w.items.length > 0 && w.items.every((i) => typeof i === 'string' && i.trim().length > 0)
    default:
      return false
  }
}

/** The <en> narration tags belong in "narration" only; drop any that leak onto the board. */
function stripTagsDeep(value: unknown): unknown {
  if (typeof value === 'string') return stripNarrationTags(value)
  if (Array.isArray(value)) return value.map(stripTagsDeep)
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, stripTagsDeep(v)]))
  }
  return value
}

/**
 * Strict parse+validate for the grammar lesson JSON — throws on any deviation from the
 * widget allowlist / expected shape, so an invalid Groq response never reaches the cache
 * or the board (see the fail-silent retry-once handling in api/grammar-lesson.ts).
 */
export function parseGrammarLessonJson(
  raw: string,
  lang: LessonLanguage = 'hu',
  explain: ExplainLanguage = lang,
): GrammarLesson {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed = JSON.parse(cleaned)

  if (typeof parsed !== 'object' || parsed === null) throw new Error('Grammar lesson JSON is not an object')

  const segments = parsed.segments
  if (!Array.isArray(segments) || segments.length < 2 || segments.length > 8) {
    throw new Error('Grammar lesson has an invalid "segments" array')
  }
  for (const segment of segments) {
    if (typeof segment !== 'object' || segment === null) throw new Error('Grammar lesson segment is not an object')
    if (!isNonEmptyString((segment as Record<string, unknown>).narration)) throw new Error('Grammar lesson segment is missing narration')
    if (!validateWidget((segment as Record<string, unknown>).widget)) throw new Error('Grammar lesson segment has an invalid widget')
  }
  // A Hungarian / German explanation always quotes English; untagged, the native voice
  // would mispronounce all of it — worth a retry.
  if (explain !== 'en' && !segments.some((s) => /<\s*en\s*>/i.test((s as GrammarSegment).narration))) {
    throw new Error('Grammar lesson narration has no <en> tags')
  }
  parsed.segments = segments.map((s) => ({
    widget: stripTagsDeep((s as GrammarSegment).widget),
    narration: (s as GrammarSegment).narration,
  }))

  const practice = parsed.practice
  if (!Array.isArray(practice) || practice.length === 0) throw new Error('Grammar lesson is missing "practice" sentences')
  for (const line of practice) {
    if (typeof line !== 'object' || line === null) throw new Error('Grammar lesson practice line is not an object')
    const fields = line as Record<string, unknown>
    // English learners get no translation; hu/de lessons must carry theirs.
    if (!isNonEmptyString(fields.en) || (lang !== 'en' && !isNonEmptyString(fields[lang]))) {
      throw new Error(`Grammar lesson practice line is missing en/${lang} text`)
    }
  }

  return parsed as GrammarLesson
}

/**
 * Parses buildVocabWordPickPrompt's reply into distinct terms, in reply order. Tolerates
 * a wrapper object like {"terms": [...]}; drops non-strings, over-long terms, multi-word
 * terms longer than WORD_PICK_MAX_WORDS_PER_TERM and duplicates (by normalizeTerm).
 * Throws only when the reply isn't JSON at all.
 */
/** The term from buildHuToEnTermPrompt's reply, or null when it gave none or an unusable one. Throws only when the reply isn't JSON. */
export function parseHuTermJson(raw: string): string | null {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed: unknown = JSON.parse(cleaned)
  const value = typeof parsed === 'string' ? parsed : typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>).term : null
  if (typeof value !== 'string') return null
  const term = value.trim().replace(/\s+/g, ' ')
  const normalized = normalizeTerm(term)
  if (!normalized || term.length > TERM_MAX_LENGTH) return null
  if (normalized.split(' ').length > WORD_PICK_MAX_WORDS_PER_TERM) return null
  return term
}

export function parseWordPickJson(raw: string): string[] {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed: unknown = JSON.parse(cleaned)
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null
      ? ((Object.values(parsed).find(Array.isArray) as unknown[] | undefined) ?? [])
      : []

  const seen = new Set<string>()
  const terms: string[] = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    const term = item.trim().replace(/\s+/g, ' ')
    const normalized = normalizeTerm(term)
    if (!normalized || term.length > TERM_MAX_LENGTH || seen.has(normalized)) continue
    if (normalized.split(' ').length > WORD_PICK_MAX_WORDS_PER_TERM) continue
    seen.add(normalized)
    terms.push(term)
  }
  return terms
}

/** One Danish card from buildDanishVocabPrompt's reply, validated. */
export interface DanishVocabEntry {
  /** Bare Danish word (no article, no "at"). */
  term: string
  /** termKey(term, 'da'): 'da:' + normalizeTerm(term). */
  termNormalized: string
  kind: VocabKind
  pos: VocabPos
  article: DaArticle | null
  cefrLevel: CefrLevel
  pronunciationHint: string
  meaningHu: string
  meaningEn: string | null
  exampleDa: string
  exampleHu: string
  /** Verbs: infinitive, present, past, perfect. */
  verbForms: string[] | null
}

export interface DanishVocabParseResult {
  entries: DanishVocabEntry[]
  /** Card mode: input terms (as given) with no valid card. Pick mode: always empty. */
  failed: string[]
  /** Cards in the reply that were dropped as invalid, duplicate or avoided. */
  dropped: number
}

/** Letters (æ, ø, å and other accents included), spaces, hyphens and apostrophes. */
const DANISH_TERM_RE = /^[\p{L}][\p{L}' -]*$/u
/** IPA and transcription marks a respelling must not use. */
const IPA_RE = /[ˈˌːˑəɐɒɑɔɛɪʊʌʁʔðθŋɲʃʒɕ/[\]]/u

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function trimmedLine(v: unknown, maxLength = ITEM_FIELD_MAX_LENGTH): string | null {
  if (typeof v !== 'string') return null
  const text = v.trim().replace(/\s+/g, ' ')
  return text && text.length <= maxLength ? text : null
}

/**
 * Strict parser for buildDanishVocabPrompt's reply. A card is kept only when every
 * required field is valid: a Danish word (letters only, at most
 * WORD_PICK_MAX_WORDS_PER_TERM words; a noun's leading "en"/"et" or a verb's "at" is moved out of it), a
 * known pos, an article en/et for nouns (and only for nouns), a level among `levels`, a
 * respelling without IPA, Hungarian meaning, a Danish example of at most
 * DA_EXAMPLE_MAX_WORDS words with its Hungarian translation, and for verbs exactly four
 * forms whose first is the word and whose last starts with "har" or "er". meaningEn is
 * optional. Duplicates (by termKey) and `avoid` keys are dropped. With `inputTerms` (card
 * mode) only cards for those terms count, matched by key, never by position. Tolerates a
 * wrapper object or a bare array; throws only when the reply isn't JSON at all.
 */
export function parseDanishVocabJson(
  raw: string,
  opts: { levels: readonly CefrLevel[]; avoid?: ReadonlySet<string>; inputTerms?: string[] },
): DanishVocabParseResult {
  const cleaned = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const parsed: unknown = JSON.parse(cleaned)
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null
      ? ((Object.values(parsed).find(Array.isArray) as unknown[] | undefined) ?? [])
      : []

  const levels = new Set<string>(opts.levels)
  // Card mode: a typed "et hus" may come back as "hus", a typed "en gang" (a phrase) as itself.
  const wanted = opts.inputTerms
    ? new Map(opts.inputTerms.flatMap((t) => [termKey(t, 'da'), termKey(stripDanishMarker(t), 'da')].map((key) => [key, t] as const)))
    : null
  const seen = new Set<string>()
  const entries: DanishVocabEntry[] = []
  let dropped = 0

  for (const item of list) {
    const entry = typeof item === 'object' && item !== null ? danishEntry(item as Record<string, unknown>, levels) : null
    if (!entry || seen.has(entry.termNormalized) || opts.avoid?.has(entry.termNormalized) || (wanted && !wanted.has(entry.termNormalized))) {
      dropped++
      continue
    }
    seen.add(entry.termNormalized)
    entries.push(entry)
  }

  const failed = (opts.inputTerms ?? []).filter((t) => ![termKey(t, 'da'), termKey(stripDanishMarker(t), 'da')].some((key) => seen.has(key)))
  return { entries, failed, dropped }
}

function danishEntry(e: Record<string, unknown>, levels: Set<string>): DanishVocabEntry | null {
  const rawWord = trimmedLine(e.word, TERM_MAX_LENGTH)
  if (!rawWord) return null
  if (typeof e.pos !== 'string' || !VOCAB_POS_SET.has(e.pos)) return null
  const pos = e.pos as VocabPos
  // "et hus" / "at spise": a noun's article or a verb's "at" doesn't belong in the word.
  // Phrases keep theirs ("en gang").
  const marker = /^(en|et|at) (?=\S)/i.exec(rawWord)?.[1]?.toLowerCase()
  const strip = (pos === 'noun' && (marker === 'en' || marker === 'et')) || (pos === 'verb' && marker === 'at')
  const term = tidyHyphens(strip ? rawWord.slice(3) : rawWord)
  if (!DANISH_TERM_RE.test(term) || wordCount(term) > WORD_PICK_MAX_WORDS_PER_TERM) return null
  if (typeof e.cefrLevel !== 'string' || !levels.has(e.cefrLevel)) return null

  let article: DaArticle | null = null
  if (pos === 'noun') {
    const given = typeof e.article === 'string' ? e.article.trim().toLowerCase() : strip ? marker! : ''
    if (given !== 'en' && given !== 'et') return null
    article = given
  }

  const hint = trimmedLine(e.pronunciationHint, DA_PRONUNCIATION_HINT_MAX_LENGTH)
  if (!hint || IPA_RE.test(hint)) return null

  const meaningHu = trimmedLine(e.meaningHu)
  const exampleDa = trimmedLine(e.exampleDa)
  const exampleHu = trimmedLine(e.exampleHu)
  if (!meaningHu || !exampleDa || !exampleHu || wordCount(exampleDa) > DA_EXAMPLE_MAX_WORDS) return null

  let verbForms: string[] | null = null
  if (pos === 'verb') {
    if (!Array.isArray(e.verbForms) || e.verbForms.length !== 4) return null
    const forms = e.verbForms.map((f) => trimmedLine(f, TERM_MAX_LENGTH))
    if (forms.some((f) => !f || !DANISH_TERM_RE.test(f))) return null
    const [infinitive, , , perfect] = forms as string[]
    const bareInfinitive = infinitive.replace(/^at /i, '')
    if (normalizeTerm(bareInfinitive) !== normalizeTerm(term)) return null
    if (!/^(har|er) \S/i.test(perfect)) return null
    verbForms = [bareInfinitive, ...(forms as string[]).slice(1)].map(tidyHyphens)
  }

  return {
    term,
    termNormalized: termKey(term, 'da'),
    kind: termKind(term),
    pos,
    article,
    cefrLevel: e.cefrLevel as CefrLevel,
    pronunciationHint: hint,
    meaningHu: tidyHyphens(meaningHu),
    meaningEn: trimmedLine(e.meaningEn) && tidyHyphens(trimmedLine(e.meaningEn)!),
    exampleDa: tidyHyphens(exampleDa),
    exampleHu: tidyHyphens(exampleHu),
    verbForms,
  }
}

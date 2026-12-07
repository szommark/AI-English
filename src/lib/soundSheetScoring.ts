import { idsForPhonemeAt } from './phonemeLabels'
import type { PronunciationCheckResult, PronunciationPhonemeDetail, PronunciationWordDetail } from './types'

// Scoring for a sound sheet's Pronunciation tab, where every item drills one focus sound, and for a
// drill's production sentence (its focus sounds: both of a pair like w / v, or the weak vowel for word stress).
// Azure's own pronunciation score hardly reflects that sound: on a single word it is padded by
// fluency and completeness (always 100), and its word accuracy averages the focus sound in with
// the rest. Measured on a /w/ run said with /v/ throughout: "west" 92%, the sentence 91%.
// So a word is scored mostly on the focus sound, and a sound Azure heard as another sound
// counts as 0, whatever its own accuracy mark (Azure gives those marks up to 100).

/** The focus sound's share of a word's score; the word's other sounds make up the rest. */
export const FOCUS_WEIGHT = 0.7

export interface Substitution {
  /** The sound expected. */
  phoneme: string
  /** The sound Azure heard instead. */
  heardAs: string
}

export interface ScoredWord {
  /** The word asked for, as written in the item (punctuation trimmed). */
  reference: string
  /** The word Azure recognised instead, when it was a different word (said "vine" for "wine"). */
  heardWord?: string
  /** The word wasn't heard at all. */
  omitted: boolean
  /** 0–100. */
  score: number
  substitutions: Substitution[]
}

export interface ScoredItem {
  /** Average of the words' scores, 0–100. */
  score: number
  words: ScoredWord[]
}

const normalize = (word: string) => word.toLowerCase().replace(/[^\p{L}']/gu, '')

/** The item's words as written, without punctuation ("wine, vine" → wine, vine). */
export function referenceWords(text: string): string[] {
  return text
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}']+|[^\p{L}']+$/gu, ''))
    .filter((w) => normalize(w) !== '')
}

/** One Sound Bank id, or several (a contrast pair's two sounds). */
export type FocusSounds = string | string[]

const isFocus = (ids: string[], focus: FocusSounds) =>
  typeof focus === 'string' ? ids.includes(focus) : ids.some((id) => focus.includes(id))

const average = (scores: number[]) => (scores.length > 0 ? scores.reduce((sum, s) => sum + s, 0) / scores.length : null)

const soundScore = (p: PronunciationPhonemeDetail) => (p.heardAs ? 0 : p.accuracyScore)

/** Azure's assessed words (insertions are extra noise) lined up with the item's own words. */
function alignedWords(result: PronunciationCheckResult, text: string): { reference: string; word?: PronunciationWordDetail }[] {
  const assessed = result.words.filter((w) => w.errorType !== 'Insertion')
  const refs = referenceWords(text)
  // Azure split or merged words differently: fall back to its own words, unchecked.
  if (refs.length !== assessed.length) return assessed.map((word) => ({ reference: word.word, word }))
  return refs.map((reference, i) => ({ reference, word: assessed[i] }))
}

/**
 * One word: 70% the focus sound (its occurrences averaged) + 30% the word's other sounds; a word
 * without the focus sound is scored on all its sounds. `focusOnly` scores the focus sound alone
 * (the anchor word, which drills the sound itself). A different word or a missing one scores 0.
 */
export function scoreWord(
  word: PronunciationWordDetail | undefined,
  reference: string,
  focus: FocusSounds,
  focusOnly = false,
): ScoredWord {
  if (!word || word.errorType === 'Omission') return { reference, omitted: true, score: 0, substitutions: [] }
  if (normalize(word.word) !== normalize(reference)) {
    return { reference, heardWord: word.word, omitted: false, score: 0, substitutions: [] }
  }
  const phonemes = word.phonemes ?? []
  const substitutions = phonemes.flatMap((p) => (p.heardAs ? [{ phoneme: p.phoneme, heardAs: p.heardAs }] : []))
  const focusScores: number[] = []
  const rest: number[] = []
  phonemes.forEach((p, i) => (isFocus(idsForPhonemeAt(phonemes, i), focus) ? focusScores : rest).push(soundScore(p)))
  const focusAvg = average(focusScores)
  const restAvg = average(rest)
  let score: number
  if (focusAvg === null) score = restAvg ?? word.accuracyScore
  else if (focusOnly || restAvg === null) score = focusAvg
  else score = FOCUS_WEIGHT * focusAvg + (1 - FOCUS_WEIGHT) * restAvg
  return { reference, omitted: false, score, substitutions }
}

/** An item (a word, a minimal pair, a sentence): each word scored, and their average. */
export function scoreItem(
  result: PronunciationCheckResult,
  text: string,
  focus: FocusSounds,
  { focusOnly = false }: { focusOnly?: boolean } = {},
): ScoredItem {
  const words = alignedWords(result, text).map(({ reference, word }) => scoreWord(word, reference, focus, focusOnly))
  return { score: average(words.map((w) => w.score)) ?? 0, words }
}

/**
 * The result without the words Azure heard as different words: their sounds belong to the word
 * actually said ("vine"), so they mustn't feed the "practise these sounds too" list.
 */
export function withoutWrongWords(result: PronunciationCheckResult, text: string): PronunciationCheckResult {
  const words = alignedWords(result, text).flatMap(({ reference, word }) =>
    word && normalize(word.word) === normalize(reference) ? [word] : [],
  )
  return { ...result, words }
}

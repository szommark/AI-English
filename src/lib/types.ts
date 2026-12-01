import type { AwardResult } from './gamification/types.js'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ScriptLine {
  speaker: string
  line: string
  lineHu: string
}

export interface PracticeLine {
  en: string
  hu: string
}

export interface MouthAnchor {
  /** Center X of the character's mouth, as % of the rendered photo width (0-100). */
  mouthX: number
  /** Center Y of the character's mouth, as % of the rendered photo height (0-100). */
  mouthY: number
  /** Width of the mouth exclusion box, as % of photo width. Box is centered on mouthX/mouthY. */
  mouthBoxWidth: number
  /** Height of the mouth exclusion box, as % of photo height. Box is centered on mouthX/mouthY. */
  mouthBoxHeight: number
}

export type VoiceGender = 'male' | 'female'

export interface Scenario {
  id: string
  title: string
  titleHu: string
  description: string
  aiRole: string
  setting: string
  systemPrompt: string
  rehearsalPhrases: PracticeLine[]
  rehearsalScript: ScriptLine[]
  /**
   * Where the character's mouth sits in the scenario photo, used to anchor the speech
   * bubble and define the zone it must never cover. Percentages are relative to the
   * *rendered* <img> box, which must always display the photo uncropped (no object-cover).
   * Recalibrate at /dev/mouth-calibrator (dev server only) rather than eyeballing these.
   * Absent for a club conversation (src/lib/clubConversation.ts): no speech bubbles on its
   * picture, the lines show as a transcript instead.
   */
  mouth?: MouthAnchor
  /** A club conversation's picture (public URL); static scenarios use src/assets/scenarioPhotos.ts. */
  photoUrl?: string
  /** A new conversation from a club event (id `club-…`, stored in club_conversations). */
  club?: boolean
  /** Set by hand against the character photo — never inferred from the image or filename. */
  voiceGender: VoiceGender
}

export interface FeedbackCorrection {
  original: string
  corrected: string
  note: string
  /** Mistake taxonomy id (src/data/mistakeTaxonomy.ts). */
  subtype?: string
  /** Pre-taxonomy label; only on feedback stored before the taxonomy existed. */
  category?: string
}

/** Why a word became a study target (docs/vocabulary-builder-design.md §5.2). */
export type VocabularyReason = 'switched' | 'asked' | 'lacked'

/** One word or phrase the learner should study, from end-of-session feedback. */
export interface VocabularyNote {
  term: string
  kind: 'word' | 'phrase'
  /** The learner's own line. */
  learnerSaid: string | null
  /** That line rewritten naturally with the term in it. */
  betterVersion: string | null
  reason: VocabularyReason
}

export interface FeedbackResult {
  strengths: string[]
  corrections: FeedbackCorrection[]
  vocabulary?: VocabularyNote[]
  /** Superseded by `vocabulary` (Phase 4); only in sessions saved before it. */
  vocabularyNoted?: string[]
}

export interface ChatTurnResponse {
  reply: string
  done: boolean
  feedback?: FeedbackResult
  /** XP for the finished conversation, on the final turn only. */
  xp?: AwardResult | null
}

export interface PronunciationScores {
  accuracy: number
  fluency: number
  completeness: number
  pronunciation: number
  prosody?: number
}

export interface PronunciationPhonemeDetail {
  phoneme: string
  accuracyScore: number
  // The sound Azure heard instead of `phoneme`; absent when it matched.
  heardAs?: string
}

export type ProsodyFlag = 'UnexpectedBreak' | 'MissingBreak' | 'Monotone'

export interface PronunciationWordDetail {
  word: string
  accuracyScore: number
  errorType: string
  phonemes?: PronunciationPhonemeDetail[]
  prosodyFlags?: ProsodyFlag[]
}

export interface PronunciationCheckResult {
  scores: PronunciationScores
  words: PronunciationWordDetail[]
  audioSeconds: number
}

export interface RuleBoxWidget {
  type: 'rule-box'
  title: string
  text: string
}

export interface ExampleSentenceWidget {
  type: 'example-sentence'
  tokens: { text: string; highlighted?: boolean }[]
}

export interface ComparisonTableWidget {
  type: 'comparison-table'
  headers: string[]
  rows: string[][]
}

export interface SentenceStructureDiagramWidget {
  type: 'sentence-structure-diagram'
  blocks: { label: string; text: string }[]
}

export interface BulletListWidget {
  type: 'bullet-list'
  title?: string
  items: string[]
}

export type GrammarWidget =
  | RuleBoxWidget
  | ExampleSentenceWidget
  | ComparisonTableWidget
  | SentenceStructureDiagramWidget
  | BulletListWidget

export interface GrammarSegment {
  widget: GrammarWidget
  /**
   * Spoken script. In a Hungarian or German explanation every English word, phrase or
   * sentence is wrapped in <en>…</en>, so it is read by an English voice (src/lib/narration.ts).
   */
  narration: string
}

/** UI language a Grammar Coach lesson is generated for (its practice translations follow it). */
export type LessonLanguage = 'hu' | 'en' | 'de'

/**
 * Language the lesson explains the grammar in: the learner's choice at every level —
 * their UI language or English.
 */
export type ExplainLanguage = LessonLanguage

/** Practice sentence; the translation field present depends on the lesson language. */
export interface GrammarPracticeLine {
  en: string
  hu?: string
  de?: string
}

export interface GrammarLesson {
  segments: GrammarSegment[]
  practice: GrammarPracticeLine[]
}

/** Word order: the sentence's words are shuffled together with one extra word that doesn't belong. */
export interface GrammarOrderExercise {
  /** Reported speech: the direct speech the sentence reports, shown above the tiles. */
  quote?: string
  /** The correct sentence, final punctuation included. */
  answer: string
  /** Other correct word orders of the same words, if any. */
  alternatives?: string[]
  extra: string
}

/** Form: one "___" gap, filled with the right form of the cue shown in brackets. */
export interface GrammarFormExercise {
  /** Reported speech: the direct speech the sentence reports, shown above the gap. */
  quote?: string
  sentence: string
  cue: string
  answers: string[]
}

/** Transformation: rewrite the source sentence (e.g. active → passive). */
export interface GrammarTransformExercise {
  source: string
  /** Optional hint shown in brackets, e.g. a word to use or how to start. */
  cue?: string
  answers: string[]
}

/** Grammar Coach written practice for one grammar point; cached like GrammarLesson. */
export interface GrammarExerciseSet {
  formInstruction: string
  transformInstruction: string
  order: GrammarOrderExercise[]
  form: GrammarFormExercise[]
  transform: GrammarTransformExercise[]
}

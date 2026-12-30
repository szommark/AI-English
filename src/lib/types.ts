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

export type PointingObject = 'apple' | 'book' | 'star' | 'cookie' | 'balloon'

/** One picture: an open hand with a big thing (near) or a pointing hand and a small one (far). */
export interface PointingCell {
  object: PointingObject
  far: boolean
  many: boolean
  tokens: ExampleSentenceWidget['tokens']
}

/** Hand-written lessons only: four pictures in a grid, with a sentence under each. */
export interface PointingGridWidget {
  type: 'pointing-grid'
  cells: PointingCell[]
  /** Pictures up to this one are on the board and this one stands out; left out, all are shown. */
  active?: number
}

/** Hand-written lessons only: a hand points at this year, or moves back 20 years, on a timeline. */
export interface PointingTimelineWidget {
  type: 'pointing-timeline'
  at: 'now' | 'past'
  /** Small tag above the timeline, e.g. "Advanced", in the explanation language. */
  tag: string
  tokens: ExampleSentenceWidget['tokens']
}

export type CountedObject = 'key' | 'ticket' | 'email' | 'book' | 'bill' | 'watch' | 'city' | 'man' | 'woman' | 'child' | 'foot' | 'glasses' | 'shoes' | 'boots' | 'jeans' | 'gloves'

/** Text in pieces, joined as they are; the highlighted piece is what shows "more than one". */
export type CountedLabel = { text: string; highlighted?: boolean }[]

/** Hand-written lessons only: one or more of a thing with its words, or one next to two of it. */
export interface CountedPicturesWidget {
  type: 'counted-pictures'
  /** Small tag above the pictures, e.g. "Advanced", in the explanation language. */
  tag?: string
  cells: {
    object: CountedObject
    count: number
    label: CountedLabel
    /** Shows one of the thing first, with these words, and an arrow to the others. */
    single?: CountedLabel
  }[]
}

export type GrammarWidget =
  | RuleBoxWidget
  | ExampleSentenceWidget
  | ComparisonTableWidget
  | SentenceStructureDiagramWidget
  | BulletListWidget
  | PointingGridWidget
  | PointingTimelineWidget
  | CountedPicturesWidget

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

/** Match: the learner joins each left part to its right part (shown shuffled). */
export interface GrammarMatchExercise {
  left: string
  right: string
}

/** Choose: a sentence with one gap and 2–3 options. */
export interface GrammarChooseExercise {
  /** Reported speech: the direct speech being reported. */
  context?: string
  sentence: string
  options: string[]
  /** Index of the right option. */
  answer: number
  explain: string
}

/** Spot: three versions of one sentence, one of them correct. */
export interface GrammarSpotExercise {
  context?: string
  options: string[]
  answer: number
  explain: string
}

/**
 * What a gap fill gives the learner: a word to change in brackets (cue), a sentence before it
 * (context), a word box for the section (box), or nothing (open cloze).
 */
export type GrammarGapMode = 'cue' | 'context' | 'box' | 'open'

/** One "___" gap. */
export interface GrammarGapExercise {
  context?: string
  cue?: string
  sentence: string
  answers: string[]
}

/** Word order: the sentence's words are shuffled, with one extra word that doesn't belong at B1+. */
export interface GrammarOrderExercise {
  context?: string
  /** The correct sentence, final punctuation included. */
  answer: string
  /** Other correct word orders of the same words, if any. */
  alternatives?: string[]
  extra?: string
}

/** Rewrite the source sentence (e.g. active → passive). */
export interface GrammarRewriteExercise {
  source: string
  /** Optional hint shown in brackets, e.g. a word to use or how to start. */
  cue?: string
  answers: string[]
}

/** Answer the question with a full sentence built from the cue. */
export interface GrammarRespondExercise {
  question: string
  cue: string
  answers: string[]
}

/** Key word transformation: complete the second sentence with 2–5 words, the key word included. */
export interface GrammarKeywordExercise {
  first: string
  keyword: string
  second: string
  answers: string[]
}

/** Error correction: one mistake in the sentence. */
export interface GrammarCorrectExercise {
  sentence: string
  /** The wrong words as they stand in the sentence. */
  wrong: string
  /** What can stand in their place. */
  answers: string[]
  explain: string
}

export type GrammarExerciseSection =
  | { kind: 'match'; items: GrammarMatchExercise[] }
  | { kind: 'choose'; items: GrammarChooseExercise[] }
  | { kind: 'spot'; items: GrammarSpotExercise[] }
  /**
   * `extra`: the word box's one word that fits no gap. `words`: a closed set of words
   * instead (this, that, these, those), each of which may be used again: the box, or named in
   * the instruction where the learner types.
   */
  | { kind: 'gap'; mode: GrammarGapMode; extra?: string; words?: string[]; items: GrammarGapExercise[] }
  | { kind: 'order'; items: GrammarOrderExercise[] }
  /** `instruction`: what to do with the sentences, in the explanation language. */
  | { kind: 'rewrite'; instruction?: string; items: GrammarRewriteExercise[] }
  | { kind: 'respond'; items: GrammarRespondExercise[] }
  | { kind: 'keyword'; items: GrammarKeywordExercise[] }
  | { kind: 'correct'; items: GrammarCorrectExercise[] }

export type GrammarExerciseKind = GrammarExerciseSection['kind']

/**
 * Grammar Coach written practice for one grammar point: recognise → practise the form → use
 * it. The app picks the kinds (api/_lib/grammarExercises/plan.ts); cached like GrammarLesson.
 */
export interface GrammarExerciseSet {
  sections: GrammarExerciseSection[]
}

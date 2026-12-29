// Grammar Coach written practice: which three exercise kinds a lesson gets, and the level
// limits its sentences follow. The app decides this, never the model, so every sheet is
// consistent (recognise → practise the form → use it) while the kinds vary with the topic
// and level. Pure data and functions; the prompt is in ./prompt.ts.
import { grammarCurriculum, type CefrLevel, type GrammarItem } from '../../../src/data/grammarCurriculum.js'
import type { GrammarExerciseKind, GrammarGapMode } from '../../../src/lib/types.js'

export interface Stage {
  kind: GrammarExerciseKind
  /** Gap fills only: what the learner gets besides the sentence. */
  gap?: GrammarGapMode
  /** Word order only: one extra tile that doesn't belong. */
  extra?: boolean
  /** What the section is about in this lesson, where the general rules aren't enough. */
  focus?: string
}
export type Plan = [Stage, Stage, Stage]

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const atLeast = (level: CefrLevel, min: CefrLevel) => LEVELS.indexOf(level) >= LEVELS.indexOf(min)

const S = (kind: GrammarExerciseKind, more: Partial<Stage> = {}): Stage => ({ kind, ...more })

/** Grammar points where word order IS the point: the only ones that get tile ordering. */
const WORD_ORDER_POINTS = new Set([
  'a1-question-word-order', 'b2-complex-questions', 'b2-negative-questions', 'c2-question-forms',
  'a2-adverbs-of-frequency', 'a2-adverbs-of-manner', 'b2-adverbs-position', 'b2-even-hardly', 'b2-adjective-order',
  'b2-inversion-not-only', 'c2-emphasis-inversion', 'c1-unreal-conditionals', 'b2-cleft-sentences', 'c2-cleft-advanced', 'c2-heads-and-tails',
])

/** The three stages for one lesson. Lesson overrides first, then reviews / reported speech, then category × level. */
export function planFor(item: GrammarItem, level: CefrLevel): Plan {
  const plan = basePlan(item, level)
  const focus = FOCUS[item.id] ?? {}
  return plan.map((s) => (focus[s.kind] ? { ...s, focus: focus[s.kind] } : s)) as Plan
}

/** Articles, A2 and B1: only mistakes that are wrong in any situation. */
const ARTICLES: Partial<Record<GrammarExerciseKind, string>> = {
  gap: 'the gap is always a, an or the — never empty — and the sentence rules out the other two: a / an before a job or a first mention ("My mother is ___ doctor."), the for the only one or a thing already named ("I bought a book. ___ book is great."). Mix all three.',
  correct: 'the mistake is wrong in EVERY situation: a for an or an for a, a missing article before a job ("She is dentist."), the with a general plural or abstract noun ("The happiness is important in life."), the before a town or a name ("the London"). Never a against the where both make sense ("They adopted a cat"). "explain" is about exactly that mistake.',
}

/** What each section of a lesson is about, where the generic kind spec isn't enough. */
const FOCUS: Record<string, Partial<Record<GrammarExerciseKind, string>>> = {
  'a1-subject-pronouns': {
    match: 'left: a person or thing ("Tom", "Anna", "Peter and I", "the books"); right: the subject pronoun that stands for it ("he"). Each pronoun on the right only once.',
    gap: 'the context names a person or thing ("This is Peter."); the gap is the subject pronoun that stands for it in the next sentence ("___ is a teacher." → He).',
    respond: 'the question asks about a named person or thing ("Is Anna at home? (yes)"); the answer uses the subject pronoun instead of the name ("Yes, she is at home.").',
  },
  'a1-demonstratives': {
    choose: 'every sentence says "here" (this / these) or "over there" (that / those), so near or far is clear, and the noun shows one or more ("___ apples here are green." [These | This]; "___ car over there is blue." [That | This]).',
    gap: 'the gap is this, that, these or those. Every sentence says "here" (this / these) or "over there" (that / those), and the noun shows one or more ("___ chairs over there are old." → Those). Use all four words.',
    rewrite: 'the source is about ONE thing and says "here" or "over there"; the cue is a number; the learner makes it plural ("This is a pen here. (three)" → "These are three pens here."; "That is a dog over there. (two)" → "Those are two dogs over there."). Only regular plurals with -s.',
  },
  'a1-possessive-adjectives': {
    match: 'left: a short sentence naming the owner, with no possessive in it ("This is Tom."); right: a sentence about something of theirs that starts with the possessive ("His bag is red."). Each possessive (my, your, his, her, its, our, their) on the right only once.',
    gap: 'the context names the owner with NO possessive in it ("This is Anna."); the gapped sentence is about something of theirs ("___ bag is blue." → Her).',
    respond: 'the question asks whose something is or asks about the learner\'s or someone else\'s things ("Is this your phone? (yes)", "Is this Peter\'s pen? (yes)"); the answer uses a possessive adjective ("Yes, it is my phone.", "Yes, it is his pen.").',
  },
  'a1-plural-nouns': {
    match: 'left: a singular noun with a / an or one ("a baby"); right: its plural with a number ("three babies"). Mix regular -s, -es, -ies and irregular plurals (child, man, woman, foot, tooth, person, mouse).',
    gap: 'the cue is the singular noun; the sentence shows that a plural is needed with a number or these / those ("These ___ (box) are heavy." → boxes).',
    rewrite: 'the source is a singular sentence ("This is my book."); the learner makes it plural ("These are my books."). Cue "".',
  },
  'a1-be-verb': { gap: 'the cue is "be" or "not / be"; the subject decides the form ("They ___ at school. (be)" → are). Mix I, he / she / it, you / we / they and names.' },
  'a1-have-got': { gap: 'the cue is "have got" or "not / have got"; most subjects are he, she, it or a name, so the form really changes ("Tom ___ a bike. (have got)" → has got).' },
  'a1-there-is-are': { gap: 'the sentence starts with "There"; the cue is "be" or "not / be"; the noun after the gap decides the form ("There ___ two books on the table. (be)" → are).' },
  'a2-there-was-were': { gap: 'the sentence starts with "There" and has a past time word; the cue is "be" or "not / be"; the noun decides the form ("There ___ many people at the party yesterday. (be)" → were).' },
  'a2-countable-uncountable': { gap: 'the cue lists 2–3 of the lesson\'s words, e.g. "much / many", "some / any"; exactly one is right in the sentence.' },
  'a2-articles': ARTICLES,
  'b1-articles': ARTICLES,
  'b1-phrasal-verbs': {
    match: 'left: a sentence with an ordinary verb ("They cancelled the match."); right: the same meaning with a phrasal verb and a pronoun ("They called it off."). Every pair has a different phrasal verb with a clearly different meaning.',
    gap: 'the box words are phrasal verbs in the base form and go in exactly as written, so each gap follows can, must, please, to, will or didn\'t ("Can you ___ the children while I work?" → look after) — never a gap that needs -s or -ed.',
    rewrite: 'the source already has the phrasal verb with a noun object ("John turned on the television."); the cue is the pronoun (it / them); the learner replaces the noun with it ("John turned it on."). Never a source that needs a different verb. Include one or two inseparable verbs ("She looks after the dog." (it) → "She looks after it.").',
  },
  'b2-word-formation': {
    match: 'left: a base word in capitals ("ACT"); right: a short phrase with a word built from it by a prefix, a suffix or compounding ("an active member"). Each affix only once.',
    gap: 'the cue is the base word (Cambridge style, "The ___ of the new bridge took two years. (CONSTRUCT)" → construction); the answer is a DIFFERENT word built from it with a prefix and / or suffix (never the cue unchanged, never only an inflection like -s or -ed); exactly one word class fits the gap.',
    correct: 'the mistake is one real word of the family used in the wrong word class ("We enjoyed the beautiful of the lake." → beauty; "He spoke very confident." → confidently) or the wrong negative prefix ("unpossible" → impossible); "wrong" is that one word. Without the mistake the sentence is natural and could be in a newspaper.',
  },
  'b2-mixed-conditionals': {
    match: 'left: one half of a sentence; right: the half that completes it. Mix conditions with unless, as long as and provided that with mixed conditionals ("If I had slept better," → "I wouldn\'t be so tired now.").',
    gap: 'the cue is a verb; the learner puts it in the form a mixed conditional needs, and a time word shows which ("If I ___ the job last year, I would be in London now. (take)" → had taken; "If she were more careful, she ___ the vase yesterday. (not / break)" → would not have broken). Never a choice between if, as long as and provided that: several fit.',
    keyword: 'the key word is UNLESS, LONG, PROVIDED, or HAD / WOULD for a mixed conditional.',
  },
  'c1-perfect-forms': {
    choose: 'the options are different perfect tenses; a time phrase leaves only one possible. Never offer the simple and the continuous form of the same tense together when both fit ("has lived" / "has been living").',
    gap: 'mix present, past and future perfect, simple and continuous. Where the simple and the continuous form both fit ("I ___ here since 2015. (work)"), list both in "answers".',
    keyword: 'the gap always holds a present, past or future perfect form, and "second" has the time phrase that asks for it: "We moved here ten years ago." · BEEN · "We ___ here for ten years." → have been living; "The film began before we arrived." · ALREADY · "The film ___ when we arrived." → had already begun; "She will finish the book before Friday." · HAVE · "By Friday she ___ the book." → will have finished. No conditionals, no "would have", no inversion.',
  },
  'c1-unreal-conditionals': {
    spot: 'three versions of one conditional sentence: the correct inversion / if it weren\'t for / were to form and two typical mistakes ("Had I knew", "If it wasn\'t for…" is NOT a mistake — never use a correct variant as a wrong option). A wrong option breaks the FORM of the structure ("Were he resign", "Had she arrive", "If it weren\'t his help"); never only move the sentence to another time or mix the times ("If it weren\'t for his help, I would fail" is correct too).',
    order: 'full sentences with both halves and inversion, never a question ("Had I known about the delay, I would have taken a taxi.", "Were the price to rise, we would cancel the order."); the extra word is "if" or "did".',
    rewrite: 'the source is an if-sentence; the learner rewrites it with inversion or "but for / if it weren\'t for"; the cue gives the start ("Had…", "Were…", "If it weren\'t…").',
  },
  'a1-prepositions-time-place': {
    respond: 'When / Where questions; the cue is a time or place ("When is your birthday? (May)" → "It is in May."). Only one preposition can be right for each cue.',
  },
}

function basePlan(item: GrammarItem, level: CefrLevel): Plan {
  const hi = atLeast(level, 'B2')
  const mid = atLeast(level, 'B1')
  const use = (fallback: Stage): Stage => (hi ? S('keyword') : fallback)

  if (WORD_ORDER_POINTS.has(item.id)) {
    return [mid ? S('spot') : S('choose'), S('order', { extra: mid }), mid ? S('rewrite') : S('respond')]
  }
  if (item.review) return [S('choose'), S('gap', { gap: 'cue' }), mid ? S('correct') : S('rewrite')]
  if (item.reported) {
    if (item.reported.kinds.includes('commands')) return [S('match'), S('gap', { gap: 'context' }), S('rewrite')]
    return [S('spot'), S('gap', { gap: 'context' }), S('rewrite')]
  }

  switch (item.category) {
    case 'tense_aspect':
      return [S('choose'), S('gap', { gap: 'cue' }), use(S('rewrite'))]
    case 'basic_structures':
      // A word box needs five different words; am / is / are or there is / are don't have them.
      return [S('choose'), S('gap', { gap: item.id === 'a1-imperatives' ? 'box' : 'cue' }), S('respond')]
    case 'pronouns_determiners':
      // Matching or answering can't show near and far, and "It's a dog." answers "What is that?" as well.
      if (item.id === 'a1-demonstratives') return [S('choose'), S('gap', { gap: 'open' }), S('rewrite')]
      if (!mid) return [S('match'), S('gap', { gap: item.id === 'a2-some-any-compounds' ? 'box' : 'context' }), S('respond')]
      return [S('spot'), S('gap', { gap: 'open' }), S('correct')]
    case 'nouns_quantifiers':
      if (item.id === 'a1-plural-nouns') return [S('match'), S('gap', { gap: 'cue' }), S('rewrite')]
      if (item.id === 'a1-possessive-s') return [S('match'), S('gap', { gap: 'context' }), S('respond')]
      if (!mid) return [S('choose'), S('gap', { gap: 'cue' }), S('respond')]
      return [S('choose'), S('gap', { gap: 'open' }), S('correct')]
    case 'modals':
      if (!mid) return [S('match'), S('gap', { gap: 'cue' }), S('respond')]
      return [hi ? S('spot') : S('choose'), S('gap', { gap: 'cue' }), use(S('rewrite'))]
    case 'question_formation':
      return [S('match'), S('gap', { gap: hi ? 'open' : 'cue' }), S('correct')]
    case 'prepositions':
      if (!mid) return [S('choose'), S('gap', { gap: 'open' }), S('respond')]
      return [S('match'), S('gap', { gap: 'open' }), S('correct')]
    case 'adverbs_adjectives':
      return [hi ? S('spot') : S('choose'), S('gap', { gap: 'cue' }), hi ? S('correct') : S('rewrite')]
    case 'articles':
      return [S('choose'), S('gap', { gap: 'open' }), S('correct')]
    case 'comparatives':
      if (!mid) return [S('match'), S('gap', { gap: 'cue' }), S('respond')]
      return [S('choose'), S('gap', { gap: 'cue' }), use(S('rewrite'))]
    case 'verb_patterns':
      if (!mid) return [S('choose'), S('gap', { gap: 'cue' }), S('respond')]
      return [hi ? S('spot') : S('choose'), S('gap', { gap: 'cue' }), use(S('rewrite'))]
    case 'relative_clauses':
      return [S('choose'), S('gap', { gap: 'open' }), S('rewrite')]
    case 'conditionals':
      return [S('match'), S('gap', { gap: 'cue' }), use(S('rewrite'))]
    case 'passive_voice':
      return [hi ? S('spot') : S('choose'), S('gap', { gap: 'cue' }), use(S('rewrite'))]
    case 'auxiliary_verbs':
      if (!hi) return [S('match'), S('gap', { gap: 'context' }), S('respond')]
      return [S('spot'), S('gap', { gap: 'open' }), S('correct')]
    case 'phrasal_verbs':
      return [S('match'), S('gap', { gap: 'box' }), S('rewrite')]
    case 'linking_cohesion':
      return [S('match'), S('gap', { gap: hi ? 'open' : 'box' }), S('rewrite')]
    case 'emphasis_structures':
      return [S('spot'), S('order', { extra: true }), S('rewrite')]
    case 'word_formation':
      return [S('match'), S('gap', { gap: 'cue' }), S('correct')]
    default:
      return [S('choose'), S('gap', { gap: 'cue' }), S('rewrite')]
  }
}

// --- Level settings -------------------------------------------------------------------------

export const MAX_WORDS: Record<CefrLevel, number> = { A1: 8, A2: 10, B1: 14, B2: 16, C1: 20, C2: 20 }
export const OPTIONS: Record<CefrLevel, number> = { A1: 2, A2: 3, B1: 3, B2: 3, C1: 3, C2: 3 }
export const VOCAB: Record<CefrLevel, string> = {
  A1: 'only very common everyday words (family, home, food, school, work, hobbies, days, colours, numbers)',
  A2: 'common everyday words and familiar situations (shopping, travel, free time, work, health)',
  B1: 'everyday and familiar work, study and travel vocabulary',
  B2: 'a wide range of general vocabulary, including abstract topics',
  C1: 'rich, precise vocabulary, including idiomatic and formal language',
  C2: 'rich, precise vocabulary, including idiomatic and formal language',
}

/** A1–A2 lessons that unlock a verb form for the sentences around the target point. */
const VERB_FORMS: Record<string, string> = {
  'a1-be-verb': 'am / is / are',
  'a1-have-got': 'have got / has got',
  'a1-imperatives': 'imperatives (Sit down. Don\'t run.)',
  'a1-can-cant': 'can / can\'t + verb',
  'a1-present-simple': 'present simple (I work, she works, do you work?)',
  'a1-there-is-are': 'there is / there are',
  'a1-present-continuous': 'present continuous',
  'a1-past-simple-be': 'was / were',
  'a2-past-simple-regular': 'past simple of regular verbs',
  'a2-past-simple-irregular': 'past simple of irregular verbs',
  'a2-there-was-were': 'there was / there were',
  'a2-verb-ing-to': 'like / love / hate + -ing, want / would like + to',
  'a2-be-going-to': 'be going to',
  'a2-will-future': 'will',
  'a2-have-to-must': 'have to / must',
  'a2-should': 'should',
  'a2-past-continuous': 'past continuous',
  'a2-present-perfect': 'present perfect',
}

/** Whether my, your, his… are still ahead of the learner: the first A1 lessons. */
export function beforePossessives(item: GrammarItem, level: CefrLevel): boolean {
  return level === 'A1' && !pointsUpTo(item, level).includes('a1-possessive-adjectives')
}

/** Curriculum ids of every point up to and including this one. */
function pointsUpTo(item: GrammarItem, level: CefrLevel): string[] {
  return grammarCurriculum.flatMap((g) =>
    g.items
      .filter((i) => LEVELS.indexOf(g.level) < LEVELS.indexOf(level) || (g.level === level && i.order <= item.order))
      .map((i) => i.id),
  )
}

/**
 * At A1–A2 the concrete verb forms the sentences may use (the point's own included), null
 * above: "only known grammar" alone let present simple and future forms slip into the first
 * A1 sheets.
 */
export function allowedVerbForms(item: GrammarItem, level: CefrLevel): string[] | null {
  if (atLeast(level, 'B1')) return null
  return pointsUpTo(item, level).map((id) => VERB_FORMS[id]).filter(Boolean)
}

/** Verb forms that are easy to recognise in a sentence, with the lesson that first teaches each. */
const FORM_PATTERNS: { from: string; pattern: RegExp }[] = [
  { from: 'a1-have-got', pattern: /\b(have|has|haven't|hasn't) (not )?got\b/i },
  { from: 'a1-can-cant', pattern: /\b(can|can't|cannot)\b/i },
  { from: 'a1-present-simple', pattern: /\b(does|doesn't|don't (you|we|they)|do (you|we|they|i))\b/i },
  { from: 'a1-present-continuous', pattern: /\b(am|is|are|isn't|aren't|'m|'re) (not )?(?!going\b)(?!(?:king|ring|thing|string|spring|morning|evening|interesting|boring|exciting|amazing|nothing|something|everything|anything|building|wedding|ceiling|living|dining|swimming|shopping|parking|meeting|charming|missing|willing|sibling|sterling)\b)[a-z]{2,}ing\b/i },
  { from: 'a1-past-simple-be', pattern: /\b(was|were|wasn't|weren't)\b/i },
  { from: 'a2-past-simple-regular', pattern: /\b(did|didn't)\b/i },
  { from: 'a2-be-going-to', pattern: /\b(am|is|are|isn't|aren't|'m|'re|'s) (not )?going to (?!(?:the|a|an|my|your|his|her|our|their|school|work|bed|london|paris|budapest)\b)[a-z]+\b/i },
  { from: 'a2-will-future', pattern: /\b(will|won't)\b|\b(i|you|he|she|it|we|they)'ll\b/i },
  { from: 'a2-have-to-must', pattern: /\b(must|mustn't|(have|has) to)\b/i },
  { from: 'a2-should', pattern: /\b(should|shouldn't)\b/i },
]

/** The first verb form in the text that this lesson's learner hasn't met yet, or null. Certain cases only. */
export function forbiddenForm(text: string, item: GrammarItem, level: CefrLevel): string | null {
  if (atLeast(level, 'B1')) return null
  const known = new Set(pointsUpTo(item, level))
  for (const { from, pattern } of FORM_PATTERNS) {
    const hit = known.has(from) ? null : text.replace(/[‘’]/g, "'").match(pattern)
    if (hit) return hit[0]
  }
  return null
}

/** Grammar the learner has met before this point, for the prompt. */
export function knownGrammar(item: GrammarItem, level: CefrLevel): string {
  const group = grammarCurriculum.find((g) => g.level === level)!
  const earlier = group.items.filter((i) => i.order < item.order && !i.review).map((i) => i.title)
  const below = LEVELS.slice(0, LEVELS.indexOf(level))
  const base = below.length ? `everything up to ${below[below.length - 1]}` : ''
  const parts = [base, earlier.length ? `these ${level} points: ${earlier.join('; ')}` : ''].filter(Boolean)
  if (!parts.length) return 'nothing yet: this is the very first grammar point, so apart from it use only the simplest sentences (I am…, It is…, nouns and adjectives).'
  return parts.join(', and ') + '.'
}

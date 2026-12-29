// Grammar Coach written practice: turns the model's reply into playable items. Every item is
// rebuilt field by field and must pass the checks a program can be certain about; one that
// fails is dropped (the prompt asks for spares), so a faulty item never reaches a learner.
import type { CefrLevel, GrammarItem } from '../../../src/data/grammarCurriculum.js'
import type {
  GrammarChooseExercise,
  GrammarCorrectExercise,
  GrammarExerciseSection,
  GrammarExerciseSet,
  GrammarGapExercise,
  GrammarKeywordExercise,
  GrammarMatchExercise,
  GrammarOrderExercise,
  GrammarRespondExercise,
  GrammarRewriteExercise,
  GrammarSpotExercise,
} from '../../../src/lib/types.js'
import {
  bareCue,
  containsWords,
  correctedSentence,
  cueGivesAnswer,
  doublesAtGap,
  doublesBeforeGap,
  EXERCISES_PER_TYPE,
  fillGap,
  finalPunctuation,
  GAP,
  gapParts,
  ignoresCue,
  isClauseGap,
  isDeicticGap,
  matchesAnswer,
  MIN_EXERCISES_PER_TYPE,
  missingWords,
  normalizeAnswer,
  repeatsOwner,
  respondAnswers,
  sameWords,
  sentenceTiles,
  whetherVariant,
  wordIndex,
} from '../../../src/lib/grammarExercises.js'
import { beforePossessives, forbiddenForm, MAX_WORDS, type Plan, type Stage } from './plan.js'

/** Sentences may run this many words over the prompt's limit before they count as too long. */
const LENGTH_SLACK = 4

type Raw = Record<string, unknown>
export type ExerciseItem =
  | GrammarMatchExercise
  | GrammarChooseExercise
  | GrammarSpotExercise
  | GrammarGapExercise
  | GrammarOrderExercise
  | GrammarRewriteExercise
  | GrammarRespondExercise
  | GrammarKeywordExercise
  | GrammarCorrectExercise

export interface LessonContext {
  item: GrammarItem
  level: CefrLevel
}

/** One section's good items so far. In choose and spot items the right option is still first. */
export interface SectionDraft {
  stage: Stage
  instruction?: string
  extra?: string
  items: ExerciseItem[]
}

function fail(reason: string): never {
  throw new Error(reason)
}

/** A required, trimmed text field. */
function text(raw: Raw, field: string): string {
  const v = raw[field]
  return typeof v === 'string' && v.trim() ? v.trim() : fail(`missing ${field}`)
}

/** "A / B" written as one answer: each version on its own. */
function splitVersions(value: string): string[] {
  return value.split(/\s+\/\s+/).map((v) => v.trim()).filter(Boolean)
}

function answersOf(raw: Raw): string[] {
  const list = (Array.isArray(raw.answers) ? raw.answers : [raw.answers]).filter((a): a is string => typeof a === 'string')
  const answers = [...new Set(list.flatMap(splitVersions))]
  return answers.length ? answers : fail('no answers')
}

/** The gapped sentence, with exactly one gap. */
function gapped(value: string): string {
  const sentence = value.replace(/_{2,}/g, GAP)
  return sentence.split(GAP).length === 2 ? sentence : fail('needs exactly one gap')
}

/** Options with the right one first, all of them different answers. */
function optionsOf(raw: Raw, min: number): string[] {
  const options = Array.isArray(raw.options) ? raw.options.filter((o): o is string => typeof o === 'string' && !!o.trim()).map((o) => o.trim()) : []
  if (options.length < min || options.length > 4) fail('wrong number of options')
  // "isn't" next to "is not" would be two right answers.
  if (options.some((o, i) => options.some((other, j) => j > i && matchesAnswer(o, [other])))) fail('two options are the same')
  // "If I was" next to "If I were", "if it wasn't for" next to "if it weren't for": both are used.
  const wereAsWas = (o: string) => normalizeAnswer(o).replace(/\b(if (?:i|he|she|it)) were(n't)?\b/g, (_, start, not) => `${start} was${not ?? ''}`)
  if (options.slice(1).some((o) => wereAsWas(o) === wereAsWas(options[0]))) fail('was and were are both right after if')
  return options
}

/** Reported speech items show the direct speech, in quotation marks and without a gap. */
function directSpeech(raw: Raw): string {
  const context = text(raw, 'context')
  return /['"‘’“”]/.test(context) && !/_{2,}/.test(context) ? context : fail('context is not the direct speech')
}

const REPORTING_VERB = String.raw`(said|says|told|tells|asked|asks|wanted to know|wondered|reminded|warned|advised)`

/**
 * A reported answer that starts with a pronoun where the source names the speaker ("He said…"
 * for "Mike said, '…'") gets the named version first: the one shown as the model answer.
 */
function speakerFirst(source: string, answers: string[]): string[] {
  const speaker = source.match(new RegExp(`^(.+?)\\s+${REPORTING_VERB}\\b`, 'i'))?.[1]
  if (!speaker || /^(i|you|he|she|it|we|they)$/i.test(speaker)) return answers
  const named = answers.flatMap((a) => {
    const m = a.match(new RegExp(`^(he|she|they)\\s+(?=${REPORTING_VERB}\\b)`, 'i'))
    return m ? [speaker + ' ' + a.slice(m[0].length)] : []
  })
  return [...new Set([...named, ...answers])]
}

const PREPOSITIONS = new Set('in on at to from under behind between into onto next near up down over above below off out during after before since about around past through across along'.split(' '))

/** "Has she has got a cat?", "Are they are at school?": statement order left after a fronted verb. */
const DOUBLE_VERB = /(?:^|[.,;:?!]\s+|\b(?:what|where|when|why|who|how|which)\s+)(?:am|is|are|was|were|has|have|do|does|did|can|will|would)\s+(?:i|you|he|she|it|we|they)\s+(?:am|is|are|was|were|has)\b/i

/** "She was had been studying", "They hadn't had finished": a correction that leaves half the mistake behind. */
const BROKEN_CHAIN = /\b(?:am|is|are|was|were)\s+(?:had|has|have)\s+been\b|\b(?:have|has|had)\s+(?:is|are|was|were)\b|\b(?:hadn't|had not|hasn't|haven't)\s+had\s+\w+ed\b/i

/** "He pick up the documents": a base form where a statement needs -s or the past. */
const NO_ENDING = /^(?:he|she|it)\s+(?:look|pick|call|turn|take|get|go|give|find|make|work|play|like|want|need|live|come|bring|carry|break|fill|switch|try|have|do|be|know|think|say|see|eat|drink|write|speak|start|stop|use|help|love|study|watch|wear|sell|buy|pay|meet|run|grow|wake|clean|open|close|visit|wait)\b/i

/** One item of a section, rebuilt and checked; throws with the reason when it can't be used. */
export function buildItem(stage: Stage, raw: Raw, lesson: LessonContext): ExerciseItem {
  const item = shapeItem(stage, raw, lesson)
  const texts = correctTexts(stage.kind, item)
  for (const t of texts) {
    if (/\b(do|does|did|don't|doesn't|didn't)\s+(?:[\w']+\s+){0,3}ha(?:ve|s) got\b/i.test(t)) fail('do / does with have got')
    if (DOUBLE_VERB.test(t)) fail('two finite verbs in a question')
    if (BROKEN_CHAIN.test(t)) fail('two auxiliaries that can\'t stand together')
    if (NO_ENDING.test(t)) fail('verb without its ending after he / she / it')
    if (/\b(already|yet|just|ever|never|still|always|also)\b.*\b\1\b/i.test(t)) fail('the same adverb twice')
    if (beforePossessives(lesson.item, lesson.level) && /\b(my|your|his|her|its|our|their)\b/i.test(t)) fail('possessives are not learnt yet')
    const doubled = t.match(/\b([a-z']+)\s+\1\b/i)
    if (doubled && !['had', 'that', 'very', 'so', 'bye'].includes(doubled[1].toLowerCase())) fail(`doubled word "${doubled[1]}"`)
    const early = forbiddenForm(t, lesson.item, lesson.level)
    if (early) fail(`verb form not learnt yet: "${early}"`)
    if (t.split(/\s+/).length > MAX_WORDS[lesson.level] + LENGTH_SLACK) fail('sentence too long for the level')
  }
  const offPoint = lessonFault(lesson.item.id, stage.kind, item)
  if (offPoint) fail(offPoint)
  return item
}

/** What only one lesson's items can get wrong, where it can be told for certain. */
function lessonFault(id: string, kind: Stage['kind'], item: ExerciseItem): string | null {
  if (id === 'a1-demonstratives') {
    const near = (t: string) => (/\bthere\b/i.test(t) ? false : /\bhere\b/i.test(t) ? true : null)
    for (const t of correctTexts(kind, item)) {
      const word = t.match(/\b(this|that|these|those)\b/i)?.[1].toLowerCase()
      if (!word) return 'no this / that / these / those'
      if (near(t) === null) return 'near or far is not clear'
      if (near(t) !== (word === 'this' || word === 'these')) return 'near or far does not fit the word'
    }
  }
  if (id === 'c1-perfect-forms' && kind === 'keyword') {
    const { answers, first, second } = item as GrammarKeywordExercise
    if (/\b(if|unless|would)\b/i.test(`${first} ${second} ${answers.join(' ')}`)) return 'a conditional, not a perfect form'
    if (!answers.every((a) => /^(?:(?:will|had|have|has)\b)/i.test(a) && /\b(have|has|had)\b/i.test(a))) return 'the gap is not a perfect form'
  }
  return null
}

function shapeItem(stage: Stage, raw: Raw, { item: lesson, level }: LessonContext): ExerciseItem {
  const reported = !!lesson.reported
  // A reported question is a statement: "She asked if I was coming." — never "…coming?".
  const reportedEnd = (t: string) => (reported ? t.replace(/\?\s*$/, '.') : t)
  switch (stage.kind) {
    case 'match': {
      const left = text(raw, 'left')
      const right = text(raw, 'right')
      if (normalizeAnswer(left) === normalizeAnswer(right)) fail('both sides are the same')
      return { left, right }
    }
    case 'choose': {
      const sentence = gapped(text(raw, 'sentence'))
      const options = optionsOf(raw, 2)
      if (doublesAtGap(sentence, options[0]) || doublesBeforeGap(sentence, options[0])) fail('the option repeats a word next to the gap')
      return { ...(reported ? { context: directSpeech(raw) } : {}), sentence, options, answer: 0, explain: text(raw, 'explain') }
    }
    case 'spot':
      return { ...(reported ? { context: directSpeech(raw) } : {}), options: optionsOf(raw, 3), answer: 0, explain: text(raw, 'explain') }
    case 'gap':
      return shapeGap(stage, raw, { item: lesson, level })
    case 'order': {
      // Two versions joined with "/" would make one mixed set of tiles: keep the first.
      const versions = splitVersions(text(raw, 'answer'))
      const answer = reportedEnd(versions.length > 1 ? versions[0].replace(/[.!?]+$/, '') + finalPunctuation(versions[versions.length - 1]) : versions[0])
      const tiles = sentenceTiles(answer)
      if (tiles.length < 4 || tiles.length > 14) fail('wrong number of words to order')
      const alternatives = (Array.isArray(raw.alternatives) ? raw.alternatives : [])
        .filter((a): a is string => typeof a === 'string' && !!a.trim())
        .map((a) => reportedEnd(a.trim()))
        .filter((a) => sameWords(a, answer) && normalizeAnswer(a) !== normalizeAnswer(answer))
      const more = alternatives.length ? { alternatives } : {}
      if (!stage.extra) return { answer, ...more }
      const extra = text(raw, 'extra')
      if (/\s/.test(extra)) fail('the extra is more than one word')
      if (tiles.some((t) => t.toLowerCase() === extra.toLowerCase())) fail('the extra word is in the sentence')
      return { answer, ...more, extra }
    }
    case 'rewrite': {
      const source = text(raw, 'source')
      const cue = !reported && typeof raw.cue === 'string' ? bareCue(raw.cue) || undefined : undefined
      const listed = answersOf(raw).map(reportedEnd).filter((a) => !repeatsOwner(a) && !matchesAnswer(a, [source]))
      if (!listed.length) fail('no usable answer')
      return { source, ...(cue ? { cue } : {}), answers: reported ? speakerFirst(source, listed) : listed }
    }
    case 'respond': {
      const question = text(raw, 'question')
      const cue = bareCue(text(raw, 'cue'))
      if (!/\?\s*$/.test(question)) fail('not a question')
      const answers = answersOf(raw).filter((a) => !repeatsOwner(a) && a.split(/\s+/).length > 1 && !matchesAnswer(a, [cue]))
      // Every content word of the model answer must be on the screen (a preposition may be the point itself).
      const missing = answers.length ? missingWords(question, cue, respondAnswers([answers[0]]).slice(-1)[0]).filter((w) => !PREPOSITIONS.has(w)) : ['']
      if (missing.length) fail(`the answer needs words the item does not give: ${missing.join(', ')}`)
      return { question, cue, answers }
    }
    case 'keyword': {
      const keyword = text(raw, 'keyword').toUpperCase()
      const first = text(raw, 'first')
      if (/\s/.test(keyword)) fail('the key word is more than one word')
      const { second, answers: listed } = widenGap(gapped(text(raw, 'second')), keyword, answersOf(raw))
      if (containsWords(second, keyword)) fail('the key word is already in the sentence')
      const answers = listed.filter((a) => {
        const words = a.split(/\s+/).length
        return words >= 2 && words <= 5 && containsWords(a, keyword) && !doublesAtGap(second, a) && !doublesBeforeGap(second, a)
      })
      if (!answers.length) fail(`no answer of 2–5 words with the key word: ${second} / ${keyword} / ${listed.join(' | ')}`)
      if (matchesAnswer(fillGap(second, answers[0]), [first])) fail('nothing is transformed')
      return { first, keyword, second, answers }
    }
    case 'correct': {
      const sentence = text(raw, 'sentence')
      const wrong = text(raw, 'wrong')
      if (wordIndex(sentence, wrong) < 0) fail('the mistake is not in the sentence exactly once')
      const letters = (t: string) => normalizeAnswer(t).replace(/[-\s]/g, '')
      const answers = answersOf(raw).filter((a) => letters(a) !== letters(wrong) && !matchesAnswer(a, [wrong]))
      if (!answers.length) fail('the correction changes nothing')
      if (lesson.category === 'articles' && answers.some((a) => isArticleChoice(wrong, a))) fail('both articles are possible')
      return { sentence, wrong, answers, explain: text(raw, 'explain') }
    }
  }
}

/**
 * Two slips a key word item can be cured of without touching its sentence: the key word left
 * standing next to the gap, and an answer that is the key word alone. The gap takes in the
 * key word, or the word after it.
 */
function widenGap(second: string, keyword: string, answers: string[]): { second: string; answers: string[] } {
  const [before, after] = second.split(GAP)
  const has = (a: string) => containsWords(a, keyword)
  const lastWord = before.match(/(\S+)\s*$/)?.[1]
  if (lastWord && normalizeAnswer(lastWord) === normalizeAnswer(keyword) && !answers.some(has)) {
    return { second: before.replace(/\S+\s*$/, '') + GAP + after, answers: answers.map((a) => `${lastWord} ${a}`) }
  }
  const firstWord = after.match(/^\s*([\w'’-]+)/)
  if (!firstWord) return { second, answers }
  if (normalizeAnswer(firstWord[1]) === normalizeAnswer(keyword) && !answers.some(has)) {
    return { second: before + GAP + after.slice(firstWord[0].length), answers: answers.map((a) => `${a} ${firstWord[1]}`) }
  }
  if (answers.every((a) => normalizeAnswer(a) === normalizeAnswer(keyword))) {
    return { second: before + GAP + after.slice(firstWord[0].length), answers: answers.map((a) => `${a} ${firstWord[1]}`) }
  }
  return { second, answers }
}

/** "has lived" ↔ "has been living": with these verbs and for / since, both are right. */
function perfectTwin(answer: string): string[] {
  const m = answer.match(/^((?:will have|have|has|had)(?: not)?) (?:(lived|worked|studied|taught)|been (living|working|studying|teaching))$/i)
  if (!m) return []
  const done = ['lived', 'worked', 'studied', 'taught']
  const going = ['living', 'working', 'studying', 'teaching']
  return [m[2] ? `${m[1]} been ${going[done.indexOf(m[2].toLowerCase())]}` : `${m[1]} ${done[going.indexOf(m[3].toLowerCase())]}`]
}

function shapeGap(stage: Stage, raw: Raw, { item: lesson }: LessonContext): GrammarGapExercise {
  const mode = stage.gap ?? 'cue'
  const reported = !!lesson.reported
  let sentence = gapped(reported ? text(raw, 'sentence').replace(/\?\s*$/, '.') : text(raw, 'sentence'))
  let cue = ''
  if (mode === 'cue') {
    // "The letters ___ (send) every day.": the app adds the bracket, so it is taken out here.
    const parts = gapParts(sentence, text(raw, 'cue'))
    cue = parts.cue
    sentence = parts.before + GAP + parts.after
  }
  const answers = answersOf(raw).filter((a) => !doublesAtGap(sentence, a) && !doublesBeforeGap(sentence, a))
  if (!answers.length) fail('the answer repeats a word next to the gap')

  if (mode === 'cue') {
    // "are cleaned" as the cue for "are cleaned": a finished form leaves nothing to work out.
    const finished = /^(am|is|are|was|were|has|had|will|would|been|being)\s/i.test(cue) && answers.some((a) => normalizeAnswer(a) === normalizeAnswer(cue))
    if (finished || cueGivesAnswer(sentence, cue, answers)) fail('the cue is the answer')
    if (answers.some((a) => ignoresCue(cue, a))) fail('the answer does not use the cue')
    if (lesson.category === 'word_formation' && answers.some((a) => isInflection(cue, a))) fail('no new word is built from the cue')
    if (lesson.id === 'c1-perfect-forms' && /\b(for|since)\b/i.test(sentence)) answers.push(...answers.flatMap(perfectTwin).filter((a) => !answers.includes(a)))
    // A review mixes the futures, and "will" is hardly ever wrong where "going to" is right.
    const futures = lesson.review ? answers.flatMap((a) => a.match(/^(?:am|is|are) (not )?going to (.+)$/i) ? [a.replace(/^(?:am|is|are) (not )?going to /i, (_, not) => `will ${not ?? ''}`)] : []) : []
    return { cue, sentence, answers: [...new Set([...answers, ...futures])] }
  }
  if (mode === 'context') {
    if (reported) {
      const context = directSpeech(raw)
      if (answers.some(isClauseGap)) fail('the gap holds a whole clause')
      // here → there: only true if reported somewhere else, which the item can't show.
      if (answers.some(isDeicticGap)) fail('the gap holds a time or place word')
      const twins = answers.map(whetherVariant).filter((a): a is string => a !== null)
      return { context, sentence, answers: [...new Set([...answers, ...twins])] }
    }
    const context = text(raw, 'context')
    if (answers.some((a) => containsWords(context, a))) fail('the answer is in the context')
    return { context, sentence, answers }
  }
  if (mode === 'open') {
    const short = answers.filter((a) => a.split(/\s+/).length === 1)
    return { sentence, answers: short.length ? short : fail('an open gap holds one word') }
  }
  return { sentence, answers }
}

/**
 * "a cat" ↔ "the cat", or "the" put before a common noun: which one is right depends on what
 * was said before, which one sentence can't show.
 */
function isArticleChoice(wrong: string, answer: string): boolean {
  const article = (t: string) => t.match(/(?:^|\s)(an?|the)(?=\s|$)/i)?.[1].toLowerCase() ?? ''
  const [before, after] = [article(wrong), article(answer)]
  if (!before) return after === 'the' && !/\bthe\s+[A-Z]/i.test(answer.replace(/\bthe\s+[a-z]/g, ''))
  return after !== '' && (before === 'the') !== (after === 'the')
}

/** The word itself or only its plural, tense or comparison ("SIMPLE" → "simplest"): not a new word. */
function isInflection(base: string, word: string): boolean {
  const [b, w] = [normalizeAnswer(base), normalizeAnswer(word)]
  const stem = b.replace(/[ey]$/, '')
  return w === b || new RegExp(`^${stem}(?:e|y|i)?(?:s|es|ed|d|r|er|st|est)$`).test(w)
}

/** The correct English a learner reads or writes in an item. */
function correctTexts(kind: Stage['kind'], item: ExerciseItem): string[] {
  const list = ((): (string | undefined)[] => {
    switch (kind) {
      case 'match': {
        const i = item as GrammarMatchExercise
        return [i.left, i.right]
      }
      case 'choose': {
        const i = item as GrammarChooseExercise
        return [fillGap(i.sentence, i.options[i.answer]), i.context]
      }
      case 'spot': {
        const i = item as GrammarSpotExercise
        return [i.options[i.answer], i.context]
      }
      case 'gap': {
        const i = item as GrammarGapExercise
        return [...i.answers.map((a) => fillGap(i.sentence, a)), i.context]
      }
      case 'order':
        return [(item as GrammarOrderExercise).answer]
      case 'rewrite': {
        const i = item as GrammarRewriteExercise
        return [...i.answers, i.source]
      }
      case 'respond': {
        const i = item as GrammarRespondExercise
        return [...i.answers, i.question]
      }
      case 'keyword': {
        const i = item as GrammarKeywordExercise
        return [fillGap(i.second, i.answers[0]), i.first]
      }
      case 'correct': {
        const i = item as GrammarCorrectExercise
        return [correctedSentence(i, i.answers[0])]
      }
    }
  })()
  return list.filter((t): t is string => !!t)
}

export function parseJson(raw: string): Raw {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  const parsed: unknown = JSON.parse(start >= 0 && end > start ? raw.slice(start, end + 1) : raw)
  return typeof parsed === 'object' && parsed !== null ? (parsed as Raw) : fail('the reply is not a JSON object')
}

/** Whether a sentence of the item stands word for word in the prompt: models like to hand its examples back. */
function copiesPrompt(item: Raw, promptText: string): boolean {
  const { explain: _explain, ...shown } = item
  return Object.values(shown)
    .flat()
    .some((v) => typeof v === 'string' && v.trim().split(/\s+/).length >= 5 && promptText.includes(v.trim()))
}

/** The reply's sections with their usable items, in the plan's order, and why the others were dropped. */
export function parseExercises(raw: string, plan: Plan, lesson: LessonContext, promptText = ''): { drafts: SectionDraft[]; dropped: string[] } {
  const sections = parseJson(raw).sections
  if (!Array.isArray(sections)) fail('the reply has no sections')
  const dropped: string[] = []
  const drafts = plan.map((stage, s): SectionDraft => {
    const section = (sections as Raw[]).find((x, i) => x?.kind === stage.kind && i === s) ?? (sections as Raw[]).find((x) => x?.kind === stage.kind)
    const items: ExerciseItem[] = []
    for (const [i, entry] of (Array.isArray(section?.items) ? section.items : []).entries()) {
      try {
        if (copiesPrompt((entry ?? {}) as Raw, promptText)) fail('copied from the prompt\'s examples')
        items.push(buildItem(stage, (entry ?? {}) as Raw, lesson))
      } catch (err) {
        dropped.push(`${s + 1}.${i + 1} ${stage.kind}: ${(err as Error).message}`)
      }
    }
    const line = (field: string) => (typeof section?.[field] === 'string' && section[field].trim() ? section[field].trim() : undefined)
    return { stage, instruction: stage.kind === 'rewrite' ? line('instruction') : undefined, extra: stage.gap === 'box' ? line('extra') : undefined, items }
  })
  return { drafts, dropped }
}

/** The items as the checker sees them, each with its "id" ("2.3" = section 2, item 3). */
export function sheetForCheck(drafts: SectionDraft[]): string {
  const sections = drafts.map((d, s) => ({
    section: s + 1,
    kind: d.stage.gap ? `gap (${d.stage.gap})` : d.stage.kind,
    ...(d.stage.gap === 'box' && d.extra ? { extraWordInBox: d.extra } : {}),
    items: d.items.map((item, i) => {
      const { answer, ...rest } = item as ExerciseItem & { answer?: unknown }
      // The finished sentence, filled in by code: what the learner is told is right.
      const result = ['choose', 'gap', 'keyword', 'correct'].includes(d.stage.kind) ? { result: correctTexts(d.stage.kind, item)[0] } : {}
      return { id: `${s + 1}.${i + 1}`, ...rest, ...(typeof answer === 'string' ? { answer } : {}), ...result }
    }),
  }))
  return JSON.stringify({ sections })
}

/** The checker's entries, also when it sends one object per line instead of the asked-for list. */
function checkEntries(raw: string): Raw[] {
  try {
    const { items } = parseJson(raw)
    if (Array.isArray(items)) return items as Raw[]
  } catch {
    // Not one JSON object: read it line by line.
  }
  const entries = raw.split('\n').flatMap((line): Raw[] => {
    try {
      const entry = parseJson(line.trim().replace(/,$/, ''))
      return entry.id ? [entry] : []
    } catch {
      return []
    }
  })
  return entries.length ? entries : fail('the check has no items')
}

/** Applies the checker's verdicts: dropped items go, repaired ones must pass the code checks again. */
export function applyCheck(raw: string, drafts: SectionDraft[], lesson: LessonContext): { drafts: SectionDraft[]; dropped: string[] } {
  const verdicts = new Map(checkEntries(raw).map((e) => [String(e?.id), e]))
  const dropped: string[] = []
  const checked = drafts.map((d, s): SectionDraft => ({
    ...d,
    items: d.items.flatMap((item, i) => {
      const id = `${s + 1}.${i + 1}`
      const v = verdicts.get(id)
      if (!v || v.verdict === 'ok') return [item]
      if (v.verdict === 'fix' && typeof v.fixed === 'object' && v.fixed !== null) {
        try {
          return [buildItem(d.stage, { ...item, ...(v.fixed as Raw) }, lesson)]
        } catch {
          // The repair is no better: drop the item.
        }
      }
      dropped.push(`${id} ${d.stage.kind}: checker: ${String(v.problem ?? '')}`)
      return []
    }),
  }))
  return { drafts: checked, dropped }
}

const key = (t: string) => normalizeAnswer(t)

/**
 * Good items collected over one or more attempts, without repeats: no sentence twice on the
 * sheet, no right part (match) or box answer that would fit two places.
 */
export class ExercisePool {
  private sections: SectionDraft[]
  private seen = new Set<string>()

  constructor(plan: Plan) {
    this.sections = plan.map((stage) => ({ stage, items: [] }))
  }

  add(drafts: SectionDraft[]): void {
    drafts.forEach((d, s) => {
      const section = this.sections[s]
      section.instruction ??= d.instruction
      section.extra ??= d.extra
      for (const item of d.items) {
        const main = key(correctTexts(d.stage.kind, item)[0])
        const taken = d.stage.kind === 'match' ? this.clashesInMatch(section, item as GrammarMatchExercise) : this.seen.has(main) || this.clashesInBox(section, item)
        if (taken) continue
        section.items.push(item)
        this.seen.add(main)
      }
    })
  }

  private clashesInMatch(section: SectionDraft, item: GrammarMatchExercise): boolean {
    return (section.items as GrammarMatchExercise[]).some((other) => key(other.left) === key(item.left) || key(other.right) === key(item.right))
  }

  private clashesInBox(section: SectionDraft, item: ExerciseItem): boolean {
    if (section.stage.gap !== 'box') return false
    const { answers } = item as GrammarGapExercise
    return (section.items as GrammarGapExercise[]).some((other) => matchesAnswer(answers[0], other.answers) || matchesAnswer(other.answers[0], answers))
  }

  /** Every section has all its items. */
  get full(): boolean {
    return this.sections.every((s) => s.items.length >= EXERCISES_PER_TYPE)
  }

  /** The finished set, options shuffled; null when a section has fewer than `min` items. */
  toSet(min = MIN_EXERCISES_PER_TYPE): GrammarExerciseSet | null {
    if (this.sections.some((s) => s.items.length < min)) return null
    return { sections: this.sections.map(finishSection) }
  }
}

function finishSection({ stage, instruction, extra, items }: SectionDraft): GrammarExerciseSection {
  const kept = items.slice(0, EXERCISES_PER_TYPE)
  switch (stage.kind) {
    case 'choose':
      return { kind: 'choose', items: (kept as GrammarChooseExercise[]).map(shuffleOptions) }
    case 'spot':
      return { kind: 'spot', items: (kept as GrammarSpotExercise[]).map(shuffleOptions) }
    case 'gap': {
      const gaps = kept as GrammarGapExercise[]
      const spare = extra && !gaps.some((g) => matchesAnswer(extra, g.answers)) ? { extra } : {}
      return { kind: 'gap', mode: stage.gap ?? 'cue', ...spare, items: gaps }
    }
    case 'rewrite':
      return { kind: 'rewrite', ...(instruction ? { instruction } : {}), items: kept as GrammarRewriteExercise[] }
    default:
      return { kind: stage.kind, items: kept } as GrammarExerciseSection
  }
}

function shuffleOptions<T extends { options: string[]; answer: number }>(item: T): T {
  const right = item.options[item.answer]
  const options = [...item.options]
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return { ...item, options, answer: options.indexOf(right) }
}

/** A set in today's shape: sets saved before the three-stage sheets had order / form / transform. */
export function upgradeSet(content: unknown): GrammarExerciseSet | null {
  const c = content as Raw | null
  if (Array.isArray(c?.sections)) return c as unknown as GrammarExerciseSet
  if (!Array.isArray(c?.order) || !Array.isArray(c.form) || !Array.isArray(c.transform)) return null
  const quoted = <T extends Raw>({ quote, ...rest }: T) => ({ ...(quote ? { context: quote } : {}), ...rest })
  const mode = (c.form as Raw[]).some((f) => f.quote) ? 'context' : 'cue'
  return {
    sections: [
      { kind: 'order', items: (c.order as Raw[]).map(quoted) as unknown as GrammarOrderExercise[] },
      { kind: 'gap', mode, items: (c.form as Raw[]).map(quoted) as unknown as GrammarGapExercise[] },
      { kind: 'rewrite', ...(typeof c.transformInstruction === 'string' ? { instruction: c.transformInstruction } : {}), items: c.transform as GrammarRewriteExercise[] },
    ],
  }
}


// Offline check of the Grammar Coach written practice: every grammar point gets a valid plan
// and a prompt that fits, and the item checks keep good items and drop known kinds of faults.
// Run: npm run check:exercises (no network, no keys).
import { grammarCurriculum, getGrammarItem } from '../src/data/grammarCurriculum.js'
import { matchesAnswer, matchesGap, respondAnswers, transformAnswers, correctedSentence, boxWord } from '../src/lib/grammarExercises.js'
import { atLeast, planFor, type Stage } from '../api/_lib/grammarExercises/plan.js'
import { buildCheckPrompt, buildExercisesPrompt } from '../api/_lib/grammarExercises/prompt.js'
import { curatedLesson } from '../api/_lib/curatedLessons.js'
import { narrationPieces } from '../src/lib/narration.js'
import { curatedSet, DEMONSTRATIVE_SCENES, DEMONSTRATIVE_TIME_SCENES, DEMONSTRATIVE_WORDS, PLURAL_PAIRS } from '../api/_lib/grammarExercises/curated.js'
import { applyCheck, buildItem, ExercisePool, parseExercises, sheetForCheck, upgradeSet, type SectionDraft } from '../api/_lib/grammarExercises/parse.js'

let failures = 0
let checks = 0
function ok(condition: unknown, message: string) {
  checks++
  if (!condition) {
    failures++
    console.error(`✗ ${message}`)
  }
}

// 1. Plans and prompts for every point
// A word box needs five different answers, so only lessons with that many words may have one.
const BOX_LESSONS = new Set(['a1-imperatives', 'a2-some-any-compounds', 'b1-phrasal-verbs', 'b1-linking-basic'])
const HARD = new Set(['order', 'rewrite', 'keyword', 'correct', 'respond'])
const kinds = new Map<string, number>()
let longest = 0
for (const { level, items } of grammarCurriculum) {
  for (const item of items) {
    // Hand-written lessons are checked in part 5.
    if (curatedSet(item.id, 'hu')) continue
    const plan = planFor(item, level)
    ok(plan.length === 3, `${item.id}: three sections`)
    ok(new Set(plan.map((s) => s.kind + (s.gap ?? ''))).size === 3, `${item.id}: three different kinds`)
    ok(!HARD.has(plan[0].kind), `${item.id}: starts with recognising, not ${plan[0].kind}`)
    ok(atLeast(level, 'B1') || !plan.some((s) => s.kind === 'keyword'), `${item.id}: no key word transformation below B1`)
    ok(!plan.some((s) => s.gap === 'box') || BOX_LESSONS.has(item.id), `${item.id}: enough different words for a box?`)
    ok(plan.every((s) => (s.kind === 'gap') === !!s.gap), `${item.id}: gap mode on gap fills only`)
    kinds.set(plan.map((s) => s.kind + (s.gap ? `/${s.gap}` : '')).join(' → '), (kinds.get(plan.map((s) => s.kind + (s.gap ? `/${s.gap}` : '')).join(' → ')) ?? 0) + 1)
    for (const explain of ['hu', 'en', 'de'] as const) {
      const { systemPrompt, messages } = buildExercisesPrompt(item, level, explain, explain)
      const all = systemPrompt + JSON.stringify(messages)
      longest = Math.max(longest, all.length)
      ok(!/undefined|\[object|NaN/.test(all), `${item.id}/${explain}: prompt has no holes`)
      ok(buildCheckPrompt({ systemPrompt, messages, plan }, '{}').systemPrompt.length > 1000, `${item.id}: check prompt`)
    }
  }
}
// About 4 characters per token; Groq's free tier takes 8,000 tokens with the 5,400 for the reply.
ok(longest < 10_400, `longest prompt is ${longest} characters`)

// 2. Items: [lesson, stage, item, kept?]
const S = (kind: Stage['kind'], more: Partial<Stage> = {}): Stage => ({ kind, ...more })
const cases: [string, Stage, Record<string, unknown>, boolean, string][] = [
  ['b1-passive-simple', S('gap', { gap: 'cue' }), { sentence: 'The windows ___ every week.', cue: 'clean', answers: ['are cleaned'] }, true, 'gap with cue'],
  ['b1-passive-simple', S('gap', { gap: 'cue' }), { sentence: '___ bread in this bakery?', cue: 'bake', answers: ['Is'] }, false, 'answer leaves the cue out'],
  ['b1-passive-simple', S('gap', { gap: 'cue' }), { sentence: 'The windows ___ every week.', cue: 'are cleaned', answers: ['are cleaned'] }, false, 'cue is the answer'],
  ['b1-passive-simple', S('gap', { gap: 'cue' }), { sentence: 'The ___ windows ___.', cue: 'clean', answers: ['are cleaned'] }, false, 'two gaps'],
  ['b1-passive-simple', S('gap', { gap: 'open' }), { sentence: 'The room ___ cleaned daily.', answers: ['is being'] }, false, 'open gap with two words'],
  ['a1-subject-pronouns', S('gap', { gap: 'context' }), { context: 'This is Anna.', sentence: '___ is a teacher.', answers: ['She'] }, true, 'gap with context'],
  ['a1-subject-pronouns', S('gap', { gap: 'context' }), { context: 'She is Anna.', sentence: '___ is a teacher.', answers: ['She'] }, false, 'answer in the context'],
  ['a1-subject-pronouns', S('match'), { left: 'Tom and I', right: 'are talking now' }, false, 'verb form not learnt yet at A1'],
  ['b1-passive-simple', S('choose'), { sentence: 'The museum ___ last year.', options: ['was opened', 'is opened', 'were opened'], explain: 'x' }, true, 'choose'],
  ['b1-passive-simple', S('choose'), { sentence: 'The museum was ___ last year.', options: ['was opened', 'is opened'], explain: 'x' }, false, 'word doubled before the gap'],
  ['b1-passive-simple', S('spot'), { options: ["It isn't made here.", 'It is not made here.', 'It not made here.'], explain: 'x' }, false, 'two options are the same'],
  ['b1-passive-simple', S('correct'), { sentence: 'The letter was wrote yesterday.', wrong: 'wrote', answers: ['written'], explain: 'x' }, true, 'correct'],
  ['b1-passive-simple', S('correct'), { sentence: 'The letter was written yesterday.', wrong: 'wrote', answers: ['written'], explain: 'x' }, false, 'mistake not in the sentence'],
  ['b1-passive-simple', S('correct'), { sentence: 'The well known man was invited.', wrong: 'well known', answers: ['well-known'], explain: 'x' }, false, 'only a hyphen'],
  ['b1-passive-simple', S('keyword'), { first: 'They sell tickets online.', keyword: 'SOLD', second: 'Tickets ___ online.', answers: ['are sold'] }, true, 'keyword'],
  ['b1-passive-simple', S('keyword'), { first: 'They sell tickets online.', keyword: 'SOLD', second: 'Tickets ___ online.', answers: ['are being bought'] }, false, 'key word not used'],
  ['b2-mixed-conditionals', S('keyword'), { first: "If you don't hurry, you will be late.", keyword: 'UNLESS', second: 'You will be late ___ you hurry.', answers: ['unless'] }, true, 'key word alone: the gap is widened'],
  ['b2-mixed-conditionals', S('keyword'), { first: "If you don't hurry, you will be late.", keyword: 'UNLESS', second: 'You will be late unless ___.', answers: ['you hurry'] }, true, 'key word next to the gap: taken in'],
  ['a1-prepositions-time-place', S('respond'), { question: 'Where is the picture?', cue: 'the wall', answers: ['The picture is on the wall.'] }, true, 'respond'],
  ['a1-prepositions-time-place', S('respond'), { question: 'Where is it?', cue: 'the wall', answers: ['The picture is near the wall.'] }, false, 'answer needs a hidden word'],
  ['a1-question-word-order', S('choose'), { sentence: '___ she has got a cat?', options: ['Has', 'Does'], explain: 'x' }, false, 'statement order after the gap'],
  ['a1-question-word-order', S('choose'), { sentence: '___ she got a cat?', options: ['Has', 'Does'], explain: 'x' }, true, 'question order after the gap'],
  ['a1-subject-pronouns', S('match'), { left: 'my sister', right: 'she' }, false, 'my before possessives (match)'],
  ['a1-plural-nouns', S('match'), { left: 'my book', right: 'my two books' }, true, 'my after possessives'],
  ['c1-perfect-forms', S('choose'), { sentence: 'She ___ the assignment already.', options: ['has already finished', 'had already finished'], explain: 'x' }, false, 'already twice'],
  ['c1-perfect-forms', S('keyword'), { first: "I didn't know about it, so I didn't call.", keyword: 'HAD', second: '___ about it, I would have called.', answers: ['Had I known'] }, false, 'conditional in perfect forms'],
  ['c1-perfect-forms', S('keyword'), { first: 'She will finish it before noon.', keyword: 'BY', second: '___ noon comes, she will have finished it.', answers: ['By the time'] }, false, 'gap without a perfect form'],
  ['c1-perfect-forms', S('keyword'), { first: 'The train left before we got there.', keyword: 'ALREADY', second: 'The train ___ when we got there.', answers: ['had already left'] }, true, 'perfect form in the gap'],
  ['c1-unreal-conditionals', S('spot'), { options: ["If it weren't for you, I would fail.", "If it wasn't for you, I would fail.", 'If it not for you, I would fail.'], explain: 'x' }, false, "wasn't is right too after if"],
  ['b2-tense-review-10', S('correct'), { sentence: 'She was being studying English for two years.', wrong: 'being', answers: ['had been'], explain: 'x' }, false, 'correction leaves half the mistake'],
  ['b1-articles', S('correct'), { sentence: 'My sister bought the car yesterday.', wrong: 'the', answers: ['a'], explain: 'x' }, false, 'a and the both possible'],
  ['b1-articles', S('correct'), { sentence: 'I visited museum yesterday.', wrong: 'museum', answers: ['the museum'], explain: 'x' }, false, 'the before a common noun'],
  ['b1-articles', S('correct'), { sentence: 'She lives in USA now.', wrong: 'USA', answers: ['the USA'], explain: 'x' }, true, 'the before a name'],
  ['b1-articles', S('correct'), { sentence: 'She is dentist.', wrong: 'dentist', answers: ['a dentist'], explain: 'x' }, true, 'a before a job'],
  ['b1-articles', S('correct'), { sentence: 'The happiness is important.', wrong: 'The happiness', answers: ['Happiness'], explain: 'x' }, true, 'no article'],
  ['b1-phrasal-verbs', S('gap', { gap: 'box' }), { sentence: 'He ___ the documents before the deadline.', answers: ['pick up'] }, false, 'verb without its ending'],
  ['b1-phrasal-verbs', S('gap', { gap: 'box' }), { sentence: 'Can he ___ the documents today?', answers: ['pick up'] }, true, 'base form after can'],
  ['a1-have-got', S('gap', { gap: 'cue' }), { sentence: 'Tom ___ a bike.', cue: 'have got', answers: ['has got'] }, true, 'have got cue'],
  ['a1-be-verb', S('gap', { gap: 'cue' }), { sentence: 'They ___ at school.', cue: 'be', answers: ['are'] }, true, 'be cue'],
  ['a1-be-verb', S('gap', { gap: 'cue' }), { sentence: 'They ___ at school.', cue: 'not / be', answers: ['are not'] }, true, 'not / be cue'],
  ['a2-countable-uncountable', S('gap', { gap: 'cue' }), { sentence: 'How ___ milk do we need?', cue: 'much / many', answers: ['much'] }, true, 'cue with options'],
  ['b2-word-formation', S('gap', { gap: 'cue' }), { sentence: 'She found the ___ solution.', cue: 'SIMPLE', answers: ['simplest'] }, false, 'only an ending, no new word'],
  ['b2-word-formation', S('gap', { gap: 'cue' }), { sentence: 'His ___ impressed us.', cue: 'KNOW', answers: ['knowledge'] }, true, 'word formation'],
]
for (const [id, stage, raw, keep, name] of cases) {
  const found = getGrammarItem(id)
  if (!found) throw new Error(`no grammar point ${id}`)
  let reason = ''
  try {
    buildItem(stage, raw, found)
  } catch (err) {
    reason = (err as Error).message
  }
  ok(keep === !reason, `${name}: ${keep ? `should be kept, dropped for "${reason}"` : 'should be dropped'}`)
}

// 3. A whole reply: parse → check → pool → set
const passive = getGrammarItem('b1-passive-simple')!
const plan = [S('choose'), S('gap', { gap: 'cue' }), S('rewrite')] as ReturnType<typeof planFor>
const things = ['museum', 'school', 'bank', 'shop', 'station', 'hotel']
const reply = JSON.stringify({
  sections: [
    { kind: 'choose', items: things.map((t) => ({ sentence: `The ${t} ___ last year.`, options: ['was opened', 'is opened'], explain: 'x' })) },
    { kind: 'gap', items: things.map((t) => ({ sentence: `The ${t} ___ every day.`, cue: 'clean', answers: ['is cleaned'] })) },
    { kind: 'rewrite', instruction: 'Passive!', items: things.map((t) => ({ source: `They built the ${t}.`, answers: [`The ${t} was built.`] })) },
  ],
})
const { drafts } = parseExercises(reply, plan, passive)
ok(JSON.parse(sheetForCheck(drafts)).sections.length === 3, 'the sheet for the checker is JSON')
const lines = '{"id":"1.1","verdict":"drop","problem":"p"}\n{"id":"1.2","verdict":"ok"}\n{"id":"2.1","verdict":"fix","fixed":{"answers":["is always cleaned"]}}'
const checked = applyCheck(lines, drafts, passive).drafts
ok(checked[0].items.length === 5 && checked[1].items.length === 6, 'verdicts are applied, one object per line too')
const pool = new ExercisePool(plan)
pool.add(checked)
const set = pool.toSet()
ok(set?.sections.every((s) => s.items.length === 5), 'a full set has five items per section')
const first = set?.sections[0]
ok(first?.kind === 'choose' && first.items.every((i) => i.options[i.answer] === 'was opened'), 'shuffled options keep the right answer')
const short = new ExercisePool(plan)
short.add([{ ...drafts[0], items: drafts[0].items.slice(0, 2) }, drafts[1], drafts[2]] as SectionDraft[])
ok(short.toSet() === null, 'a section with two items is not a set')
short.add(drafts)
ok(short.toSet() !== null, 'a second attempt fills the gap')

ok(parseExercises(reply, plan, passive, 'e.g. "They built the museum." is nice').drafts[2].items.length === 6, 'short sentences may match the prompt')
ok(parseExercises(reply, plan, passive, 'The museum ___ every day.').drafts[1].items.length === 5, 'an example copied from the prompt is dropped')

// 4. Answers and old sets
const lived = buildItem(S('gap', { gap: 'cue' }), { sentence: 'I ___ in London since I was a child.', cue: 'live', answers: ['have lived'] }, getGrammarItem('c1-perfect-forms')!)
ok('answers' in lived && lived.answers.includes('have been living'), 'have lived / have been living')
const future = buildItem(S('gap', { gap: 'cue' }), { sentence: 'I ___ to Japan next spring.', cue: 'travel', answers: ['am going to travel'] }, getGrammarItem('b2-tense-review-10')!)
ok('answers' in future && future.answers.includes('will travel'), 'tense review: will is accepted for going to')
ok(matchesAnswer('I am ready.', respondAnswers(['Yes, I am ready.'])), 'respond: "Yes," is optional')
ok(matchesAnswer('She asked if I was tired.', transformAnswers({ source: "Emma asked me, 'Are you tired?'", answers: ['Emma asked me whether I was tired.', 'Emma asked whether I was tired.'] })), 'reported: She asked if…')
ok(matchesGap('The room ___ cleaned daily.', 'is', ['is']), 'gap answer')
ok(correctedSentence({ sentence: 'It was wrote here.', wrong: 'wrote' }, 'written') === 'It was written here.', 'corrected sentence')
ok(boxWord('___ is here.', 'She') === 'she' && boxWord('___ am here.', 'I') === 'I', 'box words lose the sentence capital')
const old = upgradeSet({ order: [{ answer: 'A b c d.', extra: 'x' }], form: [{ sentence: 'He ___.', cue: 'go', answers: ['goes'] }], transform: [{ source: 'a', answers: ['b'] }], transformInstruction: 'T' })
ok(old?.sections.map((s) => s.kind).join() === 'order,gap,rewrite', 'an old set opens in the new shape')

// 5. Hand-written lessons: this, that, these, those
const demonstratives = getGrammarItem('a1-demonstratives')!
// The teacher's own sentences may use grammar from later lessons.
const laterLesson = getGrammarItem('a2-present-perfect')!
const scenes = Object.values(DEMONSTRATIVE_SCENES).flatMap((s) => DEMONSTRATIVE_WORDS.flatMap((word) => s[word].map(([context, sentence]) => ({ word, context, sentence, teachers: s === DEMONSTRATIVE_SCENES.trip }))))
ok(new Set(scenes.map((s) => s.context)).size === 29 && new Set(scenes.map((s) => s.sentence)).size === 29, '29 different scenes')
for (const { word, context, sentence, teachers } of scenes) {
  const name = `${context} ${sentence}`
  const near = /\b(here|with me)\b/i.test(context)
  const far = /\b(over there|far away|in the sky)\b/.test(context)
  ok(near !== far && near === (word === 'this' || word === 'these'), `${name}: near or far fits ${word}`)
  const verbs = sentence.match(/\b(is|are)\b/gi) ?? []
  ok(new Set(verbs.map((v) => v.toLowerCase())).size === 1 && (verbs[0].toLowerCase() === 'is') === (word === 'this' || word === 'that'), `${name}: one or more fits ${word}`)
  ok(!/\b(this|that|these|those|here|there|far)\b/i.test(sentence) && !/\b(this|that|these|those)\b/i.test(context), `${name}: the answer isn't shown`)
  try {
    buildItem(S('gap', { gap: 'context' }), { context, sentence, answers: [word] }, teachers ? laterLesson : demonstratives)
  } catch (err) {
    ok(false, `${name}: ${(err as Error).message}`)
  }
}
for (let round = 0; round < 50; round++) {
  const picked = curatedSet('a1-demonstratives', 'hu')!
  const right = picked.sections.map((s) => (s.kind === 'choose' ? s.items.map((i) => i.options[i.answer]) : s.kind === 'gap' ? s.items.map((i) => i.answers[0]) : []))
  ok(right.every((r) => r.length === 5 && new Set(r).size === 4), 'five items a section, all four words used')
  const contexts = picked.sections.flatMap((s) => ('items' in s ? s.items.map((i) => ('context' in i ? i.context : undefined)) : []))
  ok(contexts.filter((c) => DEMONSTRATIVE_TIME_SCENES.some((t) => t.context === c)).length === 1, 'one item of the fifteen is about time')
}
for (const { word, context, sentence } of DEMONSTRATIVE_TIME_SCENES) {
  ok(/\bnow\b/.test(context) === (word === 'this') && /\bago\b/.test(context) === (word !== 'this'), `${context}: now or long ago fits ${word}`)
  ok(/\bwere\b/.test(sentence) === (word === 'those'), `${sentence}: one or more fits ${word}`)
}

// Singular and plural nouns
const plurals = getGrammarItem('a1-plural-nouns')!
for (const explain of ['hu', 'en', 'de'] as const) {
  const set = curatedSet('a1-plural-nouns', explain)!
  ok(set.sections.length === 3 && set.sections.every((s) => 'items' in s && s.items.length === 5), `plural nouns ${explain}: three tasks of five`)
  for (const section of set.sections) {
    if (section.kind !== 'choose' && section.kind !== 'gap') continue
    for (const item of section.items) {
      try {
        buildItem(section.kind === 'choose' ? S('choose') : S('gap', { gap: section.mode }), 'options' in item ? { ...item, answer: item.options[item.answer] } : { ...item }, plurals)
      } catch (err) {
        ok(false, `${item.sentence}: ${(err as Error).message}`)
      }
    }
    if (section.kind === 'choose') ok(section.items.every((i) => i.explain?.endsWith(`${i.options[i.answer]}.`)), `plural nouns ${explain}: the reason ends with the answer`)
  }
}

for (const { sentence, options, answer, explain } of PLURAL_PAIRS) {
  try {
    buildItem(S('choose'), { sentence, options, answer: options[answer], explain: explain.en }, plurals)
  } catch (err) {
    ok(false, `${sentence}: ${(err as Error).message}`)
  }
  ok(Object.values(explain).every((e) => e.endsWith(`${options[answer]}.`)), `${sentence}: every reason ends with the answer`)
}
for (let round = 0; round < 50; round++) {
  const [first] = curatedSet('a1-plural-nouns', 'hu')!.sections
  ok(first.kind === 'choose' && first.items.length === 5 && first.items.filter((i) => PLURAL_PAIRS.some((p) => p.sentence === i.sentence)).length === 1, 'plural nouns: one item about pairs')
}

// 6. The hand-written picture lessons, in every pair of languages
for (const [lang, explain] of [['hu', 'hu'], ['hu', 'en'], ['de', 'de'], ['de', 'en'], ['en', 'en']] as const) {
  const lesson = curatedLesson('a1-plural-nouns', lang, explain)!
  const name = `plural nouns ${lang}/${explain}`
  ok(lesson.practice.length === 4 && lesson.practice.every((p) => p.en && (lang === 'en' || p[lang])), `${name}: practice translations`)
  for (const { widget, narration } of lesson.segments) {
    ok(widget.type === 'counted-pictures', `${name}: pictures only`)
    ok(/<en>/.test(narration) === (explain !== 'en'), `${name}: English parts are tagged`)
    if (widget.type !== 'counted-pictures') continue
    const said = narrationPieces(narration, explain === 'en').map((p) => p.text).join(' ')
    for (const { label, single } of widget.cells) {
      const text = [single, label].flatMap((l) => (l ? [l.map((p) => p.text).join('')] : [])).join(', ')
      ok(said.includes(text), `${name}: "${text}" is on the board and is said`)
    }
  }
}
for (const [lang, explain] of [['hu', 'hu'], ['hu', 'en'], ['de', 'de'], ['de', 'en'], ['en', 'en']] as const) {
  const lesson = curatedLesson('a1-demonstratives', lang, explain)!
  const name = `picture lesson ${lang}/${explain}`
  ok(lesson.segments.every((s) => s.widget.type === 'pointing-grid' || s.widget.type === 'pointing-timeline'), `${name}: pictures only`)
  ok(lesson.practice.every((p) => p.en && (lang === 'en' || p[lang])), `${name}: practice translations`)
  for (const { widget, narration } of lesson.segments) {
    ok(!/undefined/.test(narration) && /<en>/.test(narration) === (explain !== 'en'), `${name}: English parts are tagged`)
    const said = narrationPieces(narration, explain === 'en').map((p) => p.text).join(' ')
    const shown = widget.type === 'pointing-timeline' ? [widget] : widget.type === 'pointing-grid' ? (widget.active === undefined ? widget.cells : [widget.cells[widget.active]]) : []
    for (const { tokens } of shown) {
      const sentence = tokens.map((t) => t.text).join(' ').replace(' .', '.')
      ok(said.includes(sentence), `${name}: "${sentence}" is on the board and is said`)
    }
  }
}

console.log([...kinds].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${String(n).padStart(3)}  ${k}`).join('\n'))
console.log(`Longest prompt: ${longest} characters`)
console.log(failures ? `${failures} of ${checks} checks failed` : `All ${checks} checks passed`)
process.exit(failures ? 1 : 0)

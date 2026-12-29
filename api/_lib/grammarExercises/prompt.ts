// Grammar Coach written practice: the prompt that writes a sheet and the one that checks it.
// Only the three kinds the lesson's plan needs are described, so the prompt stays short and
// the model has nothing to choose. Parse the replies with ./parse.ts. See
// docs/grammar-exercises-v2/README.md for the research behind the rules.
import type { CefrLevel, GrammarItem, ReportedKind } from '../../../src/data/grammarCurriculum.js'
import type { ChatMessage, ExplainLanguage, LessonLanguage } from '../../../src/lib/types.js'
import { allowedVerbForms, atLeast, beforePossessives, knownGrammar, MAX_WORDS, OPTIONS, planFor, VOCAB, type Plan, type Stage } from './plan.js'

/** Items asked for per section; the app keeps EXERCISES_PER_TYPE, so faulty ones can be dropped. */
const ITEMS = 7

const LANGUAGE_NAMES: Record<LessonLanguage, string> = { hu: 'HUNGARIAN', en: 'ENGLISH', de: 'GERMAN' }

interface Ctx {
  level: CefrLevel
  explainName: string
  reported: boolean
}

/** A1–A2: the closed list of verb forms, as a rule for the learner profile. */
function verbFormRule(item: GrammarItem, level: CefrLevel): string {
  const forms = allowedVerbForms(item, level)
  if (!forms) return ''
  return `\n- VERB FORMS: the ONLY verb forms allowed anywhere on this sheet are: ${forms.join('; ')}. No other tense, modal or verb form — not even in a context sentence, question or cue. E.g. with only am / is / are, write "This is Peter. His dog is big.", never "Peter has a dog." or "He is playing."`
}

/** Errors the model kept making in dry runs, stated only where they can occur. */
function traps(item: GrammarItem, level: CefrLevel): string {
  const out: string[] = []
  if (allowedVerbForms(item, level)?.some((f) => f.includes('have got'))) out.push('"Have got" questions and negatives move have / has itself: "Have you got a cat?", "She hasn\'t got a car." — NEVER "Do you have got…?" or "Does she have got…?".')
  if (item.category === 'prepositions' || item.id === 'a1-prepositions-time-place') out.push('Several places take more than one preposition ("in / at the park", "in / at school", "on / at the weekend"): only use places and times where exactly one is right, or list every correct one.')
  if (item.review && atLeast(level, 'A2')) out.push('A future sentence often takes several forms: list every correct one in "answers" ("are going to travel", "will travel", "are travelling"), and never use one of them as a wrong option.')
  if (!atLeast(level, 'B1')) out.push('In "context", never use the answer word itself: "This is Peter." → "___ is a teacher." (He) — not "He is Peter."')
  if (beforePossessives(item, level)) out.push('The learner does not know possessives yet: my, your, his, her, its, our and their (and Tom\'s) appear NOWHERE on the sheet, even where the examples below have them. Write "the bag", "Anna", "a book" instead.')
  if (item.category === 'question_formation' || /question/.test(item.id)) out.push('After a gapped question starter the rest keeps question order: "___ she got a cat?" (Has), "___ they at school?" (Are) — NEVER "___ she has got a cat?" or "___ they are at school?". When the gap is a question word, add the reply so only one fits: "___ does she work? – At a bank." (Where).')
  return out.length ? '\n- TRAPS: ' + out.join(' ') : ''
}

/** How the explanations are written; Hungarian gets the school terms, which models tend to get wrong. */
function explainRule(plan: Plan, explain: ExplainLanguage): string {
  const kinds = plan.map((s) => s.kind)
  if (!kinds.some((k) => k === 'choose' || k === 'spot' || k === 'correct' || k === 'rewrite')) return ''
  const terms =
    explain === 'hu'
      ? ' Use the terms Hungarian schools use and name English tenses in English: "a Past Simple", "a Present Perfect"; past participle = "az ige harmadik alakja", infinitive = "főnévi igenév", auxiliary = "segédige". Address the learner informally (tegezés).'
      : ''
  return `\nWrite every "explain" and "instruction" in natural, correct ${LANGUAGE_NAMES[explain]}.${terms}`
}


function kindSpec(stage: Stage, c: Ctx): { shape: string; rules: string } {
  const spec = kindSpecBase(stage, c)
  return stage.focus ? { ...spec, rules: spec.rules + `\n- IN THIS LESSON: ${stage.focus}` } : spec
}

function kindSpecBase(stage: Stage, c: Ctx): { shape: string; rules: string } {
  const n = OPTIONS[c.level]
  const maxW = MAX_WORDS[c.level]
  switch (stage.kind) {
    case 'match':
      return {
        shape: `{"kind":"match","items":[{"left":"...","right":"..."}]}`,
        rules: `MATCH — the learner joins each left part to its right part (the right column is shuffled).
- ${ITEMS} pairs. Each side is short (at most ${maxW} words).
- The grammar point is in the link: e.g. "I" → "my bag", "If it rains tomorrow," → "we will stay at home.", "'I'm tired,' Tom said." → "Tom said he was tired.", "one child" → "two children".
- Every left part fits exactly ONE right part, by meaning AND grammar: no right part may also make a correct, sensible pair with another left part. Use names, numbers and clear situations so each pair is unmistakable, and use each target form (each pronoun, each ending, each tense) on the right only ONCE.`,
      }
    case 'choose':
      return {
        shape: `{"kind":"choose","items":[{${c.reported ? '"context":"...",' : ''}"sentence":"...","options":[${Array(n).fill('"..."').join(',')}],"explain":"..."}]}`,
        rules: `CHOOSE — a sentence with ONE gap (___) and ${n} options; the learner taps the right one.
- ${ITEMS} items.
- Exactly ONE option is correct in this sentence. Each wrong option is a mistake learners really make with this grammar point and is clearly wrong HERE — never a form that is also correct or only "less usual" (not "in" vs "at" with "the park", not "he" vs "she" when nothing shows who it is).
- The sentence is correct with the right option in the gap and NO other change: the words after the gap are never part of an option ("I ___ my aunt tomorrow." not "I ___ visit my aunt tomorrow." with "am going to visit"), and a question gaps the fronted word ("___ you like tea?").
- Watch for options that are correct for another reason (present continuous for arrangements, "was served" without a time word): add a time word or context that rules them out.
- The options differ only in the gapped words; every option has the same length and style, so the form decides, not a clue.
- The FIRST option is always the correct one (the app shuffles them).
- "explain": one short sentence in ${c.explainName} saying why it is right: the rule in simple words, never a translation, never "the first option".`,
      }
    case 'spot':
      return {
        shape: `{"kind":"spot","items":[{${c.reported ? '"context":"...",' : ''}"options":["...","...","..."],"explain":"..."}]}`,
        rules: `SPOT THE CORRECT SENTENCE — three versions of one sentence; the learner taps the correct one.
- ${ITEMS} items.
- The three versions differ ONLY in the target structure. Exactly ONE is correct English; the other two contain mistakes learners really make with this point (wrong tense, missing backshift, question word order, wrong form) — never scrambled nonsense no learner would write — and are clearly wrong (not merely informal or less common).
- The FIRST option is always the correct sentence (the app shuffles them).
- "explain": one short sentence in ${c.explainName} naming the rule.`,
      }
    case 'gap': {
      const mode = stage.gap ?? 'cue'
      const modeShape = mode === 'cue' ? '"cue":"...",' : mode === 'context' ? '"context":"...",' : ''
      const modeRule = {
        cue: `- "cue": the base form the learner changes, shown in brackets after the gap: the verb ("build") for tenses, the passive and verb patterns; the adjective ("big") for comparatives; the noun ("child") for plurals. When the point has no base form (modals, auxiliaries, quantifiers), the cue lists 2–3 options instead ("must / mustn't / don't have to"). The cue is NEVER the answer itself, except a verb or adjective that really stays in its base form ("They ___ (play) football every Sunday."). Never write the cue into "sentence" too: the app adds the brackets.`,
        context: `- "context": ONE short sentence shown above the gapped sentence that gives everything the learner needs, so no cue is shown: "Tom is my brother." → "___ is a doctor." (He); "Anna has a new car." → "___ car is red." (Her); 'Tom said, "I am tired."' → "Tom said that he ___ tired." (was). The gapped sentence continues the context naturally; it is not the same sentence again.`,
        box: `- No cue: the app shows a word box with every item's first answer plus the section's "extra". Box words go into the sentence exactly as written. So each item's first answer is a DIFFERENT word or form, and each box word fits only its own gap. "extra" (one word or form, in the section object) is a typical wrong choice that fits no gap.`,
        open: `- No cue and no box ("open cloze"): the gap is ONE word (a contraction counts as two) that the grammar of the sentence alone decides — an article, preposition, auxiliary, pronoun, relative pronoun, quantifier or linking word. If more than one word fits, list each in "answers"; if many fit, change the sentence.`,
      }[mode]
      return {
        shape: `{"kind":"gap",${mode === 'box' ? '"extra":"...",' : ''}"items":[{${modeShape}"sentence":"...","answers":["..."]}]}`,
        rules: `GAP FILL (${mode}) — a sentence with ONE gap, written ___ (three underscores); the learner types the missing words.
- ${ITEMS} items.
${modeRule}
- The gap holds the form being practised (one to four words), never a whole clause, and never something the item gives no clue to. A cue is turned into the answer by changing its form (and adding auxiliaries) — never by adding content words.
- Any listed answer put into the gap gives a correct sentence with no word outside the gap moved, added or removed. A question gaps the fronted auxiliary ("___ you like coffee?" → "Do") or auxiliary + subject + verb ("What ___ at the moment?" (you / do) → "are you doing"), never "You ___ coffee?". The words next to the gap are not repeated inside the answer ("They ___ happy." (not / be) → "were not"; never "They ___ not happy.").
- "answers": every correct way to fill the gap, exactly the words that go in it, in full forms (contractions are accepted automatically). One answer per entry, never "A / B".`,
      }
    }
    case 'order': {
      const extraRule = stage.extra
        ? `- "extra": ONE word a learner who gets this point wrong would add (e.g. "do" in an indirect question, "is" in a past passive). It must make NO correct sentence with the other tiles — not a synonym, not "he" for "she", not "in" for "at" — and must not appear in "answer".`
        : `- "extra": "" (no extra word at this level).`
      return {
        shape: `{"kind":"order","items":[{"answer":"...","alternatives":[],"extra":"..."}]}`,
        rules: `WORD ORDER — the learner builds the sentence from its shuffled words.
- ${ITEMS} items.
- "answer": ONE sentence of 4 to ${Math.min(maxW, 12)} words with its final punctuation, built so that the position of the target words is what the learner works out (question word order, adverb position, inversion…). It never starts with a name; never two versions joined with "/".
${extraRule}
- "alternatives": every other correct order of exactly the same words (e.g. a time phrase moved to the front); [] if none.`,
      }
    }
    case 'rewrite':
      return {
        shape: `{"kind":"rewrite","instruction":"...","items":[{${c.reported ? '' : '"cue":"...",'}"source":"...","answers":["..."]}]}`,
        rules: `REWRITE — the learner rewrites a whole sentence so that it uses the grammar point.
- ${ITEMS} items.
- "instruction": one short sentence in ${c.explainName} telling the learner what to do with the sentences (e.g. "Put the sentences into the passive.").
- "source": a sentence that NEEDS the grammar point to be rewritten: active → passive, statement → question or negative, two short sentences → one with a relative pronoun or linker, direct speech → reported, a situation → a conditional, a time change ("I play tennis every Sunday." with cue "last Sunday").
${atLeast(c.level, 'B1') ? '' : `- At ${c.level} each rewrite makes ONE change and stays short (at most ${maxW} words).
`}- ${c.reported ? '"cue" is not used: the source carries the speaker and listener.' : '"cue": a short hint shown in brackets (a word to use, how to start, a new time phrase); "" if none is needed. Never the whole answer, and never only the one word that makes the change (then use a gap fill instead).'}
- Every answer follows from "source"${c.reported ? '' : ' and "cue"'} alone: keep the source's people, things, time and place words unless the grammar change itself replaces them, and keep the meaning. A word the answer needs that the learner couldn't know goes in the cue.
- "answers": 1–3 complete natural sentences; full forms only (contractions are accepted automatically); one sentence per entry, never "A / B". Every answer says each thing once ("It's her bag.", never "My book is mine.").`,
      }
    case 'respond':
      return {
        shape: `{"kind":"respond","items":[{"question":"...","cue":"...","answers":["..."]}]}`,
        rules: `ANSWER THE QUESTION — a natural question someone would ask; the learner answers with a full sentence that uses the grammar point, built from the cue.
- ${ITEMS} items.
- "question": a real-life question (at most ${maxW} words). "cue": the content of the answer, shown in brackets — a word, number, name or yes / no ("Where is your bag? (table)", "Whose phone is this? (Anna)", "How many brothers have you got? (two)"). The cue is never the form being practised.
- "answers": the 1–3 natural full-sentence answers a learner who knows the point would write ("It is on the table.", "My bag is on the table."). Full forms only; one sentence per entry. The answer uses the grammar point.
- The answer speaks as the person who was asked: "your" in the question becomes "my", "you" becomes "I" ("Is this your bag? (yes)" → "Yes, it is my bag.").
- A yes / no question's answers start with "Yes," / "No," (the app also accepts them without it).`,
      }
    case 'keyword':
      return {
        shape: `{"kind":"keyword","items":[{"first":"...","keyword":"...","second":"...","answers":["..."]}]}`,
        rules: `KEY WORD TRANSFORMATION (as in Cambridge exams) — the learner completes the second sentence so it means the same as the first, using the key word.
- ${ITEMS} items.
- "keyword": ONE word in CAPITALS that must be used unchanged.
- "second": the new sentence with ONE gap ___ that replaces 2 to 5 words INCLUDING the key word (a contraction counts as two words). The key word is NOT written in "second", and no word of the answer appears there; the rest of "second" is given. Format: first "I didn't know about the delay, so I didn't take a taxi." · keyword "HAD" · second "___ about the delay, I would have taken a taxi." · answers ["Had I known"].
- The change tests the grammar point (e.g. active → passive with BEEN, a comparative with AS, a conditional with UNLESS).
- "answers": every correct 2–5-word filling, each containing the key word unchanged, in full forms. Count the words: the key word alone ("unless") is too short, so the gap also takes in the words around it ("unless you hurry").`,
      }
    case 'correct':
      return {
        shape: `{"kind":"correct","items":[{"sentence":"...","wrong":"...","answers":["..."],"explain":"..."}]}`,
        rules: `ERROR CORRECTION — the sentence has exactly ONE mistake; the learner finds it and corrects the sentence.
- ${ITEMS} items.
- The mistake is in the target structure and is one learners really make: wrong grammar, never only a spelling, hyphen or style choice. Everything else in the sentence is correct.
- "wrong": the 1–3 wrong words exactly as they appear in "sentence" (they appear there only once). "answers": every correct replacement for them, in full forms; putting one in gives a correct, natural sentence with no other change.
- "explain": one short sentence in ${c.explainName} naming the rule.`,
      }
  }
}

function reviewBlock(item: GrammarItem): string {
  if (!item.review) return ''
  return `\nTENSE REVIEW ${item.review.number}: revise all the tenses studied so far — ${item.review.tenses.join(', ')}. Across the whole sheet use each tense in at least one answer, spread them evenly, and never the same tense in two items in a row. Every item makes the learner CHOOSE between these tenses, so give each sentence a clear time clue (now, yesterday, since 2020, tomorrow…) that only one tense fits.\n`
}

const REPORTED_RULES: Record<ReportedKind, string> = {
  statements: `Statements: after a past reporting verb the tense moves one step back; say (that) vs tell + person (that), never "said me"; pronouns change to the reporter's point of view; time words change (now → then, today → that day, tomorrow → the next day, yesterday → the day before, ago → before). here → there and this → that change only when the words are reported somewhere else, so they are never the point of an item. Could, would, should, might and the past perfect never change.`,
  questions: `Questions: yes/no questions take if or whether; wh-questions keep their question word; statement word order with no do / does / did; the reported question ends with a full stop, never a question mark; asked (me), wanted to know, wondered — never "asked to me". Tenses, pronouns and time words change as in statements.`,
  commands: `Commands and requests: tell / ask + person + (not) to + infinitive; Don't shout → told us not to shout. No tense change. The listener is always named after tell / ask. Remind, warn and advise may appear as an extension; never whisper or shout as reporting verbs.`,
}

function reportedBlock(item: GrammarItem): string {
  const f = item.reported
  if (!f) return ''
  const forms = f.forms.length
    ? ` Across the whole sheet use EVERY one of these direct-speech forms at least once, never the same form twice in a row: ${f.forms.join(', ')}. When the direct speech is in the past simple, list the past perfect and the past simple answer as separate answers.`
    : ' Mix tell and ask, orders and requests, positive and negative commands, and different listeners.'
  return `\nREPORTED SPEECH — this lesson practises reported ${f.kinds.join(' and ')} only.${forms}
${f.kinds.map((k) => `- ${REPORTED_RULES[k]}`).join('\n')}
Every item that reports something shows the exact direct speech in "context" (or in "source" for rewrites), with the speaker and, when a pronoun in the answer depends on it, the listener: "Emily asked me, 'Are you coming to the party?'". A gap in a reported sentence holds only the changing verb form or if / whether — never the subject, the reporting verb, a whole clause, or a time or place word. Rewrite answers name the speaker exactly as the source does ("Mark said he…", never "He said he…").\n`
}

export interface ExercisePrompt {
  systemPrompt: string
  messages: ChatMessage[]
  plan: Plan
}

/**
 * The prompt for one lesson's sheet. `lang` is the learner's UI language, `explain` the one
 * the explanations are written in; every exercise sentence is English.
 */
export function buildExercisesPrompt(item: GrammarItem, level: CefrLevel, lang: LessonLanguage = 'hu', explain: ExplainLanguage = lang): ExercisePrompt {
  const plan = planFor(item, level)
  const explainName = LANGUAGE_NAMES[explain]
  const ctx: Ctx = { level, explainName, reported: !!item.reported }
  const learner = lang === 'hu' ? 'a Hungarian learner' : lang === 'de' ? 'a German-speaking learner' : 'a learner'
  const hint = item.hint && lang === 'hu' ? `\nHungarian-learner focus: ${item.hint}\n` : ''
  const specs = plan.map((s) => kindSpec(s, ctx))
  const stageNames = ['RECOGNISE (the learner only chooses; the forms are all given)', 'PRACTISE THE FORM (the learner produces the form in a controlled sentence)', 'USE IT (the learner builds a longer answer with the form)']

  const systemPrompt = `You are an experienced English teacher and coursebook writer. Write a written practice sheet for ${learner} on the grammar point "${item.title}" (CEFR ${level}).
${hint}${reviewBlock(item)}${reportedBlock(item)}
THE LEARNER
- Has just studied "${item.title}". Grammar already known: ${knownGrammar(item, level)} Apart from the target point, use ONLY that grammar.${verbFormRule(item, level)}${traps(item, level)}
- Vocabulary: ${VOCAB[level]}. Sentences of at most ${MAX_WORDS[level]} words.

THE SHEET has three sections, always in this order, from easier to harder; within each section the items also go from easier to harder:
${plan.map((s, i) => `${i + 1}. ${stageNames[i]}: ${s.kind}`).join('\n')}

The examples in the section rules come from other lessons and only show the FORMAT: write every item about "${item.title}", within the learner's grammar.

${specs.map((s, i) => `SECTION ${i + 1} — ${s.rules}`).join('\n\n')}

RULES FOR EVERY ITEM
1. Every item practises "${item.title}" and nothing the title doesn't name (e.g. no mine / yours on a "my, your, his…" sheet).
2. Solvable from the screen alone: a learner who knows the point can work out the answer from what the item shows (sentence, context, cue, options). Nothing depends on facts the item doesn't give — e.g. a pronoun answer needs a name or clear person ("Tom", "my sister"), not "the teacher" or "my friend", unless he, she and they are all listed as answers.
3. Exactly the listed answers are right: list every correct answer, and make every wrong option or extra word clearly wrong in that sentence.
4. Nothing gives the answer away: the answer words never appear in the item's context, cue or question, and no option shows the solution in a different place.
5. Every section uses NEW sentences: never reuse a sentence, pair or name from another section.
6. Natural and varied: real sentences people say in real situations, which make sense in the real world. Every item has a different situation and subject (and main verb, where the known grammar has more than "to be"); mix statements, negatives and questions and different persons where the point allows. Never repeat one sentence pattern ("The cat has ___ food. The dog has ___ ball…").
7. Every exercise sentence, option, cue and answer is in ENGLISH. Only "explain" and "instruction", where a section has them, are in ${explainName}.

Before replying, check every item against rules 1–6 and the section rules, and replace any item that fails. Respond with ONLY valid JSON (no markdown, no code fences) of exactly this shape:
{"sections":[${specs.map((s) => s.shape).join(',')}]}${explainRule(plan, explain)}`

  return { systemPrompt, messages: [{ role: 'user', content: `Write the practice sheet for "${item.title}" now.` }], plan }
}

/**
 * The second pass: another model reads every item as a learner and then as an editor. `sheet`
 * holds the items that passed the code checks, each with its "id"; parse the reply with
 * parseCheck. The writer's own brief is the checklist.
 */
export function buildCheckPrompt(writer: ExercisePrompt, sheet: string): { systemPrompt: string; messages: ChatMessage[] } {
  const brief = writer.systemPrompt.split('\nBefore replying, check every item')[0]
  const systemPrompt = `You are a strict senior editor of English coursebooks. A writer produced a practice sheet from the brief below. Work through EVERY item: solve it as the learner, using only what the item shows, then judge it.

"verdict" is
- "ok": correct, natural English that makes sense in real life; solvable from the item; exactly the listed answers are right; it practises the lesson's point with only the allowed grammar.
- "fix": one of those fails but a small change repairs it. Put the whole repaired item in "fixed", with the same fields as the original.
- "drop": it can't be repaired with a small change.

Look hard for: a sentence that is wrong or odd once the answer is in; a "wrong" option that is also correct; a correct answer missing from "answers"; a listed answer that is wrong; the answer visible in the context, cue or question; a left part that also fits another right part; grammar the learner hasn't met; an "explain" that is wrong, uses the wrong grammar term or isn't natural in its language; an error-correction sentence that has no real mistake or more than one.
"result" on the sheet is the sentence with the first answer put in by the app: read it word by word; if it isn't perfect English, the item fails. Then try every wrong option and every word the cue offers in the same place: if one of those is correct English too, the item fails, unless "answers" lists it.
In "choose" and "spot" items the first option is the correct one: that is intended (the app shuffles them).
Don't mark an item for style preferences.

Reply with ONLY JSON, one entry for every item:
{"items":[{"id":"1.1","verdict":"ok","problem":"","fixed":null}]}
"problem" is one short English sentence, "" for ok.

=== THE WRITER'S BRIEF ===
${brief}`
  return { systemPrompt, messages: [{ role: 'user', content: `=== THE SHEET ===\n${sheet}` }] }
}

# Grammar Coach written practice v2: research and new prompt

Status: built into the app (2026-12-29) in `api/_lib/grammarExercises/`. This file is the research and reasoning behind it; sections 5–8 describe the dry runs of the first draft.

Files in this folder:

- `APPLY-FROM-SCRATCH.md`: how to use the exercise prompt in a clean project.
- `*.prompt.txt`: the prompt as the app sends it for three sample lessons (A1, B1, B2), and one checker prompt.
- `samples/`: sets from the dry runs of the draft. The `.r3` and `.r4` files are from the later prompt rounds.

## 1. The problem

The current written practice was designed around one lesson, the passive voice, and then generalised to all 140 points. It always has the same three sections:

1. **Word order:** tiles plus an extra word.
2. **Form:** a gap fill with a cue in brackets.
3. **Transform:** rewrite the whole sentence.

What went wrong (from the 28 exercise reports, your suggestions doc and the cached sets):

| Problem | Evidence | Cause in the design |
|---|---|---|
| Word order is the "easy first task" but it is really a hard production task. At A1 it also needs grammar the learner hasn't met. | 9ba89f38, 9ba67140 ("They are playing football" on the 2nd A1 lesson); 20c93007 (word order for plurals); your doc ("word order task too difficult") | One exercise type for every topic. No limit on the grammar used around the target. |
| The extra word is also a correct word. | 4fb3b0b0 (he / she), 1af7ce6a (in / at the park) | "Extra" is only checked for not being in the sentence. |
| The cue gives the answer away, or is unnatural. | 18dbdf18 "(his)"; 2eafed78 "(it) food"; your doc ("no need for subject pronoun in brackets") | Every gap needs a cue, even where a context sentence would work better. |
| The transform is pointless when the change is one given word. | dcd4b86b (prepositions: "The meeting is Monday. (on)") | Transform is forced on topics that don't transform. |
| Template sentences. | 2eafed78, 482d4876 ("Sablonosak a mondatok") | No variety rule in the Grammar Coach prompt. The course prompt has one. |
| Gender can't be worked out. | 88a5719e ("The teacher is kind." → only "She") | No solvability rule for pronouns. |
| Correct reported answers are rejected. | 53683c77, 91ffd93e, 017aa1b9 (if / whether, "She asked…" vs "Emma asked…") | The checker, not the prompt (see §7). |

## 2. What the research says

**Recognise before you produce.**
- The standard lesson sequence is to understand the form, then controlled practice in a restricted context, then freer practice ([TeachingEnglish: free practice](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/d-h/free-practice); [British Council trainer notes, Teaching grammar](https://africa.teachingenglish.org.uk/sites/default/files/unit_9_teaching_grammar_trainer_notes.pdf)).
- VanPatten's processing instruction goes further. Learners first work with structured input (binary options, matching, choosing alternatives) before they are asked to produce the form ([Input Processing theory](https://en.wikipedia.org/wiki/Input_Processing_theory); [Auburn slides on structured input](https://htmlscript.auburn.edu/academic/classes/ctse/7540/input_instruction_testing.pdf)).
- This matches your idea that the first exercise should have a fixed form. In the research that exercise is matching or choosing, not word order.

**Difficulty comes from how open the answer is.**
- Open cloze is considered harder than multiple choice because it needs active grammar knowledge ([TrackTest, Use of English guide](https://tracktest.eu/use-of-english-test-practice-guide/)).
- Cambridge B2–C1 formats are good "use it" tasks for higher levels:
  - open cloze with one word per gap
  - word formation from a stem
  - key word transformation: 2–5 words including an unchanged key word

  ([Cambridge B2 First teaching tips](https://www.cambridgeenglish.org/images/168044-b2-first-and-b2-first-for-schools-teaching-tips.pdf); [Cambridge key word transformation lesson](https://www.cambridgeenglish.org/de/Images/428288-keyword-transformation-lesson-.pdf)).

**Where AI-made grammar items fail.**
- In a study of LLM-generated English grammar cloze items, most faulty items broke common sense (75%) and 19% had an ambiguous distractor, i.e. a "wrong" option that is also right ([Donati et al. 2024](https://aclanthology.org/2024.clicit-1.39.pdf)).
- Teachers rated AI distractors less plausible than human ones (58% vs 83%) ([Navigating new frontiers, 2025](https://doi.org/10.1108/JIDT-04-2025-0020)).
- Our reports show the same two failures: unnatural sentences and second correct answers.

## 3. The new design

### Three stages, always in the same order

Every sheet has the same three stages, so learners always know what's coming. What changes is the exercise kind inside each stage, chosen by level and topic.

| Stage | What the learner does | Kinds |
|---|---|---|
| 1. Recognise | Only chooses; every form is given | match, choose (gap + 2–3 options), spot the correct sentence |
| 2. Practise the form | Produces the form in a controlled sentence | gap fill in 4 modes (see below), word order (only where order is the point) |
| 3. Use it | Builds a longer answer | rewrite, answer the question, key word transformation (B2+), error correction (B1+) |

The four gap-fill modes:

| Mode | The learner sees | Used for |
|---|---|---|
| **cue** | the base word in brackets, "(build)" | forms: tenses, passive, comparatives, plurals |
| **context** | a short sentence before the gap: "Tom is my brother." → "___ is a doctor." | pronouns, possessives, so / neither, reported speech |
| **box** | a word box with every answer plus one extra | words that differ per item (some / any compounds, linkers, phrasal verbs) |
| **open** | nothing: open cloze, one word | function words at B1+ (articles, prepositions, relative pronouns) |

Context mode is exactly the task your teacher described for subject pronouns.

**Level gates:**
- A1 choices have 2 options, A2+ have 3.
- Word order never adds an extra word below B1.
- Open cloze is for B1+ function words, and A1 prepositions.
- Key word transformation is for B2+.
- Error correction is for B1+.
- Sentence length caps: A1 8 words, A2 10, B1 14, B2 16, C1–C2 20.

### The plan per topic

The app picks the three kinds. The AI does not choose them, so the sheets stay consistent and the checker knows what to expect. Rules are applied in this order:

1. **Word-order topics** get word tiles. These are question word order, adverb position, adjective order, inversion, clefts, and heads and tails.
   - Kinds: choose (spot at B1+) → word order (extra word at B1+) → answer the question (rewrite at B1+).
2. **Tense reviews:** choose → gap (cue) → rewrite (error correction at B1+).
3. **Reported speech:** spot (match for commands) → gap (context = the direct speech) → rewrite.
4. **By category:**

| Category | A1–A2 | B1 | B2–C2 |
|---|---|---|---|
| tense / aspect | choose → gap cue → rewrite | same | choose → gap cue → key word |
| basic structures | choose → gap box → answer the question | – | – |
| pronouns / determiners | match → gap context → answer the question | spot → open → correct | same |
| nouns / quantifiers | plurals: match → gap cue → rewrite; possessive 's: match → context → answer; A2: choose → box → answer | choose → open → correct | same |
| modals | match → gap cue → answer | choose → gap cue → rewrite | spot → gap cue → key word |
| question formation | (word-order rule) | match → gap cue → correct (question tags) | match → open → correct |
| prepositions | choose → open → answer | match → open → correct | same |
| adverbs / adjectives | choose → gap cue → rewrite | same | spot → gap cue → correct |
| articles | choose → box → correct | choose → open → correct | same |
| comparatives | match → gap cue → answer | choose → gap cue → rewrite | choose → gap cue → key word |
| verb patterns | choose → gap cue → answer | choose → gap cue → rewrite | spot → gap cue → key word |
| relative clauses | choose → box → rewrite (join two sentences) | choose → open → rewrite | same |
| conditionals | – | match (halves) → gap cue → rewrite | match → gap cue → key word |
| passive | – | choose → gap cue → rewrite (active → passive) | spot → gap cue → key word |
| auxiliaries (so / neither) | – | match → context → answer | spot → open → correct |
| phrasal verbs | – | match → box → rewrite | – |
| linking | – | match → box → rewrite (join with the linker) | match → open → rewrite |
| emphasis (cleft, inversion) | – | – | spot → word order + extra → rewrite |
| word formation | – | – | match → gap cue (stem) → correct |

Some lessons also get a one-line **lesson focus** where the generic rules aren't enough. So far these are subject pronouns, possessive adjectives, plurals, A1 prepositions, word formation and C1 inversion conditionals. Example: "the context names the owner with NO possessive in it ('This is Anna.'); the gapped sentence is about something of theirs ('___ bag is blue.' → Her)". The other lessons can get one when they're reported.

### What's new in the prompt itself

- **Grammar ceiling.** The prompt lists the grammar points that come before this one in the curriculum. At A1–A2 it also names the only verb forms allowed. For example, the 2nd A1 lesson may use only am / is / are. This was the single biggest improvement in the dry runs: present continuous and future forms disappeared from early A1 sheets.
- **Traps.** These are named only where they can occur:
  - "Have got" questions never take do / does.
  - Places that take two prepositions ("in / at the park") are avoided or both answers are listed.
  - At A1–A2 the context sentence never contains the answer word.
- **Only the three chosen kinds are described.** The prompt for one lesson stays between 5,000 and 9,000 characters and never mentions kinds it doesn't use.
- **Examples are marked "format only".** The first test copied "I → my bag" into the subject-pronoun sheet.
- **New sentences in every section.** The possessive sheet reused its matching sentences in the gap fill.
- **"explain" for every choice.** Each choose / spot / correct item has a short explanation in the learner's explanation language. The learner sees why, not just ✓ / ✗.
- **6 items per section, 5 kept.** As now, one is a spare, so one bad item doesn't fail the set.

## 4. All earlier fixes, and where they live now

| Fix (PR) | In the new prompt | In the code (keep) |
|---|---|---|
| Contractions accepted, no question gaps that need reordering (#137) | gap rule: full forms; a question gaps the fronted auxiliary | `matchesGap`, `answerWords` |
| Cue shown once (#138) | "never write the cue into the sentence" | `gapParts`, `bareCue` |
| Transform hint gets missing words; no repeated word after the gap (#139) | rewrite: "every answer follows from source and cue"; gap: "words next to the gap are not repeated" | `transformCue`, `missingWords`, `doublesAtGap` |
| Tense reviews cover every tense (#141, #144) | review block (unchanged) | – |
| Reported speech split; direct speech always shown; no clause gaps (#168) | reported block; direct speech goes in "context" | `isClauseGap`, quote checks (now on `context`) |
| Spare items, 8k tokens, backup model (#173) | 6 items, keep 5 | `validItems`, retry + Gemini |
| No here/there gaps, no "A / B" answers (#174) | reported block; "one answer per entry" | `isDeicticGap`, `splitVersions` |
| Cue never the answer; no "My book is mine." (#187) | gap cue rule; rewrite rule | `cueGivesAnswer`, `repeatsOwner` |
| No "brackets" in reported instructions (#188) | context mode shows no cue | fixed instruction no longer needed |
| Teacher doc: no subject pronoun cue for possessives | possessives use context mode | – |
| dcd4b86b: prepositions want an open gap fill, not a rewrite | prepositions: open cloze; rewrite never where one word is the change | – |

## 5. Dry-run results

These runs used GPT-OSS 120B on Groq, medium reasoning, Hungarian explanations, and 10 lessons from A1 to C1. I reviewed every item by hand. The approximate share of items with a real fault in the three A1 lessons tested in every round (subject pronouns, question word order, A1 prepositions):

| Round | Change | Faulty items |
|---|---|---|
| 2 | new kinds and plan, generic rules | about 17 / 54 (31%) |
| 4 | + verb-form ceiling, traps, lesson focus, format-only examples | about 7 / 54 (13%) |

**What improved:**
- A1 sheets now stay inside "am / is / are".
- Matching replaced word order on the topics you named.
- The tense, passive and reported-question sheets read like a coursebook.
- The C1 inversion sheet went from unusable to good after it was moved to spot → word order → rewrite.

**What the prompt alone did not fix, at GPT-OSS level:**
- **Answer in the context.** The answer word still appears in the context sentence in about half the subject-pronoun items ("We are friends." → "___ are happy.").
- **Doubled words.** "___ you can drive?" with "Can".
- **A "wrong" option that is also correct.** "If I had known…" as a distractor on the inversion sheet; "at / in the night".
- **Word formation (B2) stays weak:** wrong derived forms ("SAFE → safeguard", "HAPPY → happily"), and nonsense error-correction items.

A **checker pass** (a second call where an "editor" marks every item ok / fix / drop) caught "Does she have got…?", "Can you can swim?", a forbidden "will" and an ambiguous Where / What item. It missed two tense-review items. On Groq's free tier it only fits at medium reasoning: at high reasoning it ran out of tokens.

## 6. Recommendation

1. **Use this prompt with the app choosing the three kinds.** That gives you the consistency and the level-based variety.
2. **Add code checks for the faults the model keeps making.** These are cheap and certain; an item that fails is dropped and the spare takes its place.
   - an answer word in the context, cue or question
   - an option that already appears right after its gap ("Can you can…")
   - "do / does / did … have got"
   - the same sentence in two sections
   - an empty or repeated `wrong` in error correction
   - a key word missing from its answer, or an answer over 5 words
   - box answers that aren't all different
   - a cue repeated inside the question
3. **Run the checker pass once per new set.** Sets are cached per lesson and language, so it is a one-time cost per set. Use a stronger model for it (Claude Sonnet 5.5, whose key is set on Vercel) where possible.
4. **For B2–C2, generate with a stronger model than GPT-OSS.** Word formation and the trickier C1 options were the weakest results. The model picker already supports Claude.

## 7. Outside the prompt

**Checker fixes for the open reports:**
- Accept if ↔ whether in reported questions (53683c77, 017aa1b9).
- Accept the pronoun version of a named speaker ("She asked…" for "Emma asked…") (91ffd93e), in both directions.
- Accept he / she / they where the item names no gender (88a5719e). The prompt also avoids such items now.

**New UI pieces.** The mini-course player already has match, choice, gap-with-options and word order (`src/components/Courses/StepView.tsx`), so most can be reused. New are:
- key word transformation: first sentence, KEY WORD, second sentence with the gap
- error correction: tap the wrong word, then type the fix
- context and box modes for the gap fill
- "answer the question"

**Storage.** The set shape changes from `{order, form, transform}` to `{sections:[…]}`. Old cached sets stay readable until each lesson is regenerated. That needs a version mark on `grammar_exercises` rows (a migration), or the new shape detected by its `sections` key (no migration).

## 8. Decisions

- **Checker:** runs on every new set, on the other free model (Gemini checks GPT-OSS and the other way round).
- **B2–C2 model:** follows the Grammar Coach model setting on /admin. Claude gives better sets there but costs money.
- **Old sets:** replaced lesson by lesson as learners open them. The old rows stay in `grammar_exercises`; new ones are saved with `@v2` after the model name.

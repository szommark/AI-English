# Grammar Coach lesson blueprint

Version 2, 2026-12-30. How to make a board lesson that shows the meaning instead of explaining rules.

- **Sample lessons:** "This, that, these, those" (`a1-demonstratives`) and "Singular and plural nouns" (`a1-plural-nouns`), in `api/_lib/curatedLessons.ts`.
- **Who it is for:** adults of 35 and over, also at A1. [teacher]
- **Prompt to use with this:** [PROMPT.md](PROMPT.md). **What we learned and changed:** [LOG.md](LOG.md).
- **Written practice** has its own guide: [../grammar-exercises-v2/README.md](../grammar-exercises-v2/README.md).

Status of the ideas: **[teacher]** = asked for or approved by the teacher, **[research]** = see Sources, **[idea]** = not tried yet.

## 1. The rule behind every lesson

**A learner who turns off the sound and can't read the explanation should still get the idea from the pictures.** If the board needs a grammar term to make sense, the picture is wrong.

## 2. Before you draw: four questions

1. **What is the one difference in meaning?** Say it in everyday words, without grammar terms. *Near or far? One or more?*
2. **What does that difference look like?** One picture for each side. *Open hand + big apple; pointing hand + small apple.*
3. **Where do learners go wrong, and why?** Use the lesson's `hint`. Let the pictures prevent it; don't show the wrong sentence.
4. **Is there a second, less obvious use?** That becomes the advanced part. *Near and far in time.*

If question 1 has two unrelated answers, it is two lessons, or one lesson and an advanced part.

## 3. Shape of a lesson

| Part | Steps | What happens | In the sample |
|---|---|---|---|
| **Build** | 2–4 | One picture and one short sentence at a time. Earlier pictures stay, the new one stands out. | The apple grid fills up |
| **Again, with other things** | 1 | Same picture language, new objects, everything on the board at once. | Book, star, cookies, balloons |
| **Advanced** (if there is one) | 1–2 | The same idea in a new place, with a small "Haladó" tag. If it is a general rule, show it with several examples, not one. [teacher] | The hand goes back on the timeline |

Five to seven steps in all. Then four speaking sentences and 15 written items, of which **one** is about the advanced part.

**Leave out** [teacher]: the typical mistake step, the single example sentence step, the sentence structure diagram, rule boxes and tables.

## 4. Pictures

- **One meaning, one sign, everywhere.** Once an open hand means "near", it means that in every lesson. [teacher]
- **Change only what matters.** Same object, same hand style and size; only the thing being taught differs. [teacher: both hands must be the same size]
- **Exaggerate.** Near is big, far is really small.
- **Movement only when the meaning is movement or time.** The hand slides back 20 years. Nothing moves for decoration. It must also work with motion switched off.
- **Labels are English, two or three words, only where a picture can't say it** ("this year", "20 years ago").
- **Draw in the app's style:** SVG, flat colours, brown outline, readable on the green and the black board and 300 px wide.
- **Look at it big before showing it.** The first open hand passed every check and was still a bad drawing.

### Picture kit

| Meaning | Picture | Lessons it could serve | Status |
|---|---|---|---|
| Near / far | Open hand + big thing / pointing hand + small thing | this–those, here / there, come / go | built |
| One / more | One thing, then more arrive while the word gets its ending | plurals, is / are, there is / are | built |
| Now / the past | Timeline, bracket with a label, hand that moves | past simple, was / were, ago | built |
| Finished / touching now | Timeline with a closed dot / a line that reaches now | past simple and present perfect, for / since | [idea] |
| Happening now / a habit | One lit scene / the same scene on several calendar days | present simple and continuous | [idea] |
| Long action, short action | A long bar cut by a short flash | past continuous and past simple | [idea] |
| Whose | An arrow or a string from a person to a thing | my / your, 's, mine / yours | [idea] |
| Any one / the one | A pile of the same thing / one lit up | a / an, the | [idea] |
| Where | A ball and a box | in, on, at, under | [idea] |
| How sure, how strong | A dial from 0 to 100 | must / might / can't, should, always–never | [idea] |
| If → then | Two scenes joined by a path; the unreal one is a thought bubble | conditionals, wish | [idea] |
| Who does it / what happens to it | The spotlight moves from the person to the thing | passive | [idea] |
| Passing on words | A speech bubble carried to another person | reported speech | [idea] |
| Bigger / biggest | Three things of growing size | comparatives, superlatives | [idea] |

For grammar about **form or word order** (question order, inversion, word formation) a picture may not carry the point. Show word tiles that visibly move, and say so openly instead of forcing a metaphor. [idea]

## 5. What is said

- Two to four short sentences a step. One picture, one idea.
- Say the situation first, then the sentence: *"Közel van, és csak egy van. Ilyenkor azt mondjuk: This is an apple."*
- **Never say what the board is made of** (rows, columns, tables) or name grammar (determiner, singular, auxiliary). Say near, far, one, more. A few useful terms are fine when they save words, such as plural (többes szám) or irregular (rendhagyó): one or two a lesson, never as the explanation itself. [teacher]
- Every English sentence on the active picture is also said, word for word.
- When a sentence is beyond the level, give its meaning in the learner's language straight after.
- In Hungarian and German wrap all English in `<en>…</en>`, never put a Hungarian ending on an English word, and don't respell pronunciation. Without the tags the Hungarian voice reads the English.
- Write each language naturally; don't translate sentence by sentence.

## 6. Example sentences and exercises

- Things you can see, short sentences, words of the level.
- **From an adult's life:** keys, emails from the boss, bills, meetings, travel, reading glasses, grown-up family. No balloons, ducks or toys. [teacher]
- Humour yes, but adult humour: "Five shirts are in this suitcase, and it is only a weekend!" Concrete beats correct and dull. [teacher: generated sentences were "terribly boring"]
- Only grammar the learner has met. The advanced part and the teacher's own sentences may go beyond it.
- Exactly one right answer. For pairs like this / that the context must settle it (*here*, *over there*, *20 years ago*). Watch for sentences where both fit: "___ was a very good year" on 31 December takes *this* or *that*.
- The reason after an answer uses the lesson's words: near, far, one, more.
- From easy to hard: choose → drag → type.
- Small closed sets (four words, three articles) are written by hand. Bigger topics use the generator in `grammarExercises/`.

## 7. Making one

1. Fill in PROMPT.md and get a **storyboard**, no code yet.
2. The teacher looks at the storyboard. Changing a line here is cheap.
3. Reuse a picture from the kit; draw a new one only if none fits.
4. Add the lesson to `curatedLesson()`. A new picture type goes in `src/lib/types.ts`, `GrammarWidgetView.tsx` and `PointingPictures.tsx` (or a new file beside it).
5. Extend part 6 of `scripts/check-grammar-exercises.ts`, then run `npm run check:exercises`.
6. Look at every step on screen, wide and at phone width, and play it with sound.
7. The teacher plays it. Their words go into LOG.md.

Hand-written lessons skip the model and the cache: no migration, no waiting, and a fix reaches everyone at once.

## 8. Ready?

- [ ] The idea is clear with the sound off.
- [ ] No board words, and at most one or two useful grammar terms (A1–A2).
- [ ] Every object and sentence would suit a 45-year-old.
- [ ] Only the taught difference changes between two pictures.
- [ ] Every sentence on the active picture is said.
- [ ] No mistake, single example or structure step.
- [ ] Exactly one of the 15 items is about the advanced part.
- [ ] Each item has one right answer, and the context proves it.
- [ ] Hungarian, English and German are all there and sound natural.
- [ ] Seen on screen at both widths, on both board colours, and heard.

## 9. What the research says

Read as search summaries on 2026-12-30, not as full papers. Check the source before quoting a number.

- **Leave out what isn't needed; point at what is.** In Mayer's overview, leaving out extra material helped in 18 of 19 tests and cues that direct attention in 26 of 28 ([Mayer's principles, UNH](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)). Hence one new picture at a time, with a frame around it.
- **Pictures with speech, in steps the learner controls**, work better than text on its own or one long run (same source). Repeating the speech as text on the board has the weakest support (8 of 12 tests), so the captions stay below the board and can be hidden.
- **Diagrams alone are not a sure win.** Results are mixed, and reading a diagram costs effort ([study of diagrams for prepositions](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/schematic-diagrams-in-second-language-learning-of-english-prepositions/3A9FAD7F733CED6C5C683082931DF243)). In a study of the German passive, only the meaning-based explanation **together with** animation led to clearly better learning (found in the same search; source still to be confirmed). Hence real things instead of abstract shapes, and picture and voice together.
- **Meaning first, then form** ([TeachingEnglish, Checking understanding](https://www.teachingenglish.org.uk/professional-development/teachers/managing-lesson/checking-understanding)).
- **A timeline explains but doesn't prove understanding.** Short questions about meaning do; "Do you understand?" doesn't ([summary by the TEFL Institute](https://teflinstitute.com/blog/concept-checking-questions-ccqs/)). Our lessons have no such question yet. [idea: "Near or far? Tap the picture." before the exercises]

## 10. Not decided yet

- The other lessons still use the generated format (`buildGrammarLessonPrompt` in `api/_lib/prompts.ts`), which asks for the parts we now leave out. Either write lessons by hand one by one, or let the model fill in the picture kit once it is big enough.
- A tap-the-picture question between the lesson and the exercises.
- Which lesson comes next. A good second test is one that needs a different picture idea, such as past simple or a / an.

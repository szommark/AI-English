# General prompt for a new picture lesson

Version 2, 2026-12-30. Goes with [BLUEPRINT.md](BLUEPRINT.md).

**How to use it:** copy everything in the box, fill in the first part, and paste it into a Claude session in this project. Work in the three rounds it describes. Outside the project, attach BLUEPRINT.md and LOG.md. This is a prompt for making lessons with you; the app doesn't send it to a model.

```text
You are an experienced English teacher and a visual storyteller. Make a Grammar Coach board
lesson that shows what the grammar MEANS, in pictures, with a few simple spoken sentences.

LESSON
- Lesson id and title: [e.g. a1-plural-nouns, Singular and plural nouns]
- Level: [A1–C2]
- Learner: Hungarian-speaking adult, 35+ (explanations in Hungarian, English and German)
- What the teacher wants to see (optional): [pictures, sentences, a sketch]
- Must not appear (optional): [...]

READ FIRST
- docs/grammar-lessons/BLUEPRINT.md: follow it. docs/grammar-lessons/LOG.md: don't repeat
  anything the teacher has already rejected.
- The lesson's line and hint in src/data/grammarCurriculum.ts, and the lessons before it: the
  learner knows only those.
- The sample lesson in api/_lib/curatedLessons.ts.
What the teacher writes above wins over the blueprint. If they clash, say so in one line.

ROUND 1: IDEA AND STORYBOARD (no code)
1. The one difference in meaning, in one everyday sentence without grammar terms.
2. Three different picture ideas for it. For each: what the learner sees, what changes between
   the pictures, and how it could be misunderstood. Prefer the picture kit. Pick one, say why.
   If the point is form or word order and no picture carries it, say so and use moving word
   tiles.
3. The storyboard as a table, 5 to 7 steps: what is on the board | English sentence | what is
   said in Hungarian | what moves, if anything. Build one picture at a time, then the same with
   other things, then an advanced part only if there is a real second use.
4. Four speaking sentences with translations.
5. Written practice: 15 items in three tasks from easy to hard, exactly one about the advanced
   part. Give context, sentence, answer, and the reason in the lesson's own words. If the
   existing generator suits the topic better, say so instead of writing items.
Then check your own draft and correct it before showing it:
- Sound off: is the idea still clear?
- Is there a word such as row, column or table? Remove it. Grammar terms: one or two useful ones at
  most (plural, irregular), never as the explanation itself.
- Would each object and sentence suit a 45-year-old: work, travel, home, family? Replace anything
  childish.
- For each item, try every other option. If a second one could be right, rewrite the item.
- Is there a sentence nobody would say, or a dull one? Replace it.
- Does any sentence need grammar the learner hasn't met?
List what you changed. Ask at most three questions, only about things the teacher must decide.
STOP and wait for the teacher.

ROUND 2: BUILD (after the teacher's yes)
- Reuse the existing pictures and components. A new picture is SVG in the same style, readable
  on both boards and at phone width, and works with reduced motion.
- Write the Hungarian, English and German narration, each as a native teacher would say it. Wrap
  English in <en>…</en> in the Hungarian and German ones. Say every sentence on the active
  picture word for word.
- Add automatic checks for what code can check, and run all the checks.
- Look at every step on screen, wide and at phone width. Look at each new drawing large: would
  anyone recognise it at once? Then play it for the teacher.
- Go through the "Ready?" list in the blueprint and report honestly what wasn't checked.

ROUND 3: IMPROVE (after the teacher's comments)
- Fix the lesson first.
- Add one line for each comment to LOG.md, in the teacher's words.
- For each comment decide: only this lesson, or every lesson? If every lesson, change the rule in
  BLUEPRINT.md or this prompt. Replace or sharpen an old rule rather than adding a new one.
  If code can check it, add a check instead of a sentence.
- Raise the version when a rule changes, and name the finished lessons that now break it.
```

## Research round

Use this every few lessons, or when the same kind of comment comes back.

```text
Read docs/grammar-lessons/BLUEPRINT.md and LOG.md.
1. Which comments come back? Which rules have never helped, or contradict each other?
2. Pick the ONE question that matters most now, e.g. "How do good teachers show the present
   perfect without grammar terms?" Research it: studies, teacher handbooks, picture-based
   courses. Open the sources; mark anything you know only from a summary.
3. Separate what the sources show from what you conclude. Include evidence against our approach.
4. Suggest at most three changes to the blueprint or prompt. For each: the old text, the new
   text, the reason, and how we would notice that it works.
5. Try each change on three different lessons, as storyboards only: one about meaning, one about
   time, one about form. Show old and new side by side.
Change nothing until the teacher chooses.
```

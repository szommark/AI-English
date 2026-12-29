# Applying the exercise prompt in a clean project

For a project with no earlier grammar prompt. The prompt and this docs folder are **not** enough by themselves: the prompt text is different for every lesson, and part of the quality comes from code. This folder is background reading; nothing in it runs.

## What you need

| # | Piece | File here | Why |
|---|---|---|---|
| 1 | Lesson list: id, level, title, category, hint, in teaching order | `src/data/grammarCurriculum.ts` | The prompt uses it to know the point and what the learner has already met. |
| 2 | Plan: which three exercise kinds a lesson gets | `api/_lib/grammarExercises/plan.ts` | The app chooses, never the model. This gives the consistency. |
| 3 | Prompt builder and checker prompt | `api/_lib/grammarExercises/prompt.ts` | Describes only the three kinds the lesson needs. |
| 4 | Item checks | `api/_lib/grammarExercises/parse.ts`, `src/lib/grammarExercises.ts` | Drops faulty items; the second file also marks the learner's answers. |
| 5 | Pipeline: write, check, top up | `api/_lib/grammarExercises/generate.ts` | One faulty item never costs a whole set. |
| 6 | Item types and a screen for each kind | `src/lib/types.ts`, `src/components/GrammarCoach/Written*.tsx` | The prompt assumes what the learner sees (brackets, word box, shuffled options). |
| 7 | A store for finished sets, keyed by lesson, language and prompt version | `api/grammar-lesson.ts` | Each set is made and checked once. |

## Order of work

1. Copy 1–5 together, unchanged. Adapt the lesson list first; the ids used in `plan.ts` (lesson overrides, word order lessons) must match yours.
2. Connect your model in `callModel`. Use a strong writer and a **different** model as checker.
3. Run `npm run check:exercises`: every lesson must get a valid plan and prompt. No network needed.
4. Generate one lesson per category at each level and read them as a learner. Fix the lesson's `focus` line in `plan.ts`, not the general rules.
5. Build the screens, then open it to learners.

## For the best first result

- Don't paste one rendered prompt for all lessons. `*.prompt.txt` here are examples of the output, not templates.
- Don't add old rules or sample sentences "to be safe": models copy samples, and conflicting rules lower the quality.
- Ask for 7 items and keep 5.
- If a fault can be found by code, add a check, not another prompt sentence.
- Raise `EXERCISES_VERSION` when the prompt changes, so old sets aren't served as new.

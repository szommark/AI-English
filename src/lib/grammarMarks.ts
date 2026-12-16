import { supabase } from './supabase'

// Grammar Coach lesson marks for the lesson list: a tick for a lesson narrated to the end,
// and up to three medals each for speaking and written practice — the learner's best three
// attempts. Read straight from the learner's own practice_log rows (RLS: own rows only).

/** Medals shown per practice mode. */
export const MARK_SLOTS = 3

export type Medal = 'gold' | 'silver' | 'bronze' | 'skull'

/** 0–100 score → medal: gold from 90, silver from 75, bronze from 50, a skull below. */
export function medalFor(score: number): Medal {
  if (score >= 90) return 'gold'
  if (score >= 75) return 'silver'
  if (score >= 50) return 'bronze'
  return 'skull'
}

export interface LessonMarks {
  watched: boolean
  /** Best scores (0–100), highest first, at most MARK_SLOTS. */
  speaking: number[]
  written: number[]
}

export type GrammarMarks = Record<string, LessonMarks>

export interface MarkRow {
  kind: string
  item_ref: string | null
  score: number | string | null
}

export const EMPTY_MARKS: LessonMarks = { watched: false, speaking: [], written: [] }

/** Adds one finished row to the marks (returns a new object; rows of other kinds are ignored). */
export function addMark(marks: GrammarMarks, row: MarkRow): GrammarMarks {
  const id = row.item_ref
  if (!id) return marks
  const current = marks[id] ?? EMPTY_MARKS
  if (row.kind === 'grammar_lesson') {
    return current.watched ? marks : { ...marks, [id]: { ...current, watched: true } }
  }
  const mode = row.kind === 'grammar_speaking' ? 'speaking' : row.kind === 'grammar_written' ? 'written' : null
  if (!mode || row.score === null) return marks
  const score = Number(row.score)
  if (!Number.isFinite(score)) return marks
  const best = [...current[mode], score].sort((a, b) => b - a).slice(0, MARK_SLOTS)
  return { ...marks, [id]: { ...current, [mode]: best } }
}

export function summarizeMarks(rows: MarkRow[]): GrammarMarks {
  return rows.reduce<GrammarMarks>(addMark, {})
}

/** The signed-in learner's marks; empty when signed out or when loading fails. */
export async function fetchGrammarMarks(): Promise<GrammarMarks> {
  try {
    const { data, error } = await supabase
      .from('practice_log')
      .select('kind, item_ref, score')
      .in('kind', ['grammar_lesson', 'grammar_speaking', 'grammar_written'])
      .not('finished_at', 'is', null)
      .limit(5000)
    if (error) throw error
    return summarizeMarks((data ?? []) as MarkRow[])
  } catch (err) {
    console.error('Grammar marks failed to load', err)
    return {}
  }
}

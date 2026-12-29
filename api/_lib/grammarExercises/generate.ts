// Grammar Coach written practice: write → code checks → second model checks → keep the good
// items, topping up from another attempt until every section is full.
import type { CefrLevel, GrammarItem } from '../../../src/data/grammarCurriculum.js'
import { getModelEntry, type ModelId } from '../../../src/lib/models.js'
import type { ExplainLanguage, GrammarExerciseSet, LessonLanguage } from '../../../src/lib/types.js'
import { backupModel, callModel } from '../modelRouter.js'
import { logModelUsage } from '../usageLog.js'
import { applyCheck, ExercisePool, parseExercises, sheetForCheck, type SectionDraft } from './parse.js'
import { buildCheckPrompt, buildExercisesPrompt, type ExercisePrompt } from './prompt.js'

/**
 * Part of the cache key, so sets from an older prompt are never served as new ones and stay in
 * the table untouched. Raise it when a prompt change should reach every lesson.
 */
export const EXERCISES_VERSION = 'v2'

/**
 * Reasoning included. Groq's free tier refuses a request whose prompt and output budget pass
 * 8,000 tokens together, and the prompts here run up to about 2,500.
 */
const GROQ_WRITE_TOKENS = 5400
const WRITE_TOKENS = 8000
const CHECK_TOKENS = 3400

/**
 * The function has 60 seconds. No new attempt after LAST_START_MS, no check after
 * LAST_CHECK_MS; a playable set isn't topped up once the learner has waited GOOD_ENOUGH_MS.
 */
const GOOD_ENOUGH_MS = 15_000
const LAST_START_MS = 27_000
const LAST_CHECK_MS = 42_000
/** A model call that hangs is given up after this, so the next model still gets its turn. */
const WRITE_LIMIT_MS = 25_000
const CHECK_LIMIT_MS = 14_000

function withLimit<T>(call: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no reply in ${ms / 1000} s`)), ms)
  })
  return Promise.race([call, limit]).finally(() => clearTimeout(timer))
}

/** Items a section needs once every attempt is used up. */
const LAST_RESORT_ITEMS = 3

interface Job {
  item: GrammarItem
  level: CefrLevel
  lang: LessonLanguage
  explain: ExplainLanguage
  modelId: ModelId
  userId: string
}

/** A checked exercise set, or null when no attempt gave enough good items. */
export async function generateExercises(job: Job): Promise<GrammarExerciseSet | null> {
  const { item, level, lang, explain, modelId } = job
  const prompt = buildExercisesPrompt(item, level, lang, explain)
  const pool = new ExercisePool(prompt.plan)
  const started = Date.now()
  // The backup goes second: right after a long reply Groq's per-minute quota is used up.
  for (const writer of [modelId, backupModel(modelId), modelId]) {
    const elapsed = Date.now() - started
    if (elapsed > LAST_START_MS || (elapsed > GOOD_ENOUGH_MS && pool.toSet())) break
    try {
      const maxTokens = getModelEntry(writer).provider === 'groq' ? GROQ_WRITE_TOKENS : WRITE_TOKENS
      const result = await withLimit(callModel(writer, prompt.systemPrompt, prompt.messages, { json: true, maxTokens, reasoningEffort: 'medium' }), WRITE_LIMIT_MS)
      await log(job, writer, result.usage)
      const { drafts, dropped } = parseExercises(result.content, prompt.plan, { item, level }, prompt.systemPrompt)
      if (dropped.length) console.log(`Grammar exercises ${item.id}: dropped by the code checks`, dropped)
      pool.add(await check(job, writer, prompt, drafts, started + LAST_CHECK_MS))
      if (pool.full) break
    } catch (err) {
      console.warn('Grammar exercises attempt failed', { grammarItemId: item.id, modelId: writer, error: String(err).slice(0, 300) })
    }
  }
  // Out of attempts: a short section beats no sheet at all.
  return pool.toSet(LAST_RESORT_ITEMS)
}

/** The checker's verdicts applied; the drafts as they are when no checker can be reached. */
async function check(job: Job, writer: ModelId, prompt: ExercisePrompt, drafts: SectionDraft[], deadline: number): Promise<SectionDraft[]> {
  const { systemPrompt, messages } = buildCheckPrompt(prompt, sheetForCheck(drafts))
  // Another model than the writer first: it doesn't share the writer's blind spots or its quota.
  for (const checker of [backupModel(writer), writer]) {
    if (Date.now() > deadline) break
    try {
      const result = await withLimit(callModel(checker, systemPrompt, messages, { json: true, maxTokens: CHECK_TOKENS, reasoningEffort: 'low', temperature: 0.2 }), CHECK_LIMIT_MS)
      await log(job, checker, result.usage)
      const checked = applyCheck(result.content, drafts, { item: job.item, level: job.level })
      if (checked.dropped.length) console.log(`Grammar exercises ${job.item.id}: dropped by the checker`, checked.dropped)
      return checked.drafts
    } catch (err) {
      console.warn('Grammar exercises check failed', { grammarItemId: job.item.id, modelId: checker, error: String(err).slice(0, 300) })
    }
  }
  return drafts
}

function log({ userId, item }: Job, modelId: ModelId, usage: Parameters<typeof logModelUsage>[0]['usage']): Promise<void> {
  return logModelUsage({ userId, scenarioId: item.id, callType: 'grammar_exercises', modelId, usage })
}

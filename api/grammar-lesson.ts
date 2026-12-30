import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getUserFromRequest, supabaseAdmin } from './_lib/supabaseAdmin.js'
import { resolveTensePolicy } from './_lib/tenseExplorerSettings.js'
import { handleTenseGameAction, TENSE_GAME_ACTIONS } from './_lib/tenseGame.js'
import { parseGrammarLessonJson } from './_lib/groq.js'
import { buildGrammarLessonPrompt } from './_lib/prompts.js'
import { EXERCISES_VERSION, generateExercises } from './_lib/grammarExercises/generate.js'
import { curatedSet } from './_lib/grammarExercises/curated.js'
import { curatedLesson } from './_lib/curatedLessons.js'
import { upgradeSet } from './_lib/grammarExercises/parse.js'
import { backupModel, callModel } from './_lib/modelRouter.js'
import { logModelUsage } from './_lib/usageLog.js'
import { getModelForFeature } from './_lib/modelSettings.js'
import type { ModelId } from '../src/lib/models.js'
import { getGrammarItem, type CefrLevel, type GrammarItem } from '../src/data/grammarCurriculum.js'
import type { ExplainLanguage, GrammarLesson, LessonLanguage } from '../src/lib/types.js'

// Writing a set takes one or two model calls and a check for each (see generateExercises).
export const config = { maxDuration: 60 }

/** Tries with the chosen model before falling back to the backup model. */
const GENERATION_ATTEMPTS = 2

/**
 * Output budget, reasoning included. Without one, GPT-OSS replies stopped at 3,072 tokens:
 * on the longer reported speech sheets the reasoning used nearly all of it and the JSON was
 * cut off (or empty) every time.
 */
const MAX_OUTPUT_TOKENS = 8000

const LESSON_LANGUAGES: LessonLanguage[] = ['hu', 'en', 'de']

// ?kind= picks what is generated and cached: the narrated board lesson (default) or the
// written practice set. Both share the model setting and the cache key; an exercise set's key
// also carries the version of the exercise prompt.
type KindName = 'lesson' | 'exercises'
type CacheTable = 'grammar_lessons' | 'grammar_exercises'

const TABLES: Record<KindName, CacheTable> = { lesson: 'grammar_lessons', exercises: 'grammar_exercises' }

async function readCached(
  table: CacheTable,
  cefrLevel: string,
  grammarItemId: string,
  modelKey: string,
  lang: LessonLanguage,
  explain: ExplainLanguage,
): Promise<unknown | null> {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select('content')
    .eq('cefr_level', cefrLevel)
    .eq('grammar_item_id', grammarItemId)
    .eq('model_id', modelKey)
    .eq('lang', lang)
    .eq('explain_lang', explain)
    .maybeSingle()

  if (error) {
    console.error(`Failed to read cached ${table} row`, error)
    return null
  }
  return data?.content ?? null
}

/** Generates and validates: the chosen model twice, then the backup model; null when all fail. */
async function generateLesson(
  item: GrammarItem,
  cefrLevel: CefrLevel,
  lang: LessonLanguage,
  explain: ExplainLanguage,
  modelId: ModelId,
  userId: string,
): Promise<GrammarLesson | null> {
  let lastError: unknown = null
  // The backup's content is still cached under the chosen model's key, so the learner gets it next time too.
  const models = [...Array<ModelId>(GENERATION_ATTEMPTS).fill(modelId), backupModel(modelId)]
  for (const attemptModel of models) {
    try {
      const { systemPrompt, messages } = buildGrammarLessonPrompt(item, cefrLevel, lang, explain)
      const result = await callModel(attemptModel, systemPrompt, messages, { maxTokens: MAX_OUTPUT_TOKENS })
      const content = parseGrammarLessonJson(result.content, lang, explain)
      await logModelUsage({ userId, scenarioId: item.id, callType: 'grammar_lesson', modelId: attemptModel, usage: result.usage })
      return content
    } catch (err) {
      lastError = err
      console.warn('Grammar lesson attempt failed', { grammarItemId: item.id, modelId: attemptModel, error: String(err).slice(0, 300) })
    }
  }
  // Fail silently from the learner's perspective (see Grammar Coach brief) — nothing
  // is cached, and the UI just reverts to idle. Only logged here for aggregate visibility.
  console.error('Grammar lesson generation failed after retries', {
    grammarItemId: item.id,
    cefrLevel,
    lang,
    explain,
    error: lastError,
  })
  return null
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getUserFromRequest(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  // The Tense Explorer's teacher settings for the caller (null = no teacher has set any).
  if (req.query.action === 'tense-explorer-policy') {
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }
    try {
      res.status(200).json({ policy: await resolveTensePolicy(user.id) })
    } catch (err) {
      console.error('Tense Explorer policy lookup failed', err)
      res.status(500).json({ error: 'Something went wrong' })
    }
    return
  }

  // The Past · Present · Future game: answer checks, story decisions and story write-ups.
  const action = req.query.action
  if (typeof action === 'string' && TENSE_GAME_ACTIONS.has(action)) {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }
    try {
      const result = await handleTenseGameAction(action, (req.body ?? {}) as Record<string, unknown>, user.id)
      res.status(result.status).json(result.body)
    } catch (err) {
      console.error(`Tense game ${action} failed`, err)
      res.status(500).json({ error: 'Something went wrong' })
    }
    return
  }

  const param = (name: string) => (req.method === 'GET' ? req.query[name] : req.body?.[name]) as string | undefined
  const cefrLevel = param('cefrLevel')
  const grammarItemId = param('itemId')

  const curriculumEntry = grammarItemId ? getGrammarItem(grammarItemId) : undefined
  if (!curriculumEntry || curriculumEntry.level !== cefrLevel) {
    res.status(400).json({ error: 'Unknown grammar item' })
    return
  }
  const kindName = (param('kind') ?? 'lesson') as KindName
  if (kindName !== 'lesson' && kindName !== 'exercises') {
    res.status(400).json({ error: 'Unknown kind' })
    return
  }
  const table = TABLES[kindName]
  // The response field matches the kind: { lesson } or { exercises }.
  const field = kindName
  // Content is cached per UI language and explanation language; Hungarian is the base language.
  const requestedLang = param('lang')
  const lang: LessonLanguage = LESSON_LANGUAGES.includes(requestedLang as LessonLanguage)
    ? (requestedLang as LessonLanguage)
    : 'hu'
  // The explanation language is the learner's choice at every level: their UI language or English.
  const explain: ExplainLanguage = param('explain') === 'en' ? 'en' : lang
  const modelId: ModelId = await getModelForFeature('grammarCoach')
  const { level, item } = curriculumEntry
  const modelKey = kindName === 'exercises' ? `${modelId}@${EXERCISES_VERSION}` : modelId

  // Hand-written lessons need neither a model nor the cache: every request for exercises gets
  // a fresh pick.
  const curated = kindName === 'exercises' ? curatedSet(item.id, explain) : curatedLesson(item.id, lang, explain)
  if (curated && (req.method === 'GET' || req.method === 'POST')) {
    res.status(200).json({ [field]: curated })
    return
  }

  if (req.method === 'GET') {
    res.status(200).json({ [field]: await readCached(table, level, item.id, modelKey, lang, explain) })
    return
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const cached = await readCached(table, level, item.id, modelKey, lang, explain)
  if (cached) {
    res.status(200).json({ [field]: cached })
    return
  }

  const content =
    kindName === 'exercises'
      ? await generateExercises({ item, level, lang, explain, modelId, userId: user.id })
      : await generateLesson(item, level, lang, explain, modelId, user.id)
  if (!content) {
    // Better the set from before the three-stage sheets, where there is one, than none.
    const older = kindName === 'exercises' ? upgradeSet(await readCached(table, level, item.id, modelId, lang, explain)) : null
    if (older) {
      res.status(200).json({ [field]: older })
      return
    }
    res.status(502).json({ error: 'generation_failed' })
    return
  }

  const { error: insertError } = await supabaseAdmin.from(table).insert({
    cefr_level: level,
    grammar_item_id: item.id,
    model_id: modelKey,
    lang,
    explain_lang: explain,
    content,
  })
  if (insertError) {
    // Someone else may have won the race and cached it first — not a failure worth
    // surfacing to the learner, who already has valid content either way.
    console.error(`Failed to cache ${table} row`, insertError)
  }

  res.status(200).json({ [field]: content })
}

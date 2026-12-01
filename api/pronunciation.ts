import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getUserFromRequest, supabaseAdmin } from './_lib/supabaseAdmin.js'
import { issueAzureToken, synthesizeSsml } from './_lib/azure.js'
import { awardXp } from './_lib/gamification.js'
import { isClubPracticeId, resolveScenario } from './_lib/scenarioResolver.js'
import { getSoundItem } from '../src/data/pronunciationCurriculum.js'
import { getLessonUnit } from '../src/data/pronunciationLessons/index.js'
import { getPhoneme } from '../src/data/phonemes.js'
import { getPhonemePractice } from '../src/data/phonemePractice.js'
import {
  DEEP_CHECK_MAX_SECONDS,
  MONTHLY_AZURE_SECONDS_CAP,
  SOUND_CHECK_PREFIX,
  WORDLIST_PRACTICE_CHECK_ID,
} from '../src/lib/pronunciationConfig.js'

// Single Vercel function for the whole /api/pronunciation surface (Azure token, Deep
// Check log, per-sound progress), multiplexed by ?action= to stay under Vercel Hobby's
// 12-serverless-function cap — do not add new files directly under api/.

interface PronunciationTokenRequestBody {
  scenarioId: string
}

async function handleToken(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const body = req.body as PronunciationTokenRequestBody
  // `scenarioId` also doubles as a Pronunciation Session sound-item id or a Stress Patterns /
  // Connected Speech unit id — those features have no "scenario" of their own, so they reuse this
  // same token/log flow with their item id in this slot. Wordlist practice sends one fixed id;
  // the Sound Bank sheet sends `sound:<phonemeId>`.
  // A club event's practice page sends `club-event:<event id>`; a published club conversation
  // (its useful phrases and lines on the rehearsal screen) sends its `club-…` id.
  const contentExists =
    body.scenarioId === WORDLIST_PRACTICE_CHECK_ID ||
    (body.scenarioId?.startsWith(SOUND_CHECK_PREFIX) && Boolean(getPhoneme(body.scenarioId.slice(SOUND_CHECK_PREFIX.length)))) ||
    Boolean(getSoundItem(body.scenarioId) ?? getLessonUnit(body.scenarioId)) ||
    Boolean(await resolveScenario(body.scenarioId)) ||
    (await isClubPracticeId(body.scenarioId))
  if (!contentExists) {
    res.status(400).json({ error: 'Unknown scenario' })
    return
  }

  const { error: reserveError } = await supabaseAdmin.rpc('reserve_deep_check', {
    p_reserve_seconds: DEEP_CHECK_MAX_SECONDS,
    p_monthly_cap: MONTHLY_AZURE_SECONDS_CAP,
  })

  if (reserveError) {
    if (reserveError.message.includes('monthly_cap_exceeded')) {
      res.status(403).json({
        error: 'monthly_limit_reached',
        message: 'Havi keret elérve, jövő hónapban frissül.',
      })
      return
    }

    res.status(502).json({ error: reserveError.message })
    return
  }

  try {
    const { token, region } = await issueAzureToken()
    res.status(200).json({ token, region })
  } catch (err) {
    await supabaseAdmin.rpc('release_deep_check_reservation', { p_reserve_seconds: DEEP_CHECK_MAX_SECONDS })
    res.status(502).json({ error: err instanceof Error ? err.message : 'Azure token request failed' })
  }
}

interface PronunciationLogRequestBody {
  scenarioId: string
  targetSentence: string
  azureResult: unknown
  audioSeconds: number
}

/** Azure's overall pronunciation score as 0..1, or null if the logged result doesn't carry one. */
function deepCheckScore(azureResult: unknown): number | null {
  const score = (azureResult as { scores?: { pronunciation?: unknown } } | null)?.scores?.pronunciation
  return typeof score === 'number' && Number.isFinite(score) ? score / 100 : null
}

async function handleLog(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const body = req.body as PronunciationLogRequestBody
  const clampedSeconds = Math.max(0, Math.min(DEEP_CHECK_MAX_SECONDS, body.audioSeconds ?? 0))

  await supabaseAdmin.from('pronunciation_checks').insert({
    user_id: userId,
    scenario_id: body.scenarioId,
    target_sentence: body.targetSentence,
    azure_result: body.azureResult,
    audio_seconds: clampedSeconds,
  })

  await supabaseAdmin.rpc('true_up_deep_check_seconds', {
    p_delta: clampedSeconds - DEEP_CHECK_MAX_SECONDS,
  })

  // Deep Check XP only for the Sound Bank's sound items (the drill funnel's production
  // stage); scenario sentences and Stress Patterns / Connected Speech units log here too but
  // aren't gamified yet. The score is Azure's overall pronunciation score (0–100) as the
  // browser received it — trusted only within the bonus limit and caps. awardXp never throws.
  const xp = getSoundItem(body.scenarioId)
    ? await awardXp({
        userId,
        activityType: 'pronunciation-session.deep_check',
        itemRef: body.scenarioId,
        language: 'en',
        performanceScore: deepCheckScore(body.azureResult),
      })
    : null

  res.status(200).json({ ok: true, xp })
}

interface PronunciationProgressRequestBody {
  soundItemId: string
  perceptionScore?: number
  productionScore?: number
}

async function handleProgress(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin
      .from('pronunciation_progress')
      .select('sound_item_id, perception_score, production_score, attempts, updated_at')
      .eq('user_id', userId)

    if (error) {
      res.status(502).json({ error: error.message })
      return
    }

    res.status(200).json({
      progress: (data ?? []).map((row) => ({
        soundItemId: row.sound_item_id,
        perceptionScore: row.perception_score,
        productionScore: row.production_score,
        attempts: row.attempts,
        updatedAt: row.updated_at,
      })),
    })
    return
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const body = req.body as PronunciationProgressRequestBody
  if (!body.soundItemId || !(getSoundItem(body.soundItemId) ?? getLessonUnit(body.soundItemId))) {
    res.status(400).json({ error: 'Unknown sound item' })
    return
  }

  const { error } = await supabaseAdmin.rpc('upsert_pronunciation_progress', {
    p_user_id: userId,
    p_sound_item_id: body.soundItemId,
    p_perception_score: body.perceptionScore ?? null,
    p_production_score: body.productionScore ?? null,
  })

  if (error) {
    res.status(502).json({ error: error.message })
    return
  }

  // Pronunciation isn't part of mistake tracking: pronunciation_progress above is its record
  // (per-attempt phoneme/prosody detail isn't stored — see docs/pronunciation-session-brief.md).
  res.status(200).json({ ok: true })
}

// Continuant sounds get a length mark so the lone clip lasts long enough to hear; stops,
// affricates and glides can't be held.
const HOLDABLE_MANNERS = new Set(['fricative', 'nasal', 'lateral'])

/**
 * One Sound Bank sound on its own, as Azure neural TTS (en-US, matching the assessment), said
 * twice, slowed down. Public (an <audio>-style fetch can't send the session header) but limited
 * to the fixed phoneme list, and cached by the CDN for a year, so Azure renders each clip about
 * once — far inside the free tier's text-to-speech allowance. Bump CLIP_VERSION in
 * src/lib/soundClip.ts after changing the SSML.
 */
async function handleSoundClip(req: VercelRequest, res: VercelResponse) {
  const id = typeof req.query.id === 'string' ? req.query.id : ''
  const phoneme = getPhoneme(id)
  const practice = getPhonemePractice(id)
  if (!phoneme || !practice) {
    res.status(404).json({ error: 'Unknown sound' })
    return
  }

  const holdable = phoneme.category === 'monophthong' || HOLDABLE_MANNERS.has(phoneme.articulation.manner ?? '')
  const ipa = holdable && !practice.clipIpa.endsWith('ː') ? `${practice.clipIpa}ː` : practice.clipIpa
  const sound = `<phoneme alphabet="ipa" ph="${ipa}">a</phoneme>`
  const ssml =
    '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">' +
    `<voice name="en-US-JennyNeural"><prosody rate="-40%" volume="+100%">${sound}<break time="600ms"/>${sound}</prosody></voice>` +
    '</speak>'

  try {
    const audio = await synthesizeSsml(ssml)
    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=31536000, immutable')
    res.status(200).send(audio)
  } catch (err) {
    console.error('[sound-clip]', id, err)
    res.status(502).json({ error: 'Sound clip unavailable' })
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.query.action === 'sound' && req.method === 'GET') {
    await handleSoundClip(req, res)
    return
  }

  const user = await getUserFromRequest(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const action = req.query.action

  switch (action) {
    case 'token':
      await handleToken(req, res)
      return
    case 'log':
      await handleLog(req, res, user.id)
      return
    case 'progress':
      await handleProgress(req, res, user.id)
      return
    default:
      res.status(404).json({ error: 'Not found' })
  }
}

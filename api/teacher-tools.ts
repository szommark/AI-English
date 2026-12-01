import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getUserFromRequest, supabaseAdmin } from './_lib/supabaseAdmin.js'
import { getUserRole, hasTeacherAccess } from './_lib/roles.js'
import { suggestLyricsGaps, suggestionsToday } from './_lib/lyricsSuggest.js'
import {
  LYRICS_GOAL_MAX_LENGTH,
  LYRICS_MAX_GAPS,
  LYRICS_MAX_LENGTH,
  LYRICS_SUGGESTIONS_PER_DAY,
  sanitizeLyricsActivity,
  sanitizeLyricsAuthorName,
  tokenizeLyrics,
  type AnswerMode,
  type LyricsActivity,
  type LyricsActivityContent,
  type LyricsActivitySummary,
  type LyricsLibraryItem,
  type LyricsVisibility,
} from '../src/lib/lyricsGapFill.js'
import { sanitizeTenseSettingInput } from '../src/lib/tenseExplorerPolicy.js'
import { deleteTenseSetting, getTenseSetting, isActiveStudent, saveTenseSetting } from './_lib/tenseExplorerSettings.js'
import {
  handleAudio,
  handleExamTasks,
  handleGenerate,
  handlePools,
  handlePublish,
  handleReview,
  handleRevise,
  handleShare,
  handleTeachers,
  HttpError,
} from './_lib/examTasks.js'
import { findSources } from './_lib/sourceFinder.js'
import { handleCompAssign, handleCompAudio, handleCompGenerate, handleCompResult, handleCompTests } from './_lib/compTests.js'
import {
  handleCourseAdmin,
  handleCourseAssign,
  handleCourseBlueprint,
  handleCourseLibrary,
  handleCourseVisibility,
  handleCourseFeedback,
  handleCourseFixes,
  handleCourseRoleplay,
  handleCourseModuleAudio,
  handleCourseModuleImage,
  handleCoursePreviewFlag,
  handleCourseModuleFix,
  handleCourseRules,
  handleCourseModuleGenerate,
  handleCourseModules,
  handleCoursePublish,
  handleCourses,
  handleCourseUnits,
} from './_lib/courses.js'
import {
  handleClubConversationPhoto,
  handleClubEventDraft,
  handleClubEventDuplicate,
  handleClubEventPublish,
  handleClubEventRestore,
  handleClubEvents,
} from './_lib/clubEvents.js'
import { generationsToday } from './_lib/examTaskGenerate.js'
import { EXAM_FIELDS, LISTENING_FORMATS, TASK_GENERATIONS_PER_DAY, TASK_LEVELS } from '../src/lib/examTasks.js'

// Single Vercel function for the Teacher Toolkit (docs/teacher-toolkit-design.md), teacher
// role only (everyone else gets 403). Multiplexed by ?action= like api/vocab.ts: each new
// tool adds actions here rather than a new file under api/ (Vercel Hobby caps a deployment
// at 12 functions).
//
// Lyrics gap-fill:
//   GET    lyrics                 the caller's activities, newest edit first (summaries)
//   GET    lyrics&id=             one activity
//   POST   lyrics                 create { title, artist, videoUrl, content } → { activity }
//   PUT    lyrics&id=             replace (same body) → { activity }
//   DELETE lyrics&id=             delete
//   POST   lyrics-suggest         { lyrics, goal, count, level? } → { gaps, remaining };
//                                  at most LYRICS_SUGGESTIONS_PER_DAY per UTC day (429)
// An activity that doesn't exist and one that belongs to another teacher both return 404.
//   POST   lyrics-visibility&id=  { visibility: 'public'|'private', authorName } → { activity }
//   GET    lyrics-library         { activities, admin }: every teacher's public activities
//                                  (LyricsLibraryItem[]; admins also see hidden ones)
//   GET    lyrics-library&id=     one of them, or the caller's own ({ activity, mine, admin });
//                                  others copy it with POST lyrics (the copy is private)
//   PUT    lyrics-library&id=     { hidden } admins only → { activities, admin }
//
// Tense Explorer settings (which tenses students see in Grammar Coach, docs/tense-explorer-design.md):
//   GET    tense-explorer[&studentId=]   { classSetting, studentSetting? } (null = not set)
//   PUT    tense-explorer                { tenses, allowCustomize, studentId? } → { setting }
//   DELETE tense-explorer[&studentId=]   remove the class setting or a student's override
// A studentId that isn't one of the caller's active students returns 404.
//
// Exam task maker (listening first; see api/_lib/examTasks.ts for every action):
//   exam-tasks, exam-task-publish, exam-task-generate, exam-task-revise, exam-task-audio, exam-task-share,
//   exam-task-review, teachers, teacher-pools
//   POST exam-source-search   { topic?, field, level, format? } → { sources, skipped, guardian, analysed, remaining }
//                             (api/_lib/sourceFinder.ts; one analysis call, counted as a task generation)
//
// Comprehension tests (reading/listening tests assigned to students; see api/_lib/compTests.ts):
//   comp-tests, comp-test-generate, comp-test-audio, comp-test-assign, comp-test-result
//
// Mini courses (units of coursebook-style modules assigned to students; see api/_lib/courses.ts):
//   courses, course-publish, course-units, course-modules, course-module-audio, course-blueprint,
//   course-module-generate, course-feedback, course-roleplay, course-fixes, course-assign,
//   course-visibility, course-library, course-admin (admins only)
//
// Club event editor (/admin/club-events; ADMINS ONLY, checked in api/_lib/clubEvents.ts):
//   club-events, club-event-duplicate, club-event-publish, club-event-restore, club-event-draft,
//   club-conversation-photo (a new conversation's picture, with the mini courses' image creator)

// AI task generation and TTS rendering can take tens of seconds.
export const config = { maxDuration: 60 }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CEFR = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

interface ActivityRow {
  id: string
  title: string
  artist: string
  video_url: string
  content: LyricsActivityContent
  visibility: LyricsVisibility
  author_name: string
  admin_hidden: boolean
  created_at: string
  updated_at: string
}

function toActivity(row: ActivityRow): LyricsActivity {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    videoUrl: row.video_url,
    content: row.content,
    visibility: row.visibility,
    authorName: row.author_name,
    adminHidden: row.admin_hidden,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function idFrom(req: VercelRequest): string {
  const id = req.query.id
  if (typeof id !== 'string' || !UUID_RE.test(id)) throw new HttpError(404, { error: 'Not found' })
  return id
}

function parseBody(req: VercelRequest) {
  try {
    return sanitizeLyricsActivity(req.body)
  } catch (err) {
    throw new HttpError(400, { error: err instanceof Error ? err.message : 'Invalid activity' })
  }
}

const LYRICS_COLUMNS = 'id, teacher_id, title, artist, video_url, content, visibility, author_name, admin_hidden, created_at, updated_at'

async function handleLyrics(req: VercelRequest, res: VercelResponse, teacherId: string) {
  const columns = LYRICS_COLUMNS

  if (req.method === 'GET' && req.query.id === undefined) {
    const { data, error } = await supabaseAdmin
      .from('teacher_lyrics_activities')
      .select('id, title, artist, content, visibility, updated_at')
      .eq('teacher_id', teacherId)
      .order('updated_at', { ascending: false })
    if (error) throw error
    const activities: LyricsActivitySummary[] = (data ?? []).map((r) => ({
      id: r.id as string,
      title: r.title as string,
      artist: r.artist as string,
      gapCount: Array.isArray((r.content as LyricsActivityContent | null)?.gaps) ? (r.content as LyricsActivityContent).gaps.length : 0,
      visibility: r.visibility as LyricsVisibility,
      updatedAt: r.updated_at as string,
    }))
    res.status(200).json({ activities })
    return
  }

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin
      .from('teacher_lyrics_activities')
      .select(columns)
      .eq('id', idFrom(req))
      .eq('teacher_id', teacherId)
      .maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, { error: 'Not found' })
    res.status(200).json({ activity: toActivity(data as ActivityRow) })
    return
  }

  if (req.method === 'POST') {
    const input = parseBody(req)
    const { data, error } = await supabaseAdmin
      .from('teacher_lyrics_activities')
      .insert({ teacher_id: teacherId, title: input.title, artist: input.artist, video_url: input.videoUrl, content: input.content })
      .select(columns)
      .single()
    if (error) throw error
    res.status(201).json({ activity: toActivity(data as ActivityRow) })
    return
  }

  if (req.method === 'PUT') {
    const id = idFrom(req)
    const input = parseBody(req)
    const { data, error } = await supabaseAdmin
      .from('teacher_lyrics_activities')
      .update({
        title: input.title,
        artist: input.artist,
        video_url: input.videoUrl,
        content: input.content,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('teacher_id', teacherId)
      .select(columns)
      .maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, { error: 'Not found' })
    res.status(200).json({ activity: toActivity(data as ActivityRow) })
    return
  }

  if (req.method === 'DELETE') {
    const { data, error } = await supabaseAdmin
      .from('teacher_lyrics_activities')
      .delete()
      .eq('id', idFrom(req))
      .eq('teacher_id', teacherId)
      .select('id')
    if (error) throw error
    if (!data || data.length === 0) throw new HttpError(404, { error: 'Not found' })
    res.status(200).json({ ok: true })
    return
  }

  throw new HttpError(405, { error: 'Method not allowed' })
}

/** Private (only the author) or public (every teacher's library, credited by authorName). */
async function handleLyricsVisibility(req: VercelRequest, res: VercelResponse, teacherId: string) {
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const body = (req.body ?? {}) as Record<string, unknown>
  if (body.visibility !== 'public' && body.visibility !== 'private') throw new HttpError(400, { error: 'visibility must be public or private' })
  const patch: Record<string, unknown> = { visibility: body.visibility }
  if (body.visibility === 'public') {
    try {
      patch.author_name = sanitizeLyricsAuthorName(body.authorName)
    } catch (err) {
      throw new HttpError(400, { error: err instanceof Error ? err.message : 'Invalid name' })
    }
  }
  // Not updated_at: that is the last edit of the activity itself.
  const { data, error } = await supabaseAdmin
    .from('teacher_lyrics_activities')
    .update(patch)
    .eq('id', idFrom(req))
    .eq('teacher_id', teacherId)
    .select(LYRICS_COLUMNS)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(404, { error: 'Not found' })
  res.status(200).json({ activity: toActivity(data as ActivityRow) })
}

/** At most this many activities in one library listing (newest edit first). */
const LYRICS_LIBRARY_MAX = 300
const ANSWER_MODES: AnswerMode[] = ['write', 'wordBank', 'choice']

async function listLyricsLibrary(teacherId: string, admin: boolean): Promise<LyricsLibraryItem[]> {
  let query = supabaseAdmin
    .from('teacher_lyrics_activities')
    // Only the parts of content the list shows (the lyrics can be long).
    .select('id, teacher_id, title, artist, author_name, admin_hidden, updated_at, gaps:content->gaps, answerMode:content->sheet->>answerMode')
    .eq('visibility', 'public')
  if (!admin) query = query.eq('admin_hidden', false)
  const { data, error } = await query.order('updated_at', { ascending: false }).limit(LYRICS_LIBRARY_MAX)
  if (error) throw error
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((r) => ({
    id: r.id as string,
    title: r.title as string,
    artist: r.artist as string,
    gapCount: Array.isArray(r.gaps) ? r.gaps.length : 0,
    answerMode: ANSWER_MODES.find((m) => m === r.answerMode) ?? 'write',
    authorName: r.author_name as string,
    mine: r.teacher_id === teacherId,
    hidden: r.admin_hidden as boolean,
    updatedAt: r.updated_at as string,
  }))
}

/**
 * The teachers' library of public activities. Another teacher's activity opens read-only (to
 * print, project or copy); an admin also sees hidden ones and can hide or unhide any.
 */
async function handleLyricsLibrary(req: VercelRequest, res: VercelResponse, teacherId: string) {
  const admin = (await getUserRole(teacherId)) === 'admin'

  if (req.method === 'GET' && req.query.id === undefined) {
    res.status(200).json({ activities: await listLyricsLibrary(teacherId, admin), admin })
    return
  }

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin.from('teacher_lyrics_activities').select(LYRICS_COLUMNS).eq('id', idFrom(req)).maybeSingle()
    if (error) throw error
    const row = data as (ActivityRow & { teacher_id: string }) | null
    const mine = row?.teacher_id === teacherId
    const listed = row?.visibility === 'public' && (!row.admin_hidden || admin)
    if (!row || !(mine || listed)) throw new HttpError(404, { error: 'Not found' })
    res.status(200).json({ activity: toActivity(row), mine, admin })
    return
  }

  if (req.method === 'PUT') {
    if (!admin) throw new HttpError(403, { error: 'Forbidden' })
    const hidden = (req.body ?? {}).hidden
    if (typeof hidden !== 'boolean') throw new HttpError(400, { error: 'hidden is required' })
    // Not updated_at: that is the author's last edit.
    const { data, error } = await supabaseAdmin
      .from('teacher_lyrics_activities')
      .update({ admin_hidden: hidden })
      .eq('id', idFrom(req))
      .eq('visibility', 'public')
      .select('id')
    if (error) throw error
    if (!data || data.length === 0) throw new HttpError(404, { error: 'Not found' })
    res.status(200).json({ activities: await listLyricsLibrary(teacherId, admin), admin })
    return
  }

  throw new HttpError(405, { error: 'Method not allowed' })
}

async function handleTenseExplorer(req: VercelRequest, res: VercelResponse, teacherId: string) {
  const rawStudentId = req.method === 'PUT' ? (req.body ?? {}).studentId : req.query.studentId
  let studentId: string | null = null
  if (rawStudentId !== undefined && rawStudentId !== null && rawStudentId !== '') {
    if (typeof rawStudentId !== 'string' || !UUID_RE.test(rawStudentId)) throw new HttpError(404, { error: 'Not found' })
    if (!(await isActiveStudent(teacherId, rawStudentId))) throw new HttpError(404, { error: 'Not found' })
    studentId = rawStudentId
  }

  if (req.method === 'GET') {
    const classSetting = await getTenseSetting(teacherId, null)
    if (!studentId) {
      res.status(200).json({ classSetting })
      return
    }
    res.status(200).json({ classSetting, studentSetting: await getTenseSetting(teacherId, studentId) })
    return
  }
  if (req.method === 'PUT') {
    let input
    try {
      input = sanitizeTenseSettingInput(req.body)
    } catch (err) {
      throw new HttpError(400, { error: err instanceof Error ? err.message : 'Invalid setting' })
    }
    res.status(200).json({ setting: await saveTenseSetting(teacherId, studentId, input) })
    return
  }
  if (req.method === 'DELETE') {
    await deleteTenseSetting(teacherId, studentId)
    res.status(200).json({ ok: true })
    return
  }
  throw new HttpError(405, { error: 'Method not allowed' })
}

async function handleLyricsSuggest(req: VercelRequest, res: VercelResponse, teacherId: string) {
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const body = (req.body ?? {}) as Record<string, unknown>

  const lyrics = typeof body.lyrics === 'string' ? body.lyrics : ''
  if (lyrics.length > LYRICS_MAX_LENGTH) throw new HttpError(400, { error: `lyrics is longer than ${LYRICS_MAX_LENGTH} characters` })
  const doc = tokenizeLyrics(lyrics)
  if (doc.words.length === 0) throw new HttpError(400, { error: 'lyrics is empty' })

  const goal = typeof body.goal === 'string' ? body.goal.trim().replace(/\s+/g, ' ') : ''
  if (goal.length > LYRICS_GOAL_MAX_LENGTH) throw new HttpError(400, { error: `goal is longer than ${LYRICS_GOAL_MAX_LENGTH} characters` })
  const count = typeof body.count === 'number' && Number.isInteger(body.count) ? body.count : NaN
  if (!(count >= 1 && count <= LYRICS_MAX_GAPS)) throw new HttpError(400, { error: `count must be 1–${LYRICS_MAX_GAPS}` })
  const level = typeof body.level === 'string' && CEFR.has(body.level) ? body.level : null

  const used = await suggestionsToday(teacherId)
  if (used >= LYRICS_SUGGESTIONS_PER_DAY) {
    throw new HttpError(429, { error: 'daily_limit', limit: LYRICS_SUGGESTIONS_PER_DAY })
  }

  let gaps
  try {
    gaps = await suggestLyricsGaps(doc, { goal, count, level }, teacherId)
  } catch (err) {
    console.error('Lyrics gap suggestion failed', err)
    throw new HttpError(502, { error: 'suggestion_failed' })
  }
  res.status(200).json({ gaps, remaining: Math.max(0, LYRICS_SUGGESTIONS_PER_DAY - used - 1) })
}

async function handleSourceSearch(req: VercelRequest, res: VercelResponse, teacherId: string) {
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const body = (req.body ?? {}) as Record<string, unknown>
  const topic = typeof body.topic === 'string' ? body.topic.trim().replace(/\s+/g, ' ').slice(0, 120) : ''
  const level = TASK_LEVELS.find((l) => l === body.level)
  // The topic is optional: without one, the exam field decides what is searched.
  if (!level) throw new HttpError(400, { error: 'level is required' })
  const field = EXAM_FIELDS.find((f) => f === body.field) ?? 'general'
  const format = LISTENING_FORMATS.find((f) => f === body.format)
  const used = await generationsToday(teacherId)
  if (used >= TASK_GENERATIONS_PER_DAY) throw new HttpError(429, { error: 'daily_limit', limit: TASK_GENERATIONS_PER_DAY })
  const result = await findSources({ topic, field, level, format }, teacherId)
  res.status(200).json({ ...result, remaining: Math.max(0, TASK_GENERATIONS_PER_DAY - used - (result.analysed ? 1 : 0)) })
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getUserFromRequest(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  try {
    if (!hasTeacherAccess(await getUserRole(user.id))) throw new HttpError(403, { error: 'Forbidden' })
    switch (req.query.action) {
      case 'lyrics':
        await handleLyrics(req, res, user.id)
        return
      case 'lyrics-visibility':
        await handleLyricsVisibility(req, res, user.id)
        return
      case 'lyrics-library':
        await handleLyricsLibrary(req, res, user.id)
        return
      case 'lyrics-suggest':
        await handleLyricsSuggest(req, res, user.id)
        return
      case 'tense-explorer':
        await handleTenseExplorer(req, res, user.id)
        return
      case 'exam-tasks':
        await handleExamTasks(req, res, user.id)
        return
      case 'exam-task-publish':
        await handlePublish(req, res, user.id)
        return
      case 'exam-task-generate':
        await handleGenerate(req, res, user.id)
        return
      case 'exam-task-revise':
        await handleRevise(req, res, user.id)
        return
      case 'exam-task-audio':
        await handleAudio(req, res, user.id)
        return
      case 'exam-task-share':
        await handleShare(req, res, user.id)
        return
      case 'exam-task-review':
        await handleReview(req, res, user.id)
        return
      case 'exam-source-search':
        await handleSourceSearch(req, res, user.id)
        return
      case 'comp-tests':
        await handleCompTests(req, res, user.id)
        return
      case 'comp-test-generate':
        await handleCompGenerate(req, res, user.id)
        return
      case 'comp-test-audio':
        await handleCompAudio(req, res, user.id)
        return
      case 'comp-test-assign':
        await handleCompAssign(req, res, user.id)
        return
      case 'comp-test-result':
        await handleCompResult(req, res, user.id)
        return
      case 'courses':
        await handleCourses(req, res, user.id)
        return
      case 'course-publish':
        await handleCoursePublish(req, res, user.id)
        return
      case 'course-units':
        await handleCourseUnits(req, res, user.id)
        return
      case 'course-modules':
        await handleCourseModules(req, res, user.id)
        return
      case 'course-module-audio':
        await handleCourseModuleAudio(req, res, user.id)
        return
      case 'course-module-image':
        await handleCourseModuleImage(req, res, user.id)
        return
      case 'course-preview-flag':
        await handleCoursePreviewFlag(req, res, user.id)
        return
      case 'course-module-fix':
        await handleCourseModuleFix(req, res, user.id)
        return
      case 'course-feedback':
        await handleCourseFeedback(req, res, user.id)
        return
      case 'course-roleplay':
        await handleCourseRoleplay(req, res, user.id)
        return
      case 'course-fixes':
        await handleCourseFixes(req, res, user.id)
        return
      case 'course-blueprint':
        await handleCourseBlueprint(req, res, user.id)
        return
      case 'course-module-generate':
        await handleCourseModuleGenerate(req, res, user.id)
        return
      case 'course-assign':
        await handleCourseAssign(req, res, user.id)
        return
      case 'course-visibility':
        await handleCourseVisibility(req, res, user.id)
        return
      case 'course-library':
        await handleCourseLibrary(req, res, user.id)
        return
      case 'course-admin':
        await handleCourseAdmin(req, res, user.id)
        return
      case 'course-rules':
        await handleCourseRules(req, res, user.id)
        return
      case 'club-events':
        await handleClubEvents(req, res, user.id)
        return
      case 'club-event-duplicate':
        await handleClubEventDuplicate(req, res, user.id)
        return
      case 'club-event-publish':
        await handleClubEventPublish(req, res, user.id)
        return
      case 'club-event-restore':
        await handleClubEventRestore(req, res, user.id)
        return
      case 'club-event-draft':
        await handleClubEventDraft(req, res, user.id)
        return
      case 'club-conversation-photo':
        await handleClubConversationPhoto(req, res, user.id)
        return
      case 'teachers':
        await handleTeachers(req, res, user.id)
        return
      case 'teacher-pools':
        await handlePools(req, res, user.id)
        return
      default:
        res.status(404).json({ error: 'Not found' })
    }
  } catch (err) {
    if (err instanceof HttpError) {
      res.status(err.status).json(err.body)
      return
    }
    console.error('api/teacher-tools failed', { action: req.query.action, error: err })
    res.status(500).json({ error: 'Something went wrong' })
  }
}

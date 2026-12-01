import type { VercelRequest, VercelResponse } from '@vercel/node'
import { supabaseAdmin } from './supabaseAdmin.js'
import { getUserRole } from './roles.js'
import { HttpError } from './examTasks.js'
import { CLUB_DRAFTS_PER_DAY, draftSection, draftsToday, parseDraftRequest } from './clubEventDraft.js'
import { ImageError, makeAiImage, storeOwnImage } from './courseImages.js'
import {
  CLUB_LIMITS,
  CLUB_PHOTO_PATH_RE,
  CLUB_PHOTO_PROMPT_MAX,
  clip,
  isClubConversationId,
  isIsoDate,
  newConversationId,
  newEventContent,
  programmeMinutes,
  publishProblems,
  sanitizeContent,
  sanitizeLevel,
  sanitizeLines,
  sanitizeParticipants,
  sanitizeRole,
  type ClubEvent,
  type ClubEventContent,
  type ClubEventMeta,
  type ClubEventSummary,
  type NewSituation,
  type SongProblem,
} from '../../src/lib/clubEvents.js'

// Club event editor (admin only; docs in api/teacher-tools.ts). Every action checks the admin
// role here: teacher access, which lets a caller into teacher-tools at all, is not enough.
//
// A new situation's playable conversation is a club_conversations row, kept in step with the
// event's content on every save: unpublished rows are written from the content (and deleted
// when the situation goes), published rows are locked and their stored version wins.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const EVENT_COLUMNS =
  'id, event_date, theme, level, expected_participants, status, content, first_published_at, archived_at, created_at, updated_at'

interface EventRow {
  id: string
  event_date: string
  theme: string
  level: string
  expected_participants: number
  status: 'draft' | 'published'
  content: unknown
  first_published_at: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
}

interface ConversationRow {
  id: string
  event_id: string | null
  title: string
  voice_gender: 'female' | 'male'
  role_a: unknown
  role_b: unknown
  lines: unknown
  published_at: string | null
  photo_path: string | null
}

const CONVERSATION_COLUMNS = 'id, event_id, title, voice_gender, role_a, role_b, lines, published_at, photo_path'

export async function requireAdmin(userId: string): Promise<void> {
  if ((await getUserRole(userId)) !== 'admin') throw new HttpError(403, { error: 'Forbidden' })
}

function eventIdFrom(req: VercelRequest): string {
  const id = req.query.id
  if (typeof id !== 'string' || !UUID_RE.test(id)) throw new HttpError(404, { error: 'Not found' })
  return id
}

function body(req: VercelRequest): Record<string, unknown> {
  const b = req.body
  return typeof b === 'object' && b !== null && !Array.isArray(b) ? (b as Record<string, unknown>) : {}
}

function toMeta(row: EventRow): ClubEventMeta {
  return {
    id: row.id,
    eventDate: row.event_date,
    theme: row.theme,
    level: sanitizeLevel(row.level) ?? 'B1',
    expectedParticipants: row.expected_participants,
    status: row.status,
    firstPublishedAt: row.first_published_at,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/** Published conversations replace the content's copy (locked); the rest are marked unlocked. */
function applyConversationRows(content: ClubEventContent, rows: ConversationRow[]): ClubEventContent {
  const byId = new Map(rows.map((r) => [r.id, r]))
  const situations = content.topic.situations.map((s) => {
    if (s.kind !== 'new') return s
    const row = byId.get(s.conversationId)
    const photoPath = row?.photo_path && CLUB_PHOTO_PATH_RE.test(row.photo_path) ? row.photo_path : ''
    if (!row?.published_at) return { ...s, locked: false, photoPath }
    const locked: NewSituation = {
      ...s,
      title: clip(row.title, CLUB_LIMITS.title),
      a: sanitizeRole(row.role_a),
      b: sanitizeRole(row.role_b),
      lines: sanitizeLines(row.lines),
      voiceGender: row.voice_gender,
      locked: true,
      photoPath,
    }
    return locked
  })
  return { ...content, topic: { ...content.topic, situations } }
}

function newSituationIds(content: ClubEventContent): string[] {
  return content.topic.situations.flatMap((s) => (s.kind === 'new' ? [s.conversationId] : []))
}

async function loadConversations(eventId: string, ids: string[]): Promise<ConversationRow[]> {
  // ids are checked against CONVERSATION_ID_RE by sanitizeContent, so they are safe in the filter.
  const filter = ids.length ? `event_id.eq.${eventId},id.in.(${ids.join(',')})` : `event_id.eq.${eventId}`
  const { data, error } = await supabaseAdmin.from('club_conversations').select(CONVERSATION_COLUMNS).or(filter)
  if (error) throw error
  return (data ?? []) as ConversationRow[]
}

async function toEvent(row: EventRow): Promise<ClubEvent> {
  const content = sanitizeContent(row.content, row.expected_participants)
  const rows = await loadConversations(row.id, newSituationIds(content))
  return { ...toMeta(row), content: applyConversationRows(content, rows) }
}

/** Writes the event's unpublished conversations from its content and drops the ones it no longer has. */
async function syncConversations(eventId: string, level: string, content: ClubEventContent): Promise<ClubEventContent> {
  const ids = newSituationIds(content)
  const rows = await loadConversations(eventId, ids)
  const byId = new Map(rows.map((r) => [r.id, r]))
  const upserts = []
  for (const s of content.topic.situations) {
    if (s.kind !== 'new') continue
    const row = byId.get(s.conversationId)
    if (row && row.event_id && row.event_id !== eventId) throw new HttpError(409, { error: 'conversation_in_use' })
    if (row?.published_at) continue
    upserts.push({
      id: s.conversationId,
      event_id: eventId,
      title: s.title || 'Untitled conversation',
      level,
      voice_gender: s.voiceGender,
      role_a: s.a,
      role_b: s.b,
      lines: s.lines,
    })
  }
  if (upserts.length) {
    const { error } = await supabaseAdmin.from('club_conversations').upsert(upserts)
    if (error) throw error
  }
  const staleRows = rows.filter((r) => r.event_id === eventId && !r.published_at && !ids.includes(r.id))
  const stale = staleRows.map((r) => r.id)
  if (stale.length) {
    const { error } = await supabaseAdmin.from('club_conversations').delete().in('id', stale).is('published_at', null)
    if (error) throw error
    await removePhotos(staleRows.map((r) => r.photo_path))
  }
  return applyConversationRows(content, await loadConversations(eventId, ids))
}

/** Whether the chosen lyrics activity can still be used: deleted, private or hidden by an admin. */
export async function songProblem(activityId: string | null, adminId: string): Promise<SongProblem> {
  if (!activityId) return null
  const { data, error } = await supabaseAdmin
    .from('teacher_lyrics_activities')
    .select('teacher_id, visibility, admin_hidden')
    .eq('id', activityId)
    .maybeSingle()
  if (error) throw error
  if (!data) return 'missing'
  if (data.teacher_id === adminId) return null
  if (data.visibility !== 'public') return 'private'
  if (data.admin_hidden) return 'hidden'
  return null
}

async function loadRow(id: string): Promise<EventRow> {
  const { data, error } = await supabaseAdmin.from('club_events').select(EVENT_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(404, { error: 'Not found' })
  return data as EventRow
}

interface EventFields {
  eventDate: string
  theme: string
  level: string
  expectedParticipants: number
}

function eventFields(b: Record<string, unknown>): EventFields {
  const level = sanitizeLevel(b.level)
  const participants = sanitizeParticipants(b.expectedParticipants)
  if (!isIsoDate(b.eventDate)) throw new HttpError(400, { error: 'invalid_date' })
  if (!level) throw new HttpError(400, { error: 'invalid_level' })
  if (!participants) throw new HttpError(400, { error: 'invalid_participants' })
  return { eventDate: b.eventDate, theme: clip(b.theme, CLUB_LIMITS.theme), level, expectedParticipants: participants }
}

async function respondEvent(res: VercelResponse, row: EventRow, adminId: string, status = 200) {
  const event = await toEvent(row)
  res.status(status).json({ event, songProblem: await songProblem(event.content.song.activityId, adminId) })
}

// GET club-events[&archived=1]   { events: ClubEventSummary[] } (newest date first)
// GET club-events&id=            { event, songProblem }
// POST club-events               { eventDate, theme, level, expectedParticipants } → { event, songProblem }
// PUT club-events&id=            { eventDate, theme, level, expectedParticipants, content, updatedAt } → { event, songProblem }
//                                409 stale when updatedAt isn't the stored one; a published event must stay
//                                publishable (422 { problems })
// DELETE club-events&id=         { result: 'deleted' | 'archived' }
export async function handleClubEvents(req: VercelRequest, res: VercelResponse, userId: string) {
  await requireAdmin(userId)

  if (req.method === 'GET' && req.query.id === undefined) {
    let query = supabaseAdmin.from('club_events').select(EVENT_COLUMNS).order('event_date', { ascending: false }).limit(200)
    if (req.query.archived !== '1') query = query.is('archived_at', null)
    const { data, error } = await query
    if (error) throw error
    const events: ClubEventSummary[] = ((data ?? []) as EventRow[]).map((row) => ({
      ...toMeta(row),
      programmeMinutes: programmeMinutes(sanitizeContent(row.content, row.expected_participants).minutes),
    }))
    res.status(200).json({ events })
    return
  }

  if (req.method === 'GET') {
    await respondEvent(res, await loadRow(eventIdFrom(req)), userId)
    return
  }

  if (req.method === 'POST') {
    const fields = eventFields(body(req))
    const { data, error } = await supabaseAdmin
      .from('club_events')
      .insert({
        event_date: fields.eventDate,
        theme: fields.theme,
        level: fields.level,
        expected_participants: fields.expectedParticipants,
        content: newEventContent(fields.expectedParticipants),
        created_by: userId,
      })
      .select(EVENT_COLUMNS)
      .single()
    if (error) throw error
    await respondEvent(res, data as EventRow, userId, 201)
    return
  }

  if (req.method === 'PUT') {
    const id = eventIdFrom(req)
    const b = body(req)
    const fields = eventFields(b)
    const current = await loadRow(id)
    if (b.updatedAt !== current.updated_at) throw new HttpError(409, { error: 'stale' })
    const content = await syncConversations(id, fields.level, sanitizeContent(b.content, fields.expectedParticipants))

    if (current.status === 'published') {
      const problems = publishProblems({ ...fields, level: sanitizeLevel(fields.level)!, content }, await songProblem(content.song.activityId, userId))
      if (problems.length) throw new HttpError(422, { error: 'published_incomplete', problems })
    }

    const { data, error } = await supabaseAdmin
      .from('club_events')
      .update({
        event_date: fields.eventDate,
        theme: fields.theme,
        level: fields.level,
        expected_participants: fields.expectedParticipants,
        content,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('updated_at', current.updated_at)
      .select(EVENT_COLUMNS)
      .maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(409, { error: 'stale' })
    await respondEvent(res, data as EventRow, userId)
    return
  }

  if (req.method === 'DELETE') {
    const id = eventIdFrom(req)
    const row = await loadRow(id)
    if (!row.first_published_at) {
      // Never published: nothing was printed, so it goes, with its (unpublished) conversations.
      const del = await supabaseAdmin.from('club_conversations').delete().eq('event_id', id).is('published_at', null).select('photo_path')
      if (del.error) throw del.error
      await removePhotos(((del.data ?? []) as { photo_path: string | null }[]).map((r) => r.photo_path))
      const { error } = await supabaseAdmin.from('club_events').delete().eq('id', id)
      if (error) throw error
      res.status(200).json({ result: 'deleted' })
      return
    }
    // Printed links (practice page, conversations) must keep working: archive instead.
    const now = new Date().toISOString()
    const { error } = await supabaseAdmin.from('club_events').update({ archived_at: now, status: 'draft', updated_at: now }).eq('id', id)
    if (error) throw error
    res.status(200).json({ result: 'archived' })
    return
  }

  throw new HttpError(405, { error: 'Method not allowed' })
}

// POST club-event-duplicate&id=   → { event, songProblem }: a draft copy; new situations get new conversation ids
export async function handleClubEventDuplicate(req: VercelRequest, res: VercelResponse, userId: string) {
  await requireAdmin(userId)
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const source = await toEvent(await loadRow(eventIdFrom(req)))
  const content: ClubEventContent = {
    ...source.content,
    topic: {
      ...source.content.topic,
      situations: source.content.topic.situations.map((s) =>
        s.kind === 'new' ? { ...s, conversationId: newConversationId(), locked: false } : s,
      ),
    },
  }
  const { data, error } = await supabaseAdmin
    .from('club_events')
    .insert({
      event_date: source.eventDate,
      theme: clip(`${source.theme} (copy)`, CLUB_LIMITS.theme),
      level: source.level,
      expected_participants: source.expectedParticipants,
      content,
      created_by: userId,
    })
    .select(EVENT_COLUMNS)
    .single()
  if (error) throw error
  const row = data as EventRow
  await syncConversations(row.id, row.level, content)
  await respondEvent(res, row, userId, 201)
}

// POST club-event-publish&id=   { publish: boolean } → { event, songProblem }
//   publish: 422 { problems } unless publishProblems() is empty; publishes the event's new
//   conversations for good and takes the event out of the archive. unpublish: back to draft
//   (conversations and the practice page stay reachable).
export async function handleClubEventPublish(req: VercelRequest, res: VercelResponse, userId: string) {
  await requireAdmin(userId)
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const id = eventIdFrom(req)
  const row = await loadRow(id)
  const now = new Date().toISOString()

  if (body(req).publish !== true) {
    const { data, error } = await supabaseAdmin
      .from('club_events')
      .update({ status: 'draft', updated_at: now })
      .eq('id', id)
      .select(EVENT_COLUMNS)
      .single()
    if (error) throw error
    await respondEvent(res, data as EventRow, userId)
    return
  }

  const event = await toEvent(row)
  const problems = publishProblems(event, await songProblem(event.content.song.activityId, userId))
  if (problems.length) throw new HttpError(422, { error: 'not_ready', problems })

  // Make sure every situation's row exists and matches, then publish them.
  const content = await syncConversations(id, event.level, event.content)
  const ids = newSituationIds(content)
  if (ids.length) {
    const { error } = await supabaseAdmin
      .from('club_conversations')
      .update({ published_at: now })
      .in('id', ids)
      .eq('event_id', id)
      .is('published_at', null)
    if (error) throw error
  }

  const { data, error } = await supabaseAdmin
    .from('club_events')
    .update({
      status: 'published',
      first_published_at: row.first_published_at ?? now,
      archived_at: null,
      updated_at: now,
    })
    .eq('id', id)
    .select(EVENT_COLUMNS)
    .single()
  if (error) throw error
  await respondEvent(res, data as EventRow, userId)
}

// POST club-event-restore&id=   → { event, songProblem }: back from the archive (as a draft)
export async function handleClubEventRestore(req: VercelRequest, res: VercelResponse, userId: string) {
  await requireAdmin(userId)
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const { data, error } = await supabaseAdmin
    .from('club_events')
    .update({ archived_at: null, updated_at: new Date().toISOString() })
    .eq('id', eventIdFrom(req))
    .select(EVENT_COLUMNS)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(404, { error: 'Not found' })
  await respondEvent(res, data as EventRow, userId)
}

// POST club-event-draft   { section, theme, level, participants, current, others? } → { draft, remaining }
//   at most CLUB_DRAFTS_PER_DAY per UTC day (429); 502 draft_failed when no model gave a usable reply
export async function handleClubEventDraft(req: VercelRequest, res: VercelResponse, userId: string) {
  await requireAdmin(userId)
  if (req.method !== 'POST') throw new HttpError(405, { error: 'Method not allowed' })
  const request = parseDraftRequest(req.body)
  const used = await draftsToday(userId)
  if (used >= CLUB_DRAFTS_PER_DAY) throw new HttpError(429, { error: 'daily_limit', limit: CLUB_DRAFTS_PER_DAY })
  let draft
  try {
    draft = await draftSection(request, userId)
  } catch (err) {
    if (err instanceof HttpError) throw err
    console.error('Club event draft failed', err)
    throw new HttpError(502, { error: 'draft_failed' })
  }
  res.status(200).json({ draft, remaining: Math.max(0, CLUB_DRAFTS_PER_DAY - used - 1) })
}

// --- Conversation pictures ----------------------------------------------------------------

/** Club conversation pictures share the mini courses' public bucket and image creator. */
const PHOTO_BUCKET = 'course-images'

async function removePhotos(paths: (string | null | undefined)[]): Promise<void> {
  const list = paths.filter((p): p is string => Boolean(p && CLUB_PHOTO_PATH_RE.test(p)))
  if (!list.length) return
  const { error } = await supabaseAdmin.storage.from(PHOTO_BUCKET).remove(list)
  if (error) console.warn('Club conversation photo cleanup failed', error)
}

/** A description for the image creator from role B's card (the person the learner talks to). */
export function defaultPhotoPrompt(row: { title: string; voice_gender: string; role_b: unknown }): string {
  const b = sanitizeRole(row.role_b)
  const who = row.voice_gender === 'male' ? 'a man' : 'a woman'
  const persona = b.persona ? `, ${b.persona.replace(/^the\s+/i, '').toLowerCase()}` : ''
  return clip(`Friendly portrait of ${who}${persona}, upper body, looking at the viewer, in a setting that fits "${row.title}"`, CLUB_PHOTO_PROMPT_MAX)
}

// POST club-conversation-photo&id=<conversation id>   { mode: 'ai', prompt? } | { mode: 'upload', data, type }
//                                                      → { photoPath, photoPrompt }
// DELETE club-conversation-photo&id=<conversation id>  → { photoPath: '' }
//   The conversation must be saved (409 save_first). Published ones may change their picture: the
//   printed cards don't show it.
export async function handleClubConversationPhoto(req: VercelRequest, res: VercelResponse, userId: string) {
  await requireAdmin(userId)
  const id = req.query.id
  if (typeof id !== 'string' || !isClubConversationId(id)) throw new HttpError(404, { error: 'Not found' })
  const { data, error } = await supabaseAdmin
    .from('club_conversations')
    .select('id, title, voice_gender, role_b, photo_path, photo_prompt')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(409, { error: 'save_first' })
  const row = data as { id: string; title: string; voice_gender: string; role_b: unknown; photo_path: string | null; photo_prompt: string | null }

  let photoPath: string | null = null
  let photoPrompt: string | null = row.photo_prompt
  if (req.method === 'DELETE') {
    photoPath = null
  } else if (req.method === 'POST') {
    const b = body(req)
    try {
      if (b.mode === 'upload') {
        if (typeof b.data !== 'string' || typeof b.type !== 'string') throw new HttpError(400, { error: 'data and type are required' })
        photoPath = (await storeOwnImage(id, b.data, b.type, row.title)).path
      } else {
        const prompt = clip(b.prompt, CLUB_PHOTO_PROMPT_MAX) || row.photo_prompt || defaultPhotoPrompt(row)
        const image = await makeAiImage(id, prompt, row.title)
        photoPath = image.path
        photoPrompt = image.prompt
      }
    } catch (err) {
      if (err instanceof HttpError) throw err
      if (err instanceof ImageError && b.mode === 'upload') throw new HttpError(400, { error: 'bad_image' })
      console.error('Club conversation photo failed', err)
      throw new HttpError(502, { error: 'image_failed' })
    }
  } else {
    throw new HttpError(405, { error: 'Method not allowed' })
  }

  const { error: upError } = await supabaseAdmin.from('club_conversations').update({ photo_path: photoPath, photo_prompt: photoPrompt }).eq('id', id)
  if (upError) throw upError
  if (row.photo_path && row.photo_path !== photoPath) await removePhotos([row.photo_path])
  res.status(200).json({ photoPath: photoPath ?? '', photoPrompt: photoPrompt ?? '' })
}

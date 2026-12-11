import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getUserFromRequest, supabaseAdmin } from '../_lib/supabaseAdmin.js'
import { getUserRole } from '../_lib/roles.js'
import { buildUsageSnapshot } from '../_lib/usageSnapshot.js'
import { isManualMeterId } from '../../src/lib/usageLimits.js'
import { randomBytes } from 'node:crypto'
import { FeedbackError, countNewFeedback, listFeedback, updateFeedback } from '../_lib/feedback.js'
import { listClientErrors, updateClientError } from '../_lib/clientErrors.js'
import { BackupError, loadBackupCatalog, loadBackupRows, logBackup } from '../_lib/backup.js'

// Multiplexed by ?resource= (default: connections overview) to stay under Vercel Hobby's
// 12-serverless-function cap — do not add new files directly under api/.

async function resolveEmail(userId: string): Promise<string> {
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId)
  return data.user?.email ?? 'unknown'
}

async function handleUsage(res: VercelResponse) {
  try {
    res.status(200).json(await buildUsageSnapshot())
  } catch (err) {
    console.error('Failed to build usage snapshot', err)
    res.status(500).json({ error: 'Failed to load usage' })
  }
}

async function handleUsageManual(req: VercelRequest, res: VercelResponse, userId: string) {
  const { meterId, value } = (req.body ?? {}) as { meterId?: unknown; value?: unknown }
  if (!isManualMeterId(meterId)) {
    res.status(400).json({ error: 'Unknown meter' })
    return
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    res.status(400).json({ error: 'Value must be a non-negative number' })
    return
  }
  const { error } = await supabaseAdmin
    .from('usage_manual_entries')
    .upsert({ meter_id: meterId, value, updated_at: new Date().toISOString(), updated_by: userId })
  if (error) {
    console.error('Failed to save manual meter', error)
    res.status(500).json({ error: 'Failed to save value' })
    return
  }
  res.status(200).json({ ok: true })
}

interface QrStatsRow {
  id: string
  slug: string
  label: string
  created_at: string
  scans: number
  unique_visitors: number
  scans_7d: number
  last_scan_at: string | null
  signups: number
  confirmed_signups: number
}

async function handleQr(res: VercelResponse) {
  const [{ data: stats, error }, { data: signups }] = await Promise.all([
    supabaseAdmin.rpc('admin_qr_stats'),
    supabaseAdmin
      .from('qr_signups')
      .select('user_id, qr_code_id, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
  ])
  if (error) {
    console.error('Failed to load QR stats', error)
    res.status(500).json({ error: 'Failed to load QR codes' })
    return
  }

  const codes = ((stats ?? []) as QrStatsRow[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    label: row.label,
    createdAt: row.created_at,
    scans: Number(row.scans),
    uniqueVisitors: Number(row.unique_visitors),
    scans7d: Number(row.scans_7d),
    lastScanAt: row.last_scan_at,
    signups: Number(row.signups),
    confirmedSignups: Number(row.confirmed_signups),
  }))

  const recentSignups = await Promise.all(
    (signups ?? []).map(async (s) => ({
      email: await resolveEmail(s.user_id),
      codeId: s.qr_code_id,
      createdAt: s.created_at,
    })),
  )

  res.status(200).json({ codes, recentSignups })
}

// Short, unambiguous slugs (no 0/o/1/l) keep the QR code small and the link easy to type.
const SLUG_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

function randomSlug(): string {
  const bytes = randomBytes(6)
  return Array.from(bytes, (b) => SLUG_ALPHABET[b % SLUG_ALPHABET.length]).join('')
}

async function handleQrCreate(req: VercelRequest, res: VercelResponse, userId: string) {
  const { label } = (req.body ?? {}) as { label?: unknown }
  const trimmed = typeof label === 'string' ? label.trim() : ''
  if (!trimmed || trimmed.length > 80) {
    res.status(400).json({ error: 'Label must be 1–80 characters' })
    return
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabaseAdmin
      .from('qr_codes')
      .insert({ slug: randomSlug(), label: trimmed, created_by: userId })
    if (!error) return handleQr(res)
    if (error.code !== '23505') {
      console.error('Failed to create QR code', error)
      break
    }
  }
  res.status(500).json({ error: 'Failed to create QR code' })
}

// Secret Carol of the Bells jam codes (/bells). Browsers check a code via check_jam_code().
async function handleJam(res: VercelResponse) {
  const { data, error } = await supabaseAdmin
    .from('jam_codes')
    .select('id, code, label, active, expires_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) {
    console.error('Failed to load jam codes', error)
    res.status(500).json({ error: 'Failed to load codes' })
    return
  }
  res.status(200).json({
    codes: (data ?? []).map((row) => ({
      id: row.id,
      code: row.code,
      label: row.label,
      active: row.active,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    })),
  })
}

// Uppercase, no 0/O/1/I/L, so a code read off a slide is easy to type.
const JAM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function randomJamCode(): string {
  const bytes = randomBytes(5)
  return 'BELLS-' + Array.from(bytes, (b) => JAM_ALPHABET[b % JAM_ALPHABET.length]).join('')
}

async function handleJamCreate(req: VercelRequest, res: VercelResponse, userId: string) {
  const { label, days } = (req.body ?? {}) as { label?: unknown; days?: unknown }
  const trimmed = typeof label === 'string' ? label.trim() : ''
  if (!trimmed || trimmed.length > 80) {
    res.status(400).json({ error: 'Label must be 1–80 characters' })
    return
  }
  // 0 = never expires; otherwise 1–60 days.
  const dayCount = typeof days === 'number' && Number.isInteger(days) ? days : 7
  if (dayCount < 0 || dayCount > 60) {
    res.status(400).json({ error: 'Days must be 0–60' })
    return
  }
  const expiresAt = dayCount === 0 ? null : new Date(Date.now() + dayCount * 86_400_000).toISOString()
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabaseAdmin
      .from('jam_codes')
      .insert({ code: randomJamCode(), label: trimmed, expires_at: expiresAt, created_by: userId })
    if (!error) return handleJam(res)
    if (error.code !== '23505') {
      console.error('Failed to create jam code', error)
      break
    }
  }
  res.status(500).json({ error: 'Failed to create code' })
}

async function handleJamUpdate(req: VercelRequest, res: VercelResponse) {
  const { id, active } = (req.body ?? {}) as { id?: unknown; active?: unknown }
  if (typeof id !== 'string' || typeof active !== 'boolean') {
    res.status(400).json({ error: 'id and active are required' })
    return
  }
  const { error } = await supabaseAdmin.from('jam_codes').update({ active }).eq('id', id)
  if (error) {
    console.error('Failed to update jam code', error)
    res.status(500).json({ error: 'Failed to update code' })
    return
  }
  return handleJam(res)
}

// Video songs for the jam's song menu (jam_songs, 20261209120000_bells_jam_songs.sql).
const JAM_METERS = ['2/4', '3/4', '4/4', '6/8', '12/8']

async function handleJamSongs(res: VercelResponse) {
  const { data, error } = await supabaseAdmin
    .from('jam_songs')
    .select('id, title, artist, youtube_id, meter, bpm, first_beat, key_name, chords, active, sort_order')
    .order('sort_order')
    .order('created_at')
  if (error) {
    console.error('Failed to load jam songs', error)
    res.status(500).json({ error: 'Failed to load songs' })
    return
  }
  res.status(200).json({
    songs: (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      artist: row.artist,
      youtubeId: row.youtube_id,
      meter: row.meter,
      bpm: Number(row.bpm),
      firstBeat: Number(row.first_beat),
      key: row.key_name,
      chords: row.chords,
      active: row.active,
      sortOrder: row.sort_order,
    })),
  })
}

/** Creates a song (no id) or changes one; the body carries every field. */
async function handleJamSongSave(req: VercelRequest, res: VercelResponse, userId: string) {
  const b = (req.body ?? {}) as Record<string, unknown>
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  const title = text(b.title, 80)
  const youtubeId = text(b.youtubeId, 11)
  const meter = typeof b.meter === 'string' && JAM_METERS.includes(b.meter) ? b.meter : null
  const bpm = typeof b.bpm === 'number' ? Math.round(b.bpm * 10) / 10 : NaN
  const firstBeat = typeof b.firstBeat === 'number' ? Math.round(b.firstBeat * 100) / 100 : NaN
  if (!title || !/^[A-Za-z0-9_-]{11}$/.test(youtubeId) || !meter || !(bpm >= 30 && bpm <= 240) || !(firstBeat >= 0 && firstBeat <= 600)) {
    res.status(400).json({ error: 'Title, a YouTube link, meter, bpm 30–240 and first beat 0–600 s are required' })
    return
  }
  const row = {
    title,
    artist: text(b.artist, 80),
    youtube_id: youtubeId,
    meter,
    bpm,
    first_beat: firstBeat,
    key_name: text(b.key, 12),
    chords: text(b.chords, 4000),
    active: b.active !== false,
    sort_order: typeof b.sortOrder === 'number' && Number.isInteger(b.sortOrder) ? b.sortOrder : 0,
  }
  const { error } =
    typeof b.id === 'string'
      ? await supabaseAdmin.from('jam_songs').update(row).eq('id', b.id)
      : await supabaseAdmin.from('jam_songs').insert({ ...row, created_by: userId })
  if (error) {
    console.error('Failed to save jam song', error)
    res.status(500).json({ error: 'Failed to save song' })
    return
  }
  return handleJamSongs(res)
}

async function handleFeedback(res: VercelResponse, run: () => Promise<unknown>, failure: string) {
  try {
    res.status(200).json(await run())
  } catch (err) {
    if (err instanceof FeedbackError) {
      res.status(err.status).json({ error: err.message })
      return
    }
    console.error(failure, err)
    res.status(500).json({ error: failure })
  }
}

async function handleBackup(res: VercelResponse, run: () => Promise<unknown>, failure: string) {
  try {
    res.status(200).json(await run())
  } catch (err) {
    if (err instanceof BackupError) {
      res.status(err.status).json({ error: err.message })
      return
    }
    console.error(failure, err)
    res.status(500).json({ error: failure })
  }
}

const METHODS: Record<string, string> = { 'usage-manual': 'PUT', 'qr-create': 'POST', 'jam-create': 'POST', 'jam-update': 'PATCH', 'jam-song-save': 'POST', 'feedback-update': 'PATCH', 'client-error-update': 'PATCH', 'backup-log': 'POST' }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const resource = req.query.resource
  const expectedMethod = (typeof resource === 'string' && METHODS[resource]) || 'GET'
  if (req.method !== expectedMethod) {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const user = await getUserFromRequest(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const role = await getUserRole(user.id)
  if (role !== 'admin') {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  if (resource === 'usage') return handleUsage(res)
  if (resource === 'usage-manual') return handleUsageManual(req, res, user.id)
  if (resource === 'qr') return handleQr(res)
  if (resource === 'qr-create') return handleQrCreate(req, res, user.id)
  if (resource === 'jam') return handleJam(res)
  if (resource === 'jam-create') return handleJamCreate(req, res, user.id)
  if (resource === 'jam-update') return handleJamUpdate(req, res)
  if (resource === 'jam-songs') return handleJamSongs(res)
  if (resource === 'jam-song-save') return handleJamSongSave(req, res, user.id)
  if (resource === 'feedback') {
    return handleFeedback(res, async () => ({ reports: await listFeedback() }), 'Failed to load reports')
  }
  if (resource === 'feedback-count') {
    return handleFeedback(res, async () => ({ new: await countNewFeedback() }), 'Failed to count reports')
  }
  if (resource === 'feedback-update') {
    return handleFeedback(res, async () => ({ report: await updateFeedback(req.body) }), 'Failed to update report')
  }
  if (resource === 'client-errors') {
    return handleFeedback(res, async () => ({ errors: await listClientErrors() }), 'Failed to load errors')
  }
  if (resource === 'client-error-update') {
    return handleFeedback(res, async () => ({ clientError: await updateClientError(req.body) }), 'Failed to update error')
  }
  if (resource === 'backup') return handleBackup(res, loadBackupCatalog, 'Failed to load the backup tables')
  if (resource === 'backup-rows') {
    return handleBackup(res, () => loadBackupRows(req.query), 'Failed to load backup rows')
  }
  if (resource === 'backup-log') {
    return handleBackup(res, () => logBackup(req.body, user.id), 'Failed to record the backup')
  }

  const [{ data: links }, { data: attempts }] = await Promise.all([
    supabaseAdmin
      .from('teacher_student_links')
      .select('teacher_id, student_id, status, created_at, revoked_at')
      .order('created_at', { ascending: false })
      .limit(200),
    supabaseAdmin
      .from('connection_attempts')
      .select('attempted_by, attempted_code, reason, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  const connections = await Promise.all(
    (links ?? []).map(async (link) => ({
      teacherEmail: await resolveEmail(link.teacher_id),
      studentEmail: await resolveEmail(link.student_id),
      status: link.status,
      createdAt: link.created_at,
      revokedAt: link.revoked_at,
    })),
  )

  const failedAttempts = await Promise.all(
    (attempts ?? []).map(async (attempt) => ({
      attemptedByEmail: await resolveEmail(attempt.attempted_by),
      attemptedCode: attempt.attempted_code,
      reason: attempt.reason,
      createdAt: attempt.created_at,
    })),
  )

  res.status(200).json({ connections, failedAttempts })
}

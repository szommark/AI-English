import { supabase } from './supabase'
import type { ModelFeature, ModelId } from './models'
import type { AdminUsageSnapshot, ManualMeterId } from './usageLimits'
import type { BackupCatalog } from './backup'

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface AdminConnection {
  teacherEmail: string
  studentEmail: string
  status: string
  createdAt: string
  revokedAt: string | null
}

export interface AdminFailedAttempt {
  attemptedByEmail: string
  attemptedCode: string
  reason: string
  createdAt: string
}

export interface AdminOverview {
  connections: AdminConnection[]
  failedAttempts: AdminFailedAttempt[]
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview', { headers })
  if (!res.ok) throw new Error('Failed to load admin overview')
  return res.json()
}

export interface AdminPersona {
  id: string
  display_name: string
  description: string
  prompt_text: string
  enabled_for_students: boolean
  enabled_for_teachers: boolean
  is_builtin: boolean
  created_at: string
}

export interface CreatePersonaInput {
  displayName: string
  description?: string
  promptText: string
  enabledForStudents?: boolean
  enabledForTeachers?: boolean
}

export interface UpdatePersonaInput {
  displayName?: string
  description?: string
  promptText?: string
  enabledForStudents?: boolean
  enabledForTeachers?: boolean
}

// Personas and model settings are both served from /api/personas — see the comment
// at the top of api/personas.ts for why they're multiplexed onto one route.

export async function fetchAdminPersonas(): Promise<AdminPersona[]> {
  const headers = await authHeader()
  const res = await fetch('/api/personas?admin=1', { headers })
  if (!res.ok) throw new Error('Failed to load personas')
  const body = await res.json()
  return body.personas ?? []
}

export async function createAdminPersona(input: CreatePersonaInput): Promise<AdminPersona> {
  const headers = await authHeader()
  const res = await fetch('/api/personas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error('Failed to create persona')
  const body = await res.json()
  return body.persona
}

export async function updateAdminPersona(id: string, input: UpdatePersonaInput): Promise<AdminPersona> {
  const headers = await authHeader()
  const res = await fetch('/api/personas', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ id, ...input }),
  })
  if (!res.ok) throw new Error('Failed to update persona')
  const body = await res.json()
  return body.persona
}

export type ModelSettings = Record<ModelFeature, ModelId>

/** The chosen model per feature, plus the models whose API key is set on the server. */
export async function fetchModelSettings(): Promise<{ settings: ModelSettings; available: ModelId[] }> {
  const headers = await authHeader()
  const res = await fetch('/api/personas?resource=models', { headers })
  if (!res.ok) throw new Error('Failed to load model settings')
  const body = await res.json()
  return { settings: body.settings, available: Array.isArray(body.available) ? body.available : [] }
}

export async function updateModelSettings(settings: Partial<ModelSettings>): Promise<void> {
  const headers = await authHeader()
  const res = await fetch('/api/personas?resource=models', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(settings),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error ?? 'Failed to save model settings')
  }
}

// Usage snapshot and manual meter values are served from /api/admin/overview?resource=…
// (multiplexed there to stay under Vercel Hobby's function cap).

export async function fetchAdminUsage(): Promise<AdminUsageSnapshot> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=usage', { headers })
  if (!res.ok) throw new Error('Failed to load usage')
  return res.json()
}

export async function saveManualMeter(meterId: ManualMeterId, value: number): Promise<void> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=usage-manual', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ meterId, value }),
  })
  if (!res.ok) throw new Error('Failed to save value')
}

// QR codes pointing at avln.hu, with scan and sign-up counts (also on /api/admin/overview).

export interface AdminQrCode {
  id: string
  slug: string
  label: string
  createdAt: string
  scans: number
  uniqueVisitors: number
  scans7d: number
  lastScanAt: string | null
  signups: number
  confirmedSignups: number
}

export interface AdminQrSignup {
  email: string
  codeId: string
  createdAt: string
}

export interface AdminQrData {
  codes: AdminQrCode[]
  recentSignups: AdminQrSignup[]
}

export async function fetchAdminQr(): Promise<AdminQrData> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=qr', { headers })
  if (!res.ok) throw new Error('Failed to load QR codes')
  return res.json()
}

export async function createAdminQr(label: string): Promise<AdminQrData> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=qr-create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ label }),
  })
  if (!res.ok) throw new Error('Failed to create QR code')
  return res.json()
}

/** Secret Carol of the Bells jam codes (/bells), made on the admin overview. */
export interface AdminJamCode {
  id: string
  code: string
  label: string
  active: boolean
  expiresAt: string | null
  createdAt: string
}

export interface AdminJamData {
  codes: AdminJamCode[]
}

export async function fetchAdminJam(): Promise<AdminJamData> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=jam', { headers })
  if (!res.ok) throw new Error('Failed to load jam codes')
  return res.json()
}

/** days: 0 = never expires. */
export async function createAdminJam(label: string, days: number): Promise<AdminJamData> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=jam-create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ label, days }),
  })
  if (!res.ok) throw new Error('Failed to create jam code')
  return res.json()
}

/** A video song in the jam's song menu. */
export interface AdminJamSong {
  id?: string
  title: string
  artist: string
  youtubeId: string
  meter: '2/4' | '3/4' | '4/4' | '6/8' | '12/8'
  bpm: number
  /** Seconds into the video where bar 1 begins. */
  firstBeat: number
  key: string
  chords: string
  active: boolean
  sortOrder: number
}

export async function fetchAdminJamSongs(): Promise<{ songs: AdminJamSong[] }> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=jam-songs', { headers })
  if (!res.ok) throw new Error('Failed to load jam songs')
  return res.json()
}

/** Creates the song (no id) or saves changes to it; returns the whole list. */
export async function saveAdminJamSong(song: AdminJamSong): Promise<{ songs: AdminJamSong[] }> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=jam-song-save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(song),
  })
  if (!res.ok) throw new Error('Failed to save jam song')
  return res.json()
}

export interface AdminBackupRecord {
  format: 'sql' | 'csv'
  tables: number
  rows: number
  bytes: number
  createdAt: string
  by: string
}

export async function fetchAdminBackupCatalog(): Promise<{ catalog: BackupCatalog; recent: AdminBackupRecord[] }> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=backup', { headers })
  if (!res.ok) throw new Error('Failed to load backup tables')
  return res.json()
}

/** Every row of one table (JSON text per row), fetched a reply at a time. */
export async function fetchAdminBackupRows(schema: string, table: string): Promise<string[]> {
  const headers = await authHeader()
  const rows: string[] = []
  let offset: number | null = 0
  while (offset !== null) {
    const params = new URLSearchParams({ resource: 'backup-rows', schema, table, offset: String(offset) })
    const res = await fetch(`/api/admin/overview?${params}`, { headers })
    if (!res.ok) throw new Error(`Failed to load ${schema}.${table}`)
    const page = (await res.json()) as { rows: string[]; nextOffset: number | null }
    rows.push(...page.rows)
    offset = page.nextOffset
  }
  return rows
}

export async function logAdminBackup(entry: { format: 'sql' | 'csv'; tables: number; rows: number; bytes: number }): Promise<void> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=backup-log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(entry),
  })
  if (!res.ok) throw new Error('Failed to record backup')
}

export async function setAdminJamActive(id: string, active: boolean): Promise<AdminJamData> {
  const headers = await authHeader()
  const res = await fetch('/api/admin/overview?resource=jam-update', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ id, active }),
  })
  if (!res.ok) throw new Error('Failed to update jam code')
  return res.json()
}

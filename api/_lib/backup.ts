import { supabaseAdmin } from './supabaseAdmin.js'

// Admin data backup (api/admin/overview.ts ?resource=backup*). The browser builds the .sql / CSV
// .zip itself from these pieces: Vercel caps one response at 4.5 MB, so rows come a page at a time.
// The SQL functions live in supabase/migrations/20261212120000_admin_backup.sql.

export class BackupError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

// The widest rows today (course modules and attempts) are about 10 KB, so one page stays near 1 MB.
const PAGE_ROWS = 100
// Stop adding pages once a reply holds this much row JSON: with one more page and the escaping
// JSON adds around each row string it stays well under the 4.5 MB cap.
const REPLY_BUDGET_CHARS = 1_500_000

export async function loadBackupCatalog() {
  const [{ data: catalog, error }, { data: log, error: logError }] = await Promise.all([
    supabaseAdmin.rpc('admin_backup_catalog'),
    supabaseAdmin
      .from('admin_backup_log')
      .select('format, table_count, row_count, byte_count, created_at, created_by')
      .order('created_at', { ascending: false })
      .limit(5),
  ])
  if (error) throw error
  if (logError) throw logError

  const emails = new Map<string, string>()
  for (const id of new Set((log ?? []).map((l) => l.created_by).filter((id): id is string => !!id))) {
    const { data } = await supabaseAdmin.auth.admin.getUserById(id)
    emails.set(id, data.user?.email ?? 'unknown')
  }

  return {
    catalog,
    recent: (log ?? []).map((l) => ({
      format: l.format as 'sql' | 'csv',
      tables: l.table_count,
      rows: l.row_count,
      bytes: Number(l.byte_count),
      createdAt: l.created_at,
      by: l.created_by ? emails.get(l.created_by) ?? 'unknown' : 'deleted user',
    })),
  }
}

export async function loadBackupRows(query: Record<string, unknown>) {
  const schema = typeof query.schema === 'string' ? query.schema : ''
  const table = typeof query.table === 'string' ? query.table : ''
  const offset = Number(query.offset ?? 0)
  if (!schema || !table || !Number.isInteger(offset) || offset < 0) {
    throw new BackupError(400, 'Bad table or offset')
  }

  const rows: string[] = []
  let chars = 0
  let next = offset
  for (;;) {
    const { data, error } = await supabaseAdmin.rpc('admin_backup_rows', {
      p_schema: schema,
      p_table: table,
      p_offset: next,
      p_limit: PAGE_ROWS,
    })
    if (error) {
      if (error.code === '22023') throw new BackupError(400, error.message)
      throw error
    }
    const page = (data ?? []) as string[]
    rows.push(...page)
    next += page.length
    chars += page.reduce((sum, r) => sum + r.length, 0)
    if (page.length < PAGE_ROWS) return { rows, nextOffset: null }
    if (chars >= REPLY_BUDGET_CHARS) return { rows, nextOffset: next }
  }
}

export async function logBackup(body: unknown, userId: string) {
  const { format, tables, rows, bytes } = (body ?? {}) as Record<string, unknown>
  const counts = [tables, rows, bytes]
  if ((format !== 'sql' && format !== 'csv') || !counts.every((n) => Number.isInteger(n) && (n as number) >= 0)) {
    throw new BackupError(400, 'Bad backup summary')
  }
  const { error } = await supabaseAdmin.from('admin_backup_log').insert({
    created_by: userId,
    format,
    table_count: tables,
    row_count: rows,
    byte_count: bytes,
  })
  if (error) throw error
  return { ok: true }
}

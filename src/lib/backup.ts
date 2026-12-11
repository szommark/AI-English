// Admin data backup: builds the .sql file and the CSV .zip in the browser from the rows the admin
// API hands out a page at a time (see api/_lib/backup.ts and the admin_backup_* SQL functions).

import { buildZip } from './zipStore'

export interface BackupColumn {
  name: string
  /** A generated column: written to the CSV, left out of the INSERT. */
  skip: boolean
}

export interface BackupTable {
  schema: string
  table: string
  columns: BackupColumn[]
  rows: number
  /** Tables this one points at through a foreign key, as "schema.table". */
  parents: string[]
  /** Identity / serial columns whose sequence is moved past the restored ids. */
  sequenceColumns: string[]
  /** storage.objects: a list of the stored files, for the CSV only. */
  csvOnly: boolean
}

export interface BackupCatalog {
  generatedAt: string
  tables: BackupTable[]
}

/** Each table's rows, each row the JSON text Postgres produced (to_jsonb(row)::text). */
export type BackupRows = Map<string, string[]>

export const tableKey = (t: { schema: string; table: string }) => `${t.schema}.${t.table}`

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`
const qualified = (t: BackupTable) => `${ident(t.schema)}.${ident(t.table)}`
const literal = (text: string) => `'${text.replace(/'/g, "''")}'`

/**
 * Parents before children (auth.users before profiles, courses before units...), so a restore
 * also works where foreign keys stay checked. Tables in a cycle keep their name order at the end.
 */
export function orderTables(tables: BackupTable[]): BackupTable[] {
  const byKey = new Map(tables.map((t) => [tableKey(t), t]))
  const done = new Set<string>()
  const ordered: BackupTable[] = []
  const sorted = [...tables].sort((a, b) => tableKey(a).localeCompare(tableKey(b)))
  let progress = true
  while (progress) {
    progress = false
    for (const t of sorted) {
      const key = tableKey(t)
      if (done.has(key)) continue
      if (t.parents.every((p) => p === key || done.has(p) || !byKey.has(p))) {
        done.add(key)
        ordered.push(t)
        progress = true
      }
    }
  }
  for (const t of sorted) if (!done.has(tableKey(t))) ordered.push(t)
  return ordered
}

// One INSERT carries at most this many rows / characters, so the SQL editor and psql stay happy.
const CHUNK_ROWS = 500
const CHUNK_CHARS = 1_000_000

function insertStatements(t: BackupTable, rows: string[]): string[] {
  const cols = t.columns.filter((c) => !c.skip).map((c) => ident(c.name)).join(', ')
  const out: string[] = []
  let chunk: string[] = []
  let chars = 0
  const flush = () => {
    if (!chunk.length) return
    out.push(
      `insert into ${qualified(t)} (${cols})\noverriding system value\n` +
        `select ${cols} from jsonb_populate_recordset(null::${qualified(t)}, ${literal(`[${chunk.join(',')}]`)}::jsonb)\n` +
        `on conflict do nothing;\n`,
    )
    chunk = []
    chars = 0
  }
  for (const row of rows) {
    if (chunk.length >= CHUNK_ROWS || (chunk.length && chars + row.length > CHUNK_CHARS)) flush()
    chunk.push(row)
    chars += row.length
  }
  flush()
  return out
}

export interface BackupSummary {
  tables: number
  rows: number
}

/** The .sql backup as text chunks, ready for `new Blob(parts)`. */
export function buildSqlBackup(catalog: BackupCatalog, rows: BackupRows, now = new Date()): { parts: string[]; summary: BackupSummary } {
  const tables = orderTables(catalog.tables.filter((t) => !t.csvOnly))
  const total = tables.reduce((sum, t) => sum + (rows.get(tableKey(t))?.length ?? 0), 0)
  const parts: string[] = [
    `-- Avalon data backup, ${now.toISOString()}\n`,
    `-- ${tables.length} tables, ${total} rows: every public table, auth.users and auth.identities.\n`,
    `--\n`,
    `-- Not included: passwords and sign-in tokens (after a restore people use "Forgot password?"),\n`,
    `-- the table definitions (they are the files in supabase/migrations), and the storage files\n`,
    `-- (audio, images; the CSV backup lists them in storage.objects.csv).\n`,
    `--\n`,
    `-- Restore into an empty project: run every supabase/migrations file in order, then this file\n`,
    `-- (SQL editor, or psql -f). It runs as one transaction with triggers switched off, so sign-up\n`,
    `-- triggers do not fire twice; rows that are already there are skipped.\n\n`,
    `begin;\n`,
    `set local session_replication_role = replica;\n`,
    `set local standard_conforming_strings = on;\n\n`,
  ]
  for (const t of tables) {
    const tableRows = rows.get(tableKey(t)) ?? []
    parts.push(`-- ${tableKey(t)}: ${tableRows.length} rows\n`)
    parts.push(...insertStatements(t, tableRows))
    parts.push('\n')
  }
  const sequences = tables.flatMap((t) =>
    t.sequenceColumns.map(
      (col) =>
        `select setval(pg_get_serial_sequence(${literal(qualified(t))}, ${literal(col)}), ` +
        `coalesce(max(${ident(col)}), 0) + 1, false) from ${qualified(t)};\n`,
    ),
  )
  if (sequences.length) parts.push('-- Move id counters past the restored rows.\n', ...sequences, '\n')
  parts.push('commit;\n')
  return { parts, summary: { tables: tables.length, rows: total } }
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
  return /[",\r\n]|^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** One table as CSV (RFC 4180, CRLF). Nested JSON and arrays are written as JSON text. */
export function buildCsv(t: BackupTable, rows: string[]): string {
  const names = t.columns.map((c) => c.name)
  const lines = [names.map(csvCell).join(',')]
  for (const text of rows) {
    const row = JSON.parse(text) as Record<string, unknown>
    lines.push(names.map((n) => csvCell(row[n])).join(','))
  }
  return lines.join('\r\n') + '\r\n'
}

const BOM = '﻿' // so Excel opens the files as UTF-8 (accents, IPA)

/** The CSV backup: one file per table, a manifest and a short README, zipped. */
export function buildCsvBackup(catalog: BackupCatalog, rows: BackupRows, now = new Date()): { parts: Uint8Array[]; summary: BackupSummary } {
  const encoder = new TextEncoder()
  const tables = [...catalog.tables].sort((a, b) => tableKey(a).localeCompare(tableKey(b)))
  const manifest = [['file', 'schema', 'table', 'rows'].join(',')]
  const entries = tables.map((t) => {
    const tableRows = rows.get(tableKey(t)) ?? []
    manifest.push([`${tableKey(t)}.csv`, t.schema, t.table, String(tableRows.length)].map(csvCell).join(','))
    return { name: `${tableKey(t)}.csv`, data: encoder.encode(BOM + buildCsv(t, tableRows)) }
  })
  const total = tables.reduce((sum, t) => sum + (rows.get(tableKey(t))?.length ?? 0), 0)
  const readme =
    `Avalon data backup (CSV), ${now.toISOString()}\r\n` +
    `${tables.length} tables, ${total} rows. One UTF-8 CSV file per table; _manifest.csv lists them.\r\n\r\n` +
    `auth.users.csv has no passwords or sign-in tokens (those columns are empty).\r\n` +
    `storage.objects.csv lists the stored audio and image files; the files themselves are not included.\r\n` +
    `JSON and list columns are written as JSON text (numbers past 15 digits inside them may be rounded).\r\n` +
    `To restore a database, use the SQL backup: it keeps every value exactly.\r\n`
  const parts = buildZip(
    [
      { name: 'README.txt', data: encoder.encode(readme) },
      { name: '_manifest.csv', data: encoder.encode(BOM + manifest.join('\r\n') + '\r\n') },
      ...entries,
    ],
    now,
  )
  return { parts, summary: { tables: tables.length, rows: total } }
}

/** "avalon-backup-2026-12-12-1530" in local time. */
export function backupFileStem(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `avalon-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
}

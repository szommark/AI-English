import { useEffect, useState } from 'react'
import { DatabaseBackup, FileCode, FileSpreadsheet } from 'lucide-react'
import {
  fetchAdminBackupCatalog,
  fetchAdminBackupRows,
  logAdminBackup,
  type AdminBackupRecord,
} from '../../lib/adminApi'
import { backupFileStem, buildCsvBackup, buildSqlBackup, tableKey, type BackupCatalog, type BackupRows } from '../../lib/backup'

type Format = 'sql' | 'csv'

interface Progress {
  format: Format
  done: number
  total: number
  current: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Admin overview: download the whole database as a .sql file (for a restore) or as CSV files in a
 * .zip (for reading in Excel). The Free Supabase plan keeps no backups, so this is the only one.
 */
export default function AdminBackupCard() {
  const [recent, setRecent] = useState<AdminBackupRecord[] | null>(null)
  const [summary, setSummary] = useState<{ tables: number; rows: number } | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [error, setError] = useState<string | null>(null)

  function load() {
    return fetchAdminBackupCatalog().then(({ catalog, recent }) => {
      setRecent(recent)
      setSummary({ tables: catalog.tables.length, rows: catalog.tables.reduce((sum, t) => sum + t.rows, 0) })
    })
  }

  useEffect(() => {
    load().catch(() => setError("Couldn't load the backup details."))
  }, [])

  async function run(format: Format) {
    setError(null)
    try {
      // A fresh catalog each time, so the file matches the database at download time.
      const { catalog }: { catalog: BackupCatalog } = await fetchAdminBackupCatalog()
      const tables = catalog.tables.filter((t) => format === 'csv' || !t.csvOnly)
      const rows: BackupRows = new Map()
      for (const [i, t] of tables.entries()) {
        setProgress({ format, done: i, total: tables.length, current: tableKey(t) })
        rows.set(tableKey(t), await fetchAdminBackupRows(t.schema, t.table))
      }
      setProgress({ format, done: tables.length, total: tables.length, current: 'Building the file' })

      const now = new Date()
      const built = format === 'sql' ? buildSqlBackup(catalog, rows, now) : buildCsvBackup(catalog, rows, now)
      const blob =
        format === 'sql'
          ? new Blob(built.parts as string[], { type: 'application/sql;charset=utf-8' })
          : new Blob(built.parts as BlobPart[], { type: 'application/zip' })
      download(blob, `${backupFileStem(now)}.${format === 'sql' ? 'sql' : 'zip'}`)

      await logAdminBackup({ format, tables: built.summary.tables, rows: built.summary.rows, bytes: blob.size }).catch(() => {})
      await load().catch(() => {})
    } catch {
      setError("The backup didn't finish. Nothing was downloaded; please try again.")
    } finally {
      setProgress(null)
    }
  }

  const last = recent?.[0]
  const daysSince = last ? Math.floor((Date.now() - new Date(last.createdAt).getTime()) / 86_400_000) : null

  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-medium text-slate-700">
        <DatabaseBackup className="h-4 w-4" aria-hidden />
        Data backup
      </h2>
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">
          Supabase's Free plan keeps no backups, so download one regularly and keep it somewhere safe.
          {summary && ` Right now: ${summary.tables} tables, ${summary.rows.toLocaleString()} rows.`}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-500">
          <li>
            <span className="font-medium text-slate-700">SQL</span>: for restoring. Run the migrations in a new project, then this file.
          </li>
          <li>
            <span className="font-medium text-slate-700">CSV</span>: one file per table in a .zip, for Excel or other tools.
          </li>
          <li>Both include user accounts (emails, sign-up dates) without passwords. Audio and image files are not included.</li>
        </ul>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => run('sql')}
            disabled={progress !== null}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <FileCode className="h-4 w-4" aria-hidden />
            Download SQL
          </button>
          <button
            type="button"
            onClick={() => run('csv')}
            disabled={progress !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden />
            Download CSV (.zip)
          </button>
        </div>

        {progress && (
          <div className="space-y-1" role="status">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${Math.round((progress.done / Math.max(progress.total, 1)) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500">
              {progress.done < progress.total
                ? `Table ${progress.done + 1} of ${progress.total}: ${progress.current}`
                : `${progress.current}...`}
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        {recent && (
          <div className="space-y-1 text-sm">
            {last ? (
              <p className={daysSince !== null && daysSince >= 7 ? 'text-amber-700' : 'text-slate-600'}>
                Last backup: {new Date(last.createdAt).toLocaleString()}
                {daysSince !== null && daysSince >= 1 && ` (${daysSince} day${daysSince === 1 ? '' : 's'} ago)`}
              </p>
            ) : (
              <p className="text-amber-700">No backup downloaded yet.</p>
            )}
            {recent.length > 0 && (
              <ul className="divide-y divide-slate-100 text-xs text-slate-500">
                {recent.map((r) => (
                  <li key={r.createdAt} className="flex flex-wrap gap-x-4 py-1.5">
                    <span className="w-36">{new Date(r.createdAt).toLocaleString()}</span>
                    <span className="w-10 font-medium uppercase text-slate-600">{r.format}</span>
                    <span>
                      {r.tables} tables, {r.rows.toLocaleString()} rows, {formatBytes(r.bytes)}
                    </span>
                    <span className="flex-1 text-right">{r.by}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

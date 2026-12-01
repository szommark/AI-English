import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Loader2, Sparkles, Trash2 } from 'lucide-react'

// Small form pieces for the club event editor (admin only, English UI).

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-500'

export const buttonClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'

export const primaryButtonClass =
  'inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50'

export const linkButtonClass = 'text-sm text-indigo-600 hover:underline disabled:opacity-50'

/** "12/60" under a field, red once over the limit. */
export function Counter({ length, max }: { length: number; max: number }) {
  if (length < max * 0.7) return null
  return <span className={`text-[11px] ${length > max ? 'font-semibold text-red-600' : 'text-slate-400'}`}>{length}/{max}</span>
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  max,
  placeholder,
  disabled,
  className = '',
}: {
  value: string
  onChange: (value: string) => void
  max: number
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <span className={`block ${className}`}>
      <input
        type="text"
        value={value}
        maxLength={max}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
      <span className="flex justify-end">
        <Counter length={value.length} max={max} />
      </span>
    </span>
  )
}

export function TextArea({
  value,
  onChange,
  max,
  rows = 3,
  placeholder,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  max: number
  rows?: number
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <span className="block">
      <textarea
        value={value}
        maxLength={max}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
      <span className="flex justify-end">
        <Counter length={value.length} max={max} />
      </span>
    </span>
  )
}

/** A list of short texts edited as one textarea, one item per line (empty lines go on save). */
export function LinesField({
  label,
  hint,
  value,
  onChange,
  maxItems,
  maxChars,
  rows,
  placeholder,
}: {
  label: string
  hint?: string
  value: string[]
  onChange: (value: string[]) => void
  maxItems: number
  maxChars: number
  rows?: number
  placeholder?: string
}) {
  const items = value.filter((v) => v.trim())
  const tooLong = items.filter((v) => v.trim().length > maxChars).length
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-600">{label}</span>
        <span className={`text-[11px] ${items.length > maxItems ? 'font-semibold text-red-600' : 'text-slate-400'}`}>
          {items.length}/{maxItems}
        </span>
      </div>
      <textarea
        value={value.join('\n')}
        rows={rows ?? Math.min(8, Math.max(3, value.length + 1))}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.split('\n'))}
        className={inputClass}
      />
      <p className="text-[11px] text-slate-400">
        One per line{hint ? ` · ${hint}` : ''}.
        {tooLong > 0 && <span className="font-semibold text-red-600"> {tooLong} too long (max {maxChars} characters): it will be cut on save.</span>}
        {items.length > maxItems && <span className="font-semibold text-red-600"> Only the first {maxItems} are kept.</span>}
      </p>
    </div>
  )
}

/** Up / down / remove buttons for a row in a list. */
export function RowButtons({
  index,
  count,
  onMove,
  onRemove,
  disabled,
}: {
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onRemove: () => void
  disabled?: boolean
}) {
  const icon = 'rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:hover:bg-transparent'
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" className={icon} disabled={disabled || index === 0} onClick={() => onMove(index, index - 1)} aria-label="Move up">
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={icon} disabled={disabled || index === count - 1} onClick={() => onMove(index, index + 1)} aria-label="Move down">
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={icon} disabled={disabled} onClick={onRemove} aria-label="Remove">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </span>
  )
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function DraftButton({
  onClick,
  busy,
  disabled,
  label = 'Draft with AI',
}: {
  onClick: () => void
  busy: boolean
  disabled?: boolean
  label?: string
}) {
  return (
    <button type="button" onClick={onClick} disabled={busy || disabled} className={buttonClass}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-indigo-500" />}
      {busy ? 'Drafting…' : label}
    </button>
  )
}

export function Problems({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <ul className="space-y-0.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
      {items.map((p, i) => (
        <li key={i}>• {p}</li>
      ))}
    </ul>
  )
}

export function SectionCard({
  id,
  number,
  title,
  minutes,
  actions,
  error,
  problems,
  children,
}: {
  id: string
  number: number | null
  title: string
  minutes: number
  actions?: ReactNode
  error?: string | null
  problems?: string[]
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-44 space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
          {number !== null && (
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-white">{number}</span>
          )}
          {title}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{minutes} min</span>
        </h2>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {problems && <Problems items={problems} />}
      {children}
    </section>
  )
}

/** Asks before an AI draft replaces content that is already there. */
export function confirmRedraft(what: string): boolean {
  return window.confirm(`Replace the current ${what} with a new AI draft?\n\nOnly this part changes; every other section stays as it is.`)
}

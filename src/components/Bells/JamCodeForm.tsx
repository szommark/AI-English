import { useState, type FormEvent } from 'react'
import { bellsCopy } from '../../data/bellsCopy'
import { checkJamCode } from '../../lib/bells/room'
import { useLanguage } from '../../lib/i18n'

/** Asks for a jam code and checks it on the server; `onOpen` gets the code and its room id. */
export default function JamCodeForm({ onOpen, onCancel }: { onOpen: (code: string, roomId: string) => void; onCancel?: () => void }) {
  const { lang } = useLanguage()
  const c = bellsCopy[lang]
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const typed = code.trim().toUpperCase()
    if (!typed) return
    setBusy(true)
    setError(null)
    try {
      const roomId = await checkJamCode(typed)
      if (roomId) onOpen(typed, roomId)
      else setError(c.codeWrong)
    } catch {
      setError(c.codeError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-[var(--club-cream)]">{c.codeIntro}</p>
      <input
        value={code}
        onChange={(e) => {
          setCode(e.target.value)
          setError(null)
        }}
        autoFocus
        autoComplete="off"
        spellCheck={false}
        maxLength={24}
        placeholder={c.codePlaceholder}
        aria-label={c.codeTitle}
        className="w-full border border-[var(--club-gold)] bg-[var(--club-paper)] px-3 py-2.5 text-center font-mono text-lg uppercase tracking-widest text-[var(--club-green)] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--club-gold-light)]"
      />
      {error && <p className="text-sm text-red-200">{error}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-3 py-2 text-sm text-[var(--club-cream)] hover:text-[var(--club-gold-light)]">
            {c.cancel}
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !code.trim()}
          className="bg-[var(--club-gold)] px-4 py-2 text-sm font-semibold text-[var(--club-green)] hover:bg-[var(--club-gold-light)] disabled:opacity-50"
        >
          {busy ? c.codeChecking : c.codeOpen}
        </button>
      </div>
    </form>
  )
}

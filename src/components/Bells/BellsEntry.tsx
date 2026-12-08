import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { bellsCopy } from '../../data/bellsCopy'
import { saveJamCode } from '../../lib/bells/room'
import { useLanguage } from '../../lib/i18n'
import JamCodeForm from './JamCodeForm'

/** The secret bell on the top bar: asks for a jam code and opens /bells. */
export default function BellsEntry() {
  const { lang } = useLanguage()
  const c = bellsCopy[lang]
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={c.bellLabel}
        aria-label={c.bellLabel}
        className="inline-flex h-8 w-8 items-center justify-center text-[var(--club-gold)] hover:text-[var(--club-gold-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--club-gold)]"
      >
        <Bell className="h-4 w-4" aria-hidden />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-label={c.codeTitle} className="w-full max-w-sm border-2 border-[var(--club-gold)] bg-[var(--club-green)] p-1 shadow-xl">
            <div className="space-y-3 border border-[rgba(201,162,39,0.55)] p-5">
              <h2 className="flex items-center gap-2 font-brand text-xl text-[var(--club-gold-light)]">
                <Bell className="h-5 w-5" aria-hidden />
                {c.codeTitle}
              </h2>
              <JamCodeForm
                onCancel={() => setOpen(false)}
                onOpen={(code) => {
                  saveJamCode(code)
                  setOpen(false)
                  navigate('/bells')
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

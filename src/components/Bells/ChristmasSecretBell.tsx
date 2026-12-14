import { Bell } from 'lucide-react'
import { useLanguage } from '../../lib/i18n'

/**
 * The top bar's gold bell (BellsEntry.tsx), set in a small club-green square for the corner of
 * a tile on the way to the Christmas secret surprise conversation.
 */
export default function ChristmasSecretBell({ className = '' }: { className?: string }) {
  const { t } = useLanguage()
  const label = t('christmasSecretBell')

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--club-gold)] bg-[var(--club-green)] text-[var(--club-gold)] shadow-sm ${className}`}
    >
      <Bell className="h-4 w-4" aria-hidden />
    </span>
  )
}

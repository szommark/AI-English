import { useLanguage } from '../../lib/i18n'

/**
 * Listen-and-choose exercises keep their answers locked until the word has played once. The
 * play button pulses gently until then (index.css; a static ring with reduced motion).
 */
export const PLAY_FIRST_PULSE = 'play-first-pulse'

/** The line under a locked exercise: "Play the word first". */
export function PlayFirstHint({ show }: { show: boolean }) {
  const { t } = useLanguage()
  if (!show) return null
  return <p className="text-center text-xs text-muted-foreground">{t('prPlayFirst')}</p>
}

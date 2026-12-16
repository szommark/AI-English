import { useState } from 'react'
import type { GrammarPracticeLine } from '../../lib/types'
import { useLanguage } from '../../lib/i18n'
import PracticeSentence from '../PracticeSentence'
import { MedalIcon } from './MedalIcon'

/**
 * Speaking practice: say the lesson's practice sentences one at a time. Saying every sentence
 * once is one attempt; its score is the average share of words heard right (each sentence's
 * latest recording counts), reported through onComplete (0–1) for the lesson list's stars.
 */
export default function PracticeCheck({
  practice,
  onStart,
  onComplete,
}: {
  practice: GrammarPracticeLine[]
  onStart?: () => void
  onComplete?: (score: number) => void
}) {
  const { lang, t } = useLanguage()
  const [index, setIndex] = useState(0)
  // This attempt's latest share per sentence; null until said. Bumping `round` starts a new attempt.
  const [shares, setShares] = useState<(number | null)[]>(() => practice.map(() => null))
  const [round, setRound] = useState(0)
  const position = index % practice.length
  const current = practice[position]
  const said = shares.filter((s) => s !== null).length
  const done = said === practice.length
  const score = done ? shares.reduce<number>((sum, s) => sum + (s ?? 0), 0) / practice.length : null

  function handleResult(share: number) {
    if (done) return
    if (said === 0) onStart?.()
    const next = shares.map((s, i) => (i === position ? share : s))
    setShares(next)
    if (next.every((s) => s !== null)) {
      onComplete?.(next.reduce<number>((sum, s) => sum + (s ?? 0), 0) / next.length)
    } else if (shares[position] === null) {
      // First time this sentence was said: move on to the next unsaid one.
      const nextUnsaid = next.findIndex((s, i) => s === null && i > position)
      setIndex(nextUnsaid >= 0 ? nextUnsaid : next.findIndex((s) => s === null))
    }
  }

  function restart() {
    setShares(practice.map(() => null))
    setIndex(0)
    setRound((r) => r + 1)
  }

  return (
    <div className="mx-auto max-w-md space-y-3">
      <PracticeSentence
        key={`${round}:${index}`}
        en={current.en}
        gloss={lang === 'de' ? current.de : lang === 'hu' ? current.hu : undefined}
        voiceGender="female"
        onResult={handleResult}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {practice.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`${i + 1}`}
              aria-current={i === position}
              className={`h-6 min-w-6 rounded-full px-1.5 text-[10px] font-semibold transition ${
                shares[i] !== null
                  ? 'bg-emerald-100 text-emerald-700'
                  : i === position
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
              } ${i === position ? 'ring-2 ring-amber-300' : ''}`}
            >
              {shares[i] !== null ? `${Math.round((shares[i] ?? 0) * 100)}%` : i + 1}
            </button>
          ))}
        </div>
        {!done && practice.length > 1 && (
          <button onClick={() => setIndex((i) => (i + 1) % practice.length)} className="text-sm text-indigo-600 hover:underline">
            {t('tryAnother')}
          </button>
        )}
      </div>

      {done && score !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2">
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-800">
            <MedalIcon score={Math.round(score * 100)} className="h-4 w-4" />
            {t('speakingDone', { score: Math.round(score * 100) })}
          </p>
          <button onClick={restart} className="text-sm font-medium text-indigo-600 hover:underline">
            {t('startOver')}
          </button>
        </div>
      ) : (
        <p className="text-xs text-slate-400">{t('speakingProgress', { done: said, total: practice.length })}</p>
      )}
    </div>
  )
}

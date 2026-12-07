import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { getPhoneme } from '../../data/phonemes'
import { useAuth } from '../../lib/AuthContext'
import { useLanguage } from '../../lib/i18n'
import { focusSoundResult, soundsToPractise } from '../../lib/phonemeLabels'
import { scoreItem, scoreWord, type FocusSounds, type ScoredWord } from '../../lib/soundSheetScoring'
import type { PronunciationCheckResult, PronunciationWordDetail } from '../../lib/types'
import PronunciationResultCard from '../PronunciationResultCard'
import ScoreBar from '../PronunciationPractice/ScoreBar'

/** Admins keep Azure's per-phoneme points; teachers and students get bars. */
export function useShowsPhonemePoints(): boolean {
  return useAuth().role === 'admin'
}

/** Shown instead of a bar when Azure heard a different sound. */
export function HeardAs({ ipa, expected }: { ipa: string; expected?: string }) {
  const { t } = useLanguage()
  return (
    <p className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-sm font-medium text-red-600">
      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {expected && <span className="font-mono">/{expected}/ →</span>}
      {t('sndHeardAs', { ipa })}
    </p>
  )
}

/** Shown under a bar when Azure recognised a different word from the one asked for. */
export function HeardWord({ word }: { word: string }) {
  const { t } = useLanguage()
  return (
    <p className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-sm font-medium text-red-600">
      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {t('sndHeardWord', { word })}
    </p>
  )
}

/** The words Azure assessed against the reference text (insertions are extra noise, so left out). */
function assessedWords(result: PronunciationCheckResult): PronunciationWordDetail[] {
  return result.words.filter((w) => w.errorType !== 'Insertion')
}

/** One word's bar, with what went wrong underneath: a different word, nothing heard, or sounds heard as others. */
function ScoredWordView({ scored }: { scored: ScoredWord }) {
  const { t } = useLanguage()
  const hasNotes = scored.heardWord || scored.omitted || scored.substitutions.length > 0
  return (
    <div className="space-y-1.5">
      <div className="max-w-xs">
        <ScoreBar score={scored.score} label={scored.reference} />
      </div>
      {hasNotes && (
        <div className="flex flex-wrap gap-1.5">
          {scored.heardWord && <HeardWord word={scored.heardWord} />}
          {scored.omitted && <span className="text-xs text-muted-foreground">{t('sndWordMissing')}</span>}
          {scored.substitutions.map((s, i) => (
            <HeardAs key={i} ipa={s.heardAs} expected={s.phoneme} />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * The focus sound only, inside the anchor word: its bar (0 when heard as another sound) and what
 * was heard instead. `reference` (the word asked for) also catches a different word being said.
 */
export function FocusSoundResultView({
  result,
  focusId,
  reference,
}: {
  result: PronunciationCheckResult
  focusId: string
  reference?: string
}) {
  const { t } = useLanguage()
  const showPoints = useShowsPhonemePoints()
  const word = assessedWords(result)[0]
  if (showPoints) return <PronunciationResultCard result={result} targetSentence={word?.word ?? ''} showAllPhonemes />
  if (reference) {
    const scored = scoreWord(word, reference, focusId, true)
    if (scored.heardWord || scored.omitted) return <ScoredWordView scored={scored} />
  }
  const focus = focusSoundResult(word, focusId)
  if (!focus) return <p className="text-sm text-muted-foreground">{t('sndNotInRecording')}</p>
  return (
    <div className="space-y-1.5">
      <div className="max-w-xs">
        <ScoreBar score={focus.heardAs ? 0 : focus.score} />
      </div>
      {focus.heardAs && <HeardAs ipa={focus.heardAs} expected={getPhoneme(focusId)?.ipaSymbol} />}
    </div>
  )
}

/** One row per word: its sound-sheet score as a bar, and what Azure heard wrong underneath. */
export function WordResultsView({
  result,
  targetText,
  focusId,
}: {
  result: PronunciationCheckResult
  targetText: string
  focusId: FocusSounds
}) {
  const showPoints = useShowsPhonemePoints()
  // Minimal pairs are sent as "thin, tin"; the comma would stick to the first word chip.
  if (showPoints) return <PronunciationResultCard result={result} targetSentence={targetText.replace(/,/g, '')} showAllPhonemes />
  const { words } = scoreItem(result, targetText, focusId)
  // A single word is already the item's own label.
  if (words.length === 1) return <ScoredWordView scored={words[0]} />
  return (
    <ul className="space-y-2">
      {words.map((scored, i) => (
        <li key={i} className="grid grid-cols-[6.5rem_1fr] items-start gap-3 text-sm sm:grid-cols-[8rem_1fr]">
          <span className="min-w-0 truncate pt-0.5 text-foreground">{scored.reference}</span>
          <ScoredWordView scored={scored} />
        </li>
      ))}
    </ul>
  )
}

/**
 * Other sounds that scored under 80 or were heard as something else, linked to their own sheets.
 * `compact`: a one-line version for under a session's bar in the overall result.
 */
export function PractiseTooLinks({
  results,
  focusId,
  compact = false,
}: {
  results: PronunciationCheckResult[]
  focusId: string
  compact?: boolean
}) {
  const { t } = useLanguage()
  const phonemes = soundsToPractise(results, focusId).flatMap((id) => getPhoneme(id) ?? [])
  if (phonemes.length === 0) return null
  return (
    <div className={compact ? 'flex flex-wrap items-center gap-1.5' : 'space-y-2'}>
      <p className={compact ? 'text-xs text-muted-foreground' : 'text-sm text-muted-foreground'}>
        {t(compact ? 'sndPractiseShort' : 'sndPractiseToo')}
      </p>
      <ul className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {phonemes.map((p) => (
          <li key={p.id}>
            <Link
              to={`/pronunciation/sounds/${p.id}?mode=pronunciation`}
              className={`inline-block rounded-lg border border-rose-200 bg-rose-50 font-semibold text-rose-700 hover:bg-rose-100 ${
                compact ? 'px-2 py-0.5 text-sm' : 'px-3 py-1.5 text-base'
              }`}
            >
              /{p.ipaSymbol}/
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

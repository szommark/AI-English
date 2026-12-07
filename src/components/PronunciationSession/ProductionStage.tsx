import DeepCheckPanel from '../DeepCheckPanel'
import { WordResultsView } from '../Pronunciation/SoundResults'
import ScoreBar from '../PronunciationPractice/ScoreBar'
import { scoreItem } from '../../lib/soundSheetScoring'
import type { PronunciationCheckResult } from '../../lib/types'
import { PRODUCTION_ASSESSMENT_LOCALE } from '../../lib/voiceSelection'

/**
 * Always assessed in en-US, whatever the learner's accent preference — see PRODUCTION_ASSESSMENT_ACCENT.
 * With `focus` the result is the drill's own score (mostly those sounds) and a bar per word, as on the
 * sound sheet's Pronunciation tab; without it, Azure's result card.
 */
export default function ProductionStage({
  soundItemId,
  sentence,
  done,
  onResult,
  onContinue,
  focus,
}: {
  soundItemId: string
  sentence: string
  done: boolean
  onResult: (result: PronunciationCheckResult) => void
  onContinue: () => void
  focus?: string[]
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Mondd ki hangosan a következő mondatot:</p>
      <p className="rounded-lg bg-white border border-rose-200 px-4 py-3 text-base font-medium text-slate-800">
        {sentence}
      </p>

      <DeepCheckPanel
        scenarioId={soundItemId}
        targetSentence={sentence}
        locale={PRODUCTION_ASSESSMENT_LOCALE}
        onResult={onResult}
        renderResult={
          focus
            ? (result) => (
                <div className="space-y-3 rounded-lg border border-rose-200 bg-white px-4 py-3">
                  <div className="max-w-sm">
                    <ScoreBar score={scoreItem(result, sentence, focus).score} label="Kiejtés" />
                  </div>
                  <WordResultsView result={result} targetText={sentence} focusId={focus} />
                </div>
              )
            : undefined
        }
      />

      {done && (
        <button onClick={onContinue} className="rounded-lg bg-rose-600 text-white text-sm font-medium px-4 py-2 hover:bg-rose-700">
          Tovább az összesítőhöz →
        </button>
      )}
    </div>
  )
}

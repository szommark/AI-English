import { useState } from 'react'
import { SpeakerIcon } from '../icons/AudioIcons'
import { sheet, useSheetLook } from './DrillCard'
import { PLAY_FIRST_PULSE, PlayFirstHint } from './PlayFirst'

const CARD_LABELS = ['A', 'B', 'C'] as const

export default function OddOneOutStage({
  roundNumber,
  totalRounds,
  feedback,
  onPlay,
  onAnswer,
  promptHu,
  answerLabelHu = 'Ebben van',
}: {
  roundNumber: number
  totalRounds: number
  feedback: { chosenIndex: 0 | 1 | 2; oddIndex: 0 | 1 | 2 } | null
  onPlay: (index: 0 | 1 | 2) => void
  onAnswer: (index: 0 | 1 | 2) => void
  /** Replaces the default "which one has the sound" prompt (used by the Stress Patterns session). */
  promptHu?: string
  answerLabelHu?: string
}) {
  const sheetLook = useSheetLook()
  // Cards whose word has played this round ("round-index"): a card's answer stays locked until then.
  const [played, setPlayed] = useState<Set<string>>(() => new Set())
  const hasPlayed = (i: number) => played.has(`${roundNumber}-${i}`)
  // The pulse walks A → B → C: only the first card still to be heard pulses.
  const nextToPlay = feedback === null ? CARD_LABELS.findIndex((_, i) => !hasPlayed(i)) : -1

  function play(index: 0 | 1 | 2) {
    onPlay(index)
    setPlayed((s) => new Set(s).add(`${roundNumber}-${index}`))
  }

  return (
    <div className="space-y-4">
      <p className={sheetLook ? sheet.prompt : 'text-sm text-slate-500'}>
        {promptHu ?? 'Hallgasd meg mindhármat, és válaszd ki, melyikben van benne az adott hang'} ({roundNumber}/{totalRounds})
      </p>
      <div className="grid grid-cols-3 gap-3">
        {CARD_LABELS.map((label, i) => {
          const index = i as 0 | 1 | 2
          const isCorrect = feedback && feedback.oddIndex === index
          const isWrongChoice = feedback && feedback.chosenIndex === index && feedback.chosenIndex !== feedback.oddIndex
          return (
            <div
              key={label}
              className={`${sheetLook ? 'rounded-2xl py-5' : 'rounded-xl'} border-2 p-4 flex flex-col items-center gap-3 transition ${
                isCorrect
                  ? 'border-emerald-400 bg-emerald-50'
                  : isWrongChoice
                    ? 'border-red-400 bg-red-50'
                    : sheetLook
                      ? 'border-rose-200 bg-card'
                      : 'border-rose-200 bg-white'
              }`}
            >
              <span className={sheetLook ? `${sheet.word} text-foreground` : 'text-lg font-semibold text-slate-600'}>{label}</span>
              <button
                onClick={() => play(index)}
                aria-label={`${label} lejátszása`}
                className={`${
                  sheetLook
                    ? 'h-10 w-10 flex items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary'
                    : 'h-10 w-10 flex items-center justify-center rounded-full text-rose-600 bg-rose-50 hover:bg-rose-100'
                } ${nextToPlay === i ? PLAY_FIRST_PULSE : ''}`}
              >
                <SpeakerIcon className={sheetLook ? 'h-4 w-4' : 'h-5 w-5'} />
              </button>
              <button
                onClick={() => hasPlayed(index) && onAnswer(index)}
                disabled={feedback !== null || !hasPlayed(index)}
                className={
                  sheetLook
                    ? 'rounded-full border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-default disabled:opacity-40'
                    : 'text-xs font-medium text-rose-700 border border-rose-200 rounded-lg px-2 py-1 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-default'
                }
              >
                {answerLabelHu}
              </button>
            </div>
          )
        })}
      </div>
      <PlayFirstHint show={nextToPlay !== -1} />
    </div>
  )
}

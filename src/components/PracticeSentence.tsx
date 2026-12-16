import { useEffect, useRef } from 'react'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { matchWords } from '../lib/wordMatch'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getScenarioCached } from '../lib/scenarioResolver'
import type { VoiceGender } from '../lib/types'
import { MicIcon, SpeakerIcon } from './icons/AudioIcons'
import WordMatchFeedback from './WordMatchFeedback'
import { useLanguage } from '../lib/i18n'

export default function PracticeSentence({
  en,
  gloss,
  scenarioId,
  voiceGender,
  speakerLabel,
  onResult,
}: {
  en: string
  /** After each recording: the share of the sentence's words heard right (0–1), as WordMatchFeedback shows it. */
  onResult?: (share: number) => void
  /** Translation into the UI language; omitted (e.g. for English) when there is none to show. */
  gloss?: string
  scenarioId?: string
  voiceGender?: VoiceGender
  speakerLabel?: string
}) {
  const { t } = useLanguage()
  const synth = useSpeechSynthesis(voiceGender ?? (scenarioId ? getScenarioCached(scenarioId)?.voiceGender : undefined))
  const recognition = useSpeechRecognition()

  // Reports once per recording, when listening stops with something heard.
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const wasListeningRef = useRef(false)
  useEffect(() => {
    if (recognition.listening) {
      wasListeningRef.current = true
      return
    }
    if (!wasListeningRef.current) return
    wasListeningRef.current = false
    if (!recognition.transcript) return
    const words = matchWords(en, recognition.transcript)
    if (words.length > 0) onResultRef.current?.(words.filter((w) => w.matched).length / words.length)
  }, [recognition.listening, recognition.transcript, en])

  const handleMicClick = () => {
    if (!recognition.supported) return
    if (recognition.listening) {
      recognition.stop()
    } else {
      recognition.start()
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          {speakerLabel && <p className="text-xs font-medium text-slate-400">{speakerLabel}</p>}
          <p className="text-sm text-slate-700">{en}</p>
          {gloss && <p className="text-xs text-slate-400 mt-0.5">{gloss}</p>}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => synth.speak(en)}
            aria-label={t('listen')}
            className="h-8 w-8 flex items-center justify-center rounded-full text-indigo-600 hover:bg-indigo-50"
          >
            <SpeakerIcon className="h-4 w-4" />
          </button>
          <button
            onClick={handleMicClick}
            aria-label={t('record')}
            disabled={!recognition.supported}
            className={`h-8 w-8 flex items-center justify-center rounded-full disabled:opacity-30 ${
              recognition.listening ? 'text-red-600 bg-red-50' : 'text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <MicIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!recognition.supported && (
        <p className="mt-2 text-xs text-amber-600">
          {t('speechUnsupported')}
        </p>
      )}

      {recognition.supported && recognition.transcript && !recognition.listening && (
        <WordMatchFeedback target={en} heard={recognition.transcript} />
      )}

    </div>
  )
}

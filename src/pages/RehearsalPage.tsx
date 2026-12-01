import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Volume2 } from 'lucide-react'
import { useScenario, scenarioPhoto } from '../lib/scenarioResolver'
import ScenarioLoadState from '../components/ScenarioLoadState'
import type { Scenario } from '../lib/types'
import { getCategoryForScenario } from '../data/categories'
import ConversationSession from '../components/ConversationSession'
import MouthBubbleLayer from '../components/SpeechBubble/MouthBubbleLayer'
import TranscriptLines from '../components/SpeechBubble/TranscriptLines'
import PracticeSentence from '../components/PracticeSentence'
import PrintRoleCardsButton from '../components/PrintRoleCardsButton'
import { scenarioPhotos } from '../assets/scenarioPhotos'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { localizeCategory, localizeScenario, useLanguage, withGloss } from '../lib/i18n'
import { lineGloss, phraseGloss } from '../lib/scenarioGloss'

/** Static scenarios at once; a club conversation (id `club-…`) is loaded first. */
export default function RehearsalPage() {
  const { scenarioId } = useParams()
  const state = useScenario(scenarioId)
  if (state.status !== 'ready') return <ScenarioLoadState state={state} />
  return <RehearsalView key={state.scenario.id} scenario={state.scenario} />
}

function RehearsalView({ scenario }: { scenario: Scenario }) {
  const { lang, t } = useLanguage()
  const [started, setStarted] = useState(false)
  const [revealedIndex, setRevealedIndex] = useState(0)
  const photoContainerRef = useRef<HTMLDivElement>(null)
  // The character's sample lines are read aloud as they appear (the learner's are left to them).
  const synthesis = useSpeechSynthesis(scenario.voiceGender)

  useEffect(() => synthesis.cancel, [synthesis.cancel])

  const categoryMatch = getCategoryForScenario(scenario.id)
  const photo = scenarioPhoto(scenario, scenarioPhotos)
  // Speech bubbles need a calibrated mouth on the photo; without one (club conversations)
  // every revealed line shows as a transcript instead, on every screen size.
  const bubbles = Boolean(photo && scenario.mouth)
  const script = scenario.rehearsalScript
  const revealed = script.slice(0, revealedIndex)
  const revealedCharacterLines = revealed.filter((l) => l.speaker !== 'You')
  const revealedYouLines = revealed.filter((l) => l.speaker === 'You')
  const lastCharacterLine = revealedCharacterLines.at(-1)?.line ?? null
  const allTurns = revealed.map((l) => ({
    role: (l.speaker === 'You' ? 'user' : 'assistant') as 'user' | 'assistant',
    text: l.line,
  }))
  const isEnded = script.length > 0 && revealedIndex >= script.length

  function revealNext() {
    const line = script[revealedIndex]
    if (!line) return
    if (line.speaker !== 'You') synthesis.speak(line.line)
    else synthesis.cancel()
    setRevealedIndex((i) => i + 1)
  }

  return (
    <div className="max-w-2xl space-y-6">
        <PrintRoleCardsButton scenarioId={scenario.id} className="-mb-3" />
        {!started ? (
          <>
            <div>
              {categoryMatch && (
                <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">
                  {withGloss(lang, categoryMatch.category.title, localizeCategory(lang, categoryMatch.category))}
                </p>
              )}
              <h1 className="text-xl font-semibold text-slate-800">
                {withGloss(lang, scenario.title, localizeScenario(lang, scenario))}
              </h1>
              <p className="text-sm text-slate-500 mt-1">{t('rehearsalIntro')}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="font-medium text-slate-700">{t('usefulPhrases')}</h2>
              {scenario.rehearsalPhrases.map((p, i) => (
                <PracticeSentence key={i} en={p.en} gloss={phraseGloss(lang, scenario, i)} scenarioId={scenario.id} />
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="font-medium text-slate-700">{t('sampleConversation')}</h2>

              {photo && (
                <div ref={photoContainerRef} className="relative mx-auto w-full max-w-xs">
                  <img
                    src={photo}
                    alt={scenario.title}
                    className="block h-auto w-full rounded-2xl shadow-sm"
                  />
                  {bubbles && scenario.mouth && (
                    <MouthBubbleLayer
                      containerRef={photoContainerRef}
                      mouth={scenario.mouth}
                      latestText={lastCharacterLine}
                      messageKey={revealedCharacterLines.length}
                      allTurns={allTurns}
                      isEnded={isEnded}
                    />
                  )}
                </div>
              )}

              {/* On desktop, "You" lines now appear as bubbles on the photo too; without bubbles every line is listed here. */}
              <div className={`${bubbles ? 'md:hidden ' : ''}space-y-2 text-sm`}>
                {(bubbles ? revealedYouLines : revealed).map((line, i) => (
                  <p key={i}>
                    <span className="font-medium text-slate-700">{line.speaker}: </span>
                    <span className="text-slate-600">{line.line}</span>
                  </p>
                ))}
              </div>

              {/* z-10 keeps the Next button clickable above the live bubble exchange. */}
              <div className="relative z-10 flex flex-wrap items-center gap-2">
                {revealedIndex < script.length ? (
                  <button
                    onClick={revealNext}
                    className="rounded-lg border border-indigo-600 text-indigo-600 text-sm px-4 py-2 hover:bg-indigo-50"
                  >
                    {t('next')}
                  </button>
                ) : (
                  <p className="text-xs text-slate-400">{t('sampleEnded')}</p>
                )}
                {lastCharacterLine && synthesis.supported && (
                  <button
                    onClick={() => synthesis.speak(lastCharacterLine)}
                    className="inline-flex items-center gap-1.5 rounded-lg text-sm text-indigo-600 px-3 py-2 hover:bg-indigo-50"
                  >
                    <Volume2 className="h-4 w-4" />
                    {t('listenAgain')}
                  </button>
                )}
              </div>

              {/* Desktop: once the sample script ends, bubbles stop and the full transcript shows here instead. */}
              {isEnded && bubbles && <TranscriptLines turns={allTurns} aiLabel={scenario.aiRole} className="hidden md:block" />}
            </div>

            <button
              onClick={() => {
                synthesis.cancel()
                setStarted(true)
              }}
              className="relative z-10 w-full rounded-lg bg-indigo-600 text-white py-2.5 text-sm font-medium hover:bg-indigo-700"
            >
              {t('startMyTry')}
            </button>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div>
                <h2 className="font-medium text-slate-700">{t('practiceConversation')}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{t('practiceConversationHint')}</p>
              </div>
              {script.map((line, i) => (
                <PracticeSentence
                  key={i}
                  en={line.line}
                  gloss={lineGloss(lang, scenario, i)}
                  scenarioId={scenario.id}
                  speakerLabel={line.speaker}
                />
              ))}
            </div>
          </>
        ) : (
          <ConversationSession scenario={scenario} mode="rehearsal" />
        )}
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeading from '../components/PageHeading'
import { localizeFeature, useLanguage } from '../lib/i18n'
import { getFeature } from '../data/features'
import { getGrammarItem, type CefrLevel, type GrammarItem } from '../data/grammarCurriculum'
import type { ExplainLanguage, GrammarExerciseSet, GrammarLesson } from '../lib/types'
import {
  fetchCachedGrammarExercises,
  fetchCachedGrammarLesson,
  requestGrammarExercises,
  requestGrammarLesson,
} from '../lib/grammarCoachApi'
import { awardClientXp } from '../lib/gamificationApi'
import { logPracticeFinish, logPracticeStart } from '../lib/practiceLog'
import { addMark, fetchGrammarMarks, type GrammarMarks } from '../lib/grammarMarks'
import { useSegmentPlayer } from '../hooks/useSegmentPlayer'
import type { BoardFont, BoardTheme } from '../components/GrammarCoach/boardTheme'
import GrammarRail from '../components/GrammarCoach/GrammarRail'
import ChalkBoard from '../components/GrammarCoach/ChalkBoard'
import GrammarWidgetView from '../components/GrammarCoach/GrammarWidgetView'
import VoiceBar from '../components/GrammarCoach/VoiceBar'
import NarrationCaptions from '../components/GrammarCoach/NarrationCaptions'
import PracticePanel, { type PracticeMode } from '../components/GrammarCoach/PracticePanel'
import { boardThemes } from '../components/GrammarCoach/boardTheme'
import TenseExplorer from '../components/GrammarCoach/TenseExplorer/TenseExplorer'
import TenseGame from '../components/GrammarCoach/TenseGame/TenseGame'

const grammarFeature = getFeature('grammar-coach')!

const NARRATION_LOCALES = { hu: 'hu-HU', en: 'en-US', de: 'de-DE' } as const

/** Explanation in the UI language ("native") or in English — the learner's choice at every level. */
type ExplainChoice = 'native' | 'en'

/** A board / narration preference remembered in this browser (falls back quietly without storage). */
function useStoredChoice<T extends string>(key: string, options: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key)
      return options.includes(stored as T) ? (stored as T) : fallback
    } catch {
      return fallback
    }
  })
  const update = useCallback(
    (next: T) => {
      setValue(next)
      try {
        window.localStorage.setItem(key, next)
      } catch {
        // Not remembered, but still applied for this visit.
      }
    },
    [key],
  )
  return [value, update] as const
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label?: string
}) {
  return (
    <div className="inline-flex items-center gap-1.5">
      {label && <span className="text-xs font-medium text-slate-500">{label}</span>}
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              value === option.value ? 'bg-amber-100 text-amber-700' : 'text-slate-400 hover:bg-slate-50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

type CoachMode = 'lessons' | 'explorer' | 'game'

const MODE_TABS: { mode: CoachMode; label: 'tenseLessonsTab' | 'tenseExplorerTab' | 'tenseGameTab' }[] = [
  { mode: 'lessons', label: 'tenseLessonsTab' },
  { mode: 'explorer', label: 'tenseExplorerTab' },
  { mode: 'game', label: 'tenseGameTab' },
]

export default function GrammarCoachPage() {
  const { lang, t: tr } = useLanguage()
  // ?lesson=<grammar item id> (e.g. from the "next step" card on /my-progress) opens that
  // lesson straight away; the language effect below loads it like a click would.
  const [searchParams, setSearchParams] = useSearchParams()
  // ?mode=explorer shows the static Tense Explorer and ?mode=game the Past · Present · Future
  // game instead of the lesson board.
  const modeParam = searchParams.get('mode')
  const mode: CoachMode = modeParam === 'explorer' || modeParam === 'game' ? modeParam : 'lessons'
  const [deepLinked] = useState(() => getGrammarItem(searchParams.get('lesson') ?? '') ?? null)
  const [selected, setSelected] = useState<{ level: CefrLevel; item: GrammarItem } | null>(deepLinked)
  const [lesson, setLesson] = useState<GrammarLesson | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [theme, setTheme] = useStoredChoice<BoardTheme>('aiEnglish:grammarBoardTheme', ['green', 'black'], 'green')
  const [font, setFont] = useStoredChoice<BoardFont>('aiEnglish:grammarBoardFont', ['clear', 'chalk'], 'clear')
  const [captions, setCaptions] = useStoredChoice('aiEnglish:grammarCaptions', ['on', 'off'] as const, 'on')
  const [explainChoice, setExplainChoice] = useStoredChoice<ExplainChoice>('aiEnglish:grammarExplainLang', ['native', 'en'], 'native')
  // An English UI has only the English explanation.
  const explain: ExplainLanguage = lang === 'en' || explainChoice === 'en' ? 'en' : lang
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('written')
  const [exercises, setExercises] = useState<GrammarExerciseSet | null>(null)
  const [isExercisesLoading, setIsExercisesLoading] = useState(false)

  // Guards against a stale async response landing after the learner has already picked
  // a different grammar item (fast clicks, slow network, etc.).
  const selectionTokenRef = useRef(0)
  const pendingAutoPlayRef = useRef(false)
  /** The practice-log start of the written practice in progress (progress pages). */
  const writtenLogRef = useRef<Promise<string | null> | null>(null)
  /** The practice-log start of the speaking attempt in progress. */
  const speakingLogRef = useRef<Promise<string | null> | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  // The lesson list's ticks and stars: loaded once, then updated as the learner finishes things.
  const [marks, setMarks] = useState<GrammarMarks>({})
  useEffect(() => {
    let live = true
    fetchGrammarMarks().then((loaded) => {
      // Anything finished while loading is already in the log, so the loaded marks include it.
      if (live) setMarks(loaded)
    })
    return () => {
      live = false
    }
  }, [])

  // On a phone the rail sits above the board, so bring a deep-linked lesson into view.
  useEffect(() => {
    if (deepLinked && window.matchMedia('(max-width: 1023px)').matches) {
      boardRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [deepLinked])

  const player = useSegmentPlayer(lesson?.segments ?? [], NARRATION_LOCALES[explain])

  const handleSelectItem = useCallback((level: CefrLevel, item: GrammarItem) => {
    const token = ++selectionTokenRef.current
    pendingAutoPlayRef.current = false
    player.reset()
    setSelected({ level, item })
    setLesson(null)
    setIsGenerating(false)
    setExercises(null)
    setIsExercisesLoading(false)

    fetchCachedGrammarLesson(level, item.id, lang, explain).then((cached) => {
      if (selectionTokenRef.current !== token || !cached) return
      setLesson(cached)
    })
    fetchCachedGrammarExercises(level, item.id, lang, explain).then((cached) => {
      if (selectionTokenRef.current !== token || !cached) return
      setExercises(cached)
    })
    // player.reset intentionally omitted from deps — it's stable enough for this handler's purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, explain])

  // Lessons are written per UI and explanation language, so switching either swaps in (or clears) the lesson for the same item.
  useEffect(() => {
    if (selected) handleSelectItem(selected.level, selected.item)
    // Only a language change should re-select the current item.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, explain])

  // Generates the lesson on a cache miss. Play starts it straight away; the speaking
  // practice only needs its sentences, so it loads without playing.
  const loadLesson = useCallback(async (autoPlay: boolean) => {
    if (!selected) return

    if (lesson) {
      if (autoPlay) player.play()
      return
    }
    if (isGenerating) {
      // Already on its way (e.g. requested from the practice panel): just play it when it lands.
      if (autoPlay) pendingAutoPlayRef.current = true
      return
    }

    const token = selectionTokenRef.current
    pendingAutoPlayRef.current = autoPlay
    setIsGenerating(true)
    try {
      const generated = await requestGrammarLesson(selected.level, selected.item.id, lang, explain)
      if (selectionTokenRef.current !== token) return
      setLesson(generated)
    } catch (err) {
      console.error('Grammar lesson request failed', err)
      if (selectionTokenRef.current !== token) return
      pendingAutoPlayRef.current = false
    } finally {
      if (selectionTokenRef.current === token) setIsGenerating(false)
    }
  }, [selected, lesson, player, isGenerating, lang, explain])

  const handlePlay = useCallback(() => loadLesson(true), [loadLesson])

  const handlePrepareExercises = useCallback(async () => {
    if (!selected || exercises || isExercisesLoading) return
    const token = selectionTokenRef.current
    setIsExercisesLoading(true)
    try {
      const generated = await requestGrammarExercises(selected.level, selected.item.id, lang, explain)
      if (selectionTokenRef.current === token) setExercises(generated)
    } catch (err) {
      // Fails silently like the lesson: the start button simply comes back.
      console.error('Grammar exercises request failed', err)
    } finally {
      if (selectionTokenRef.current === token) setIsExercisesLoading(false)
    }
  }, [selected, exercises, isExercisesLoading, lang, explain])

  function handleWrittenStart() {
    if (!selected) return
    writtenLogRef.current = logPracticeStart({ kind: 'grammar_written', variant: null, itemRef: selected.item.id, wordCount: null, list: null })
  }

  function handleWrittenComplete(score: number) {
    if (!selected) return
    awardClientXp({ activityType: 'grammar-coach.exercise', itemRef: `${selected.item.id}/written`, performanceScore: score })
    logPracticeFinish(writtenLogRef.current, score)
    writtenLogRef.current = null
    setMarks((m) => addMark(m, { kind: 'grammar_written', item_ref: selected.item.id, score: Math.round(score * 100) }))
  }

  function handleSpeakingStart() {
    if (!selected) return
    speakingLogRef.current = logPracticeStart({ kind: 'grammar_speaking', variant: null, itemRef: selected.item.id, wordCount: null, list: null })
  }

  function handleSpeakingComplete(score: number) {
    if (!selected) return
    logPracticeFinish(speakingLogRef.current, score)
    speakingLogRef.current = null
    setMarks((m) => addMark(m, { kind: 'grammar_speaking', item_ref: selected.item.id, score: Math.round(score * 100) }))
  }

  useEffect(() => {
    if (lesson && pendingAutoPlayRef.current) {
      pendingAutoPlayRef.current = false
      player.play()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson])

  // A lesson narrated through to its last segment is the finished Grammar Coach activity
  // (there are no checked answers to score, so no performance bonus). Fire-and-forget.
  useEffect(() => {
    if (player.isFinished && lesson && selected) {
      awardClientXp({ activityType: 'grammar-coach.exercise', itemRef: selected.item.id, performanceScore: null })
      // The tick in the lesson list; one row is enough, later viewings add nothing.
      if (!marks[selected.item.id]?.watched) {
        logPracticeFinish(logPracticeStart({ kind: 'grammar_lesson', variant: null, itemRef: selected.item.id, wordCount: null, list: null }))
        setMarks((m) => addMark(m, { kind: 'grammar_lesson', item_ref: selected.item.id, score: null }))
      }
    }
    // Only the moment the lesson finishes should award.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.isFinished])

  function handleTogglePlay() {
    if (player.isPlaying) {
      player.pause()
    } else if (player.isPaused) {
      player.resume()
    } else {
      handlePlay()
    }
  }

  // The explorer's "Open the lesson" links land here on the same mounted page, so a later
  // change of ?lesson= selects that lesson (the first one is handled by deepLinked above).
  const lessonParam = searchParams.get('lesson')
  const lastLessonParamRef = useRef(lessonParam)
  useEffect(() => {
    if (lessonParam === lastLessonParamRef.current) return
    lastLessonParamRef.current = lessonParam
    const found = lessonParam ? getGrammarItem(lessonParam) : undefined
    if (!found) return
    handleSelectItem(found.level, found.item)
    // The lesson board has just mounted; on a phone the rail sits above it, as for deepLinked.
    if (window.matchMedia('(max-width: 1023px)').matches) boardRef.current?.scrollIntoView({ block: 'start' })
    else window.scrollTo({ top: 0 })
    // handleSelectItem changes with the language; only a new ?lesson= should select.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonParam])

  function handleModeChange(next: CoachMode) {
    if (next === mode) return
    if (next !== 'lessons' && player.isPlaying) player.pause()
    const params = new URLSearchParams(searchParams)
    if (next === 'lessons') params.delete('mode')
    else params.set('mode', next)
    setSearchParams(params)
  }

  const boardStatus = isGenerating ? 'loading' : lesson ? 'content' : 'idle'
  const currentSegment = lesson?.segments[player.currentIndex]
  const t = boardThemes[theme]

  return (
    <div className="space-y-6">
      <PageHeading title={localizeFeature(lang, grammarFeature).title} subtitle={tr('grammarSubtitle')} />

      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
        {MODE_TABS.map((tab) => (
          <button
            key={tab.mode}
            type="button"
            aria-pressed={mode === tab.mode}
            onClick={() => handleModeChange(tab.mode)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              mode === tab.mode ? 'bg-amber-100 text-amber-700' : 'text-slate-400 hover:bg-slate-50'
            }`}
          >
            {tr(tab.label)}
          </button>
        ))}
      </div>

      {mode === 'explorer' ? (
        <TenseExplorer />
      ) : mode === 'game' ? (
        <TenseGame />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <GrammarRail selectedItemId={selected?.item.id ?? null} onSelectItem={handleSelectItem} marks={marks} />

          <div ref={boardRef} className="space-y-4 min-w-0 scroll-mt-20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {lang !== 'en' ? (
                <Segmented
                  label={tr('explainIn')}
                  value={explainChoice}
                  onChange={setExplainChoice}
                  options={[
                    { value: 'native', label: tr('explainNative') },
                    { value: 'en', label: tr('explainEnglish') },
                  ]}
                />
              ) : (
                <span />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Segmented
                  value={font}
                  onChange={setFont}
                  options={[
                    { value: 'clear', label: tr('boardFontClear') },
                    { value: 'chalk', label: tr('boardFontChalk') },
                  ]}
                />
                <Segmented
                  value={theme}
                  onChange={setTheme}
                  options={[
                    { value: 'green', label: tr('boardGreen') },
                    { value: 'black', label: tr('boardBlack') },
                  ]}
                />
              </div>
            </div>

            <ChalkBoard
              status={boardStatus}
              theme={theme}
              font={font}
              title={selected?.item.title}
              titleGloss={lang === 'hu' ? selected?.item.titleHu : undefined}
              step={lesson ? `${player.currentIndex + 1} / ${lesson.segments.length}` : undefined}
            >
              {currentSegment && <GrammarWidgetView widget={currentSegment.widget} theme={t} />}
            </ChalkBoard>

            {lesson && (
              <NarrationCaptions
                pieces={player.currentPieces}
                currentPiece={player.currentPiece}
                isPlaying={player.isPlaying}
                markEnglish={explain !== 'en'}
                visible={captions === 'on'}
                onToggle={() => setCaptions(captions === 'on' ? 'off' : 'on')}
              />
            )}

            <VoiceBar
              segmentCount={lesson?.segments.length ?? 0}
              currentIndex={player.currentIndex}
              isPlaying={player.isPlaying}
              isGenerating={isGenerating}
              hasLesson={Boolean(lesson)}
              rate={player.rate}
              onTogglePlay={handleTogglePlay}
              onPrev={() => player.goToSegment(player.currentIndex - 1)}
              onNext={() => player.goToSegment(player.currentIndex + 1)}
              onSeekSegment={player.goToSegment}
              onSetRate={player.setRate}
            />

            {player.nativeVoiceMissing && lesson && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">{tr('nativeVoiceMissing')}</p>
            )}

            {selected && (
              <PracticePanel
                key={`${selected.item.id}/${lang}/${explain}`}
                mode={practiceMode}
                onModeChange={setPracticeMode}
                lesson={lesson}
                isLessonLoading={isGenerating}
                onPrepareLesson={() => loadLesson(false)}
                exercises={exercises}
                isExercisesLoading={isExercisesLoading}
                onPrepareExercises={handlePrepareExercises}
                onWrittenStart={handleWrittenStart}
                onWrittenComplete={handleWrittenComplete}
                onSpeakingStart={handleSpeakingStart}
                onSpeakingComplete={handleSpeakingComplete}
                flagSource={`Grammar Coach · ${selected.item.id} (${selected.level}, lang ${lang}, explain ${explain})`}
              />
            )}

            {!selected && (
              <p className="text-center text-sm text-slate-400">{tr('pickGrammarPoint')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

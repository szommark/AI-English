import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type {
  GrammarChooseExercise,
  GrammarCorrectExercise,
  GrammarGapExercise,
  GrammarKeywordExercise,
  GrammarMatchExercise,
  GrammarOrderExercise,
  GrammarRespondExercise,
  GrammarRewriteExercise,
  GrammarSpotExercise,
} from '../../lib/types'
import { useLanguage } from '../../lib/i18n'
import {
  correctedSentence,
  finalPunctuation,
  GAP,
  gapParts,
  joinTiles,
  matchesAnswer,
  matchesGap,
  questionMarkMismatch,
  respondAnswers,
  sentenceTiles,
  transformAnswers,
  transformCue,
} from '../../lib/grammarExercises'
import type { ContentFlagTarget } from '../../lib/feedback'
import ContentFlagButton from '../ReportProblem/ContentFlagButton'

/** null until the learner checks the item; then whether it was right. */
export type ItemResult = boolean | null

interface ItemProps<T> {
  number: number
  item: T
  result: ItemResult
  onCheck: (correct: boolean) => void
  /** Where the item sits, for its flag ("Grammar Coach · b1-passive-simple (B1, hu) · rewrite"). */
  flagPanel: string
}

const RESULT_TEXT = { null: 'not checked yet', true: 'accepted', false: 'rejected' } as const

/** A flagged item's panel label and snapshot: its fields, then the learner's answer and the result. */
function flagTarget(panel: string, number: number, fields: [string, string | undefined][], learner: string, result: ItemResult): ContentFlagTarget {
  const lines = [...fields, ["Learner's answer", learner.trim() || '—'], ['Result', RESULT_TEXT[`${result}`]]]
  return {
    panel: `${panel} ${number}`,
    snapshot: lines
      .filter((l): l is [string, string] => !!l[1])
      .map(([label, text]) => `${label}: ${text}`)
      .join('\n'),
  }
}

/** Fisher–Yates; reshuffles (a few tries) if it lands on the original order. */
function shuffled<T>(items: T[]): T[] {
  for (let attempt = 0; attempt < 5; attempt++) {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    if (copy.some((v, i) => v !== items[i])) return copy
  }
  return items
}

function ItemShell({
  number,
  result,
  correctAnswer,
  note,
  explain,
  flag,
  children,
}: {
  number: number
  result: ItemResult
  correctAnswer: string
  /** Shown under a wrong answer, e.g. why an almost-right sentence was not accepted. */
  note?: string
  /** The rule behind the answer, shown once checked, right or wrong. */
  explain?: string
  flag: () => ContentFlagTarget
  children: ReactNode
}) {
  const { t } = useLanguage()
  return (
    <li className="flex gap-3">
      <span className="mt-1.5 w-5 shrink-0 text-right text-sm font-semibold text-slate-400">{number}.</span>
      <div className="min-w-0 flex-1 space-y-2">
        {children}
        {result === true && <p className="text-sm font-medium text-emerald-600">✓ {t('answerCorrect')}</p>}
        {result === false && (
          <p className="text-sm text-rose-600">
            ✗ {t('answerWrong')} <span className="font-medium text-slate-700">{correctAnswer}</span>
          </p>
        )}
        {result === false && note && <p className="text-sm text-slate-600">{note}</p>}
        {result !== null && explain && <p className="text-sm text-slate-500">{explain}</p>}
      </div>
      <ContentFlagButton target={flag} className="mt-1" />
    </li>
  )
}

/** The sentence an item builds on, shown above it: the direct speech, or who a pronoun stands for. */
function Context({ text }: { text?: string }) {
  return text ? <p className="pt-1 text-sm text-slate-700">{text}</p> : null
}

function CheckButton({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  const { t } = useLanguage()
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {t('checkAnswer')}
    </button>
  )
}

const inputClass =
  'rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200 disabled:bg-slate-50'

export function OrderItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarOrderExercise>) {
  const { t } = useLanguage()
  const punctuation = finalPunctuation(item.answer)
  // Tiles are tracked by index: a sentence can use the same word twice.
  const [tiles] = useState(() => shuffled([...sentenceTiles(item.answer), ...(item.extra ? [item.extra] : [])]))
  const [picked, setPicked] = useState<number[]>([])
  const checked = result !== null
  const built = joinTiles(picked.map((i) => tiles[i]), punctuation)

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={item.answer}
      flag={() =>
        flagTarget(
          flagPanel,
          number,
          [
            ['Context', item.context],
            ['Correct sentence', item.answer],
            ['Other accepted orders', item.alternatives?.join(' | ')],
            ['Extra word', item.extra],
          ],
          built,
          result,
        )
      }
    >
      <Context text={item.context} />
      <div className="flex flex-wrap items-start gap-2">
        <div className="flex min-h-[2.5rem] flex-1 flex-wrap items-center gap-1.5 rounded-lg border-2 border-dashed border-slate-200 bg-white/70 px-2 py-1.5">
          {picked.length === 0 && <span className="px-1 text-sm text-slate-400">{t('orderPlaceholder')}</span>}
          {picked.map((tileIndex, position) => (
            <button
              key={tileIndex}
              disabled={checked}
              onClick={() => setPicked((p) => p.filter((_, i) => i !== position))}
              className="rounded-md bg-amber-100 px-2 py-0.5 text-sm text-amber-900 transition hover:bg-amber-200 disabled:hover:bg-amber-100"
            >
              {position === 0 ? tiles[tileIndex].charAt(0).toUpperCase() + tiles[tileIndex].slice(1) : tiles[tileIndex]}
            </button>
          ))}
          {picked.length > 0 && <span className="text-sm text-slate-500">{punctuation}</span>}
        </div>
        {!checked && <CheckButton disabled={picked.length === 0} onClick={() => onCheck(matchesAnswer(built, [item.answer, ...(item.alternatives ?? [])]))} />}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tiles.map((tile, i) =>
          picked.includes(i) ? null : (
            <button
              key={i}
              disabled={checked}
              onClick={() => setPicked((p) => [...p, i])}
              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-sm text-slate-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 disabled:opacity-50"
            >
              {tile}
            </button>
          ),
        )}
      </div>
    </ItemShell>
  )
}

/** A sentence with an input in its gap. */
function GapSentence({
  number,
  before,
  after,
  cue,
  value,
  onChange,
  onCheck,
  checked,
}: {
  number: number
  before: string
  after: string
  cue?: string
  value: string
  onChange: (value: string) => void
  onCheck: () => void
  checked: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="min-w-0 flex-1 basis-full text-sm leading-8 text-slate-700 sm:basis-0">
        {before}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onCheck()}
          disabled={checked}
          aria-label={`${number}.`}
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          className={`${inputClass} mx-1 w-36`}
        />
        {cue && <span className="text-slate-500">({cue})</span>}
        {after}
      </p>
      {!checked && <CheckButton disabled={!value.trim()} onClick={onCheck} />}
    </div>
  )
}

export function GapItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarGapExercise>) {
  const [value, setValue] = useState('')
  const checked = result !== null
  const { before, cue, after } = gapParts(item.sentence, item.cue ?? '')
  // The context already gives what the learner needs, so a bracket would only repeat it.
  const shownCue = item.context ? undefined : cue || undefined
  const check = () => {
    if (!checked && value.trim()) onCheck(matchesGap(item.sentence, value, item.answers))
  }

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={item.answers[0]}
      flag={() =>
        flagTarget(
          flagPanel,
          number,
          [
            ['Context', item.context],
            ['Shown as', `${before}___${shownCue ? ` (${shownCue})` : ''}${after}`],
            ['Stored sentence', item.sentence],
            ['Stored cue', item.cue],
            ['Accepted answers', item.answers.join(' | ')],
          ],
          value,
          result,
        )
      }
    >
      <Context text={item.context} />
      <GapSentence number={number} before={before} after={after} cue={shownCue} value={value} onChange={setValue} onCheck={check} checked={checked} />
    </ItemShell>
  )
}

/** How far a pointer moves before a press on a word counts as dragging it. */
const DRAG_START_PX = 6

/**
 * Word box: drag each word into its gap, or tap it to fill the marked gap. Pointer events
 * rather than HTML drag and drop, which phones don't support. Checked all at once, like a
 * matching section.
 */
export function BoxExercise({
  items,
  words,
  reusable,
  results,
  onCheck,
  flagPanel,
}: {
  items: GrammarGapExercise[]
  words: string[]
  /** The same word may fill several gaps (this, that, these, those). */
  reusable: boolean
  results: ItemResult[]
  onCheck: (results: boolean[]) => void
  flagPanel: string
}) {
  const { t } = useLanguage()
  const root = useRef<HTMLDivElement>(null)
  /** For each gap the index of the word in it. */
  const [placed, setPlaced] = useState<(number | null)[]>(() => items.map(() => null))
  const [active, setActive] = useState(0)
  const [drag, setDrag] = useState<{ word: number; x: number; y: number; over: number | null } | null>(null)
  const press = useRef<{ word: number; x: number; y: number; moved: boolean } | null>(null)
  const checked = results.some((r) => r !== null)
  const full = !placed.includes(null)

  const place = (gap: number, word: number) => {
    const next = placed.map((w, i) => (i === gap ? word : !reusable && w === word ? null : w))
    setPlaced(next)
    const open = next.findIndex((w, i) => w === null && i > gap)
    setActive(open >= 0 ? open : next.includes(null) ? next.indexOf(null) : gap)
  }

  const gapAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-gap]')
    return el && root.current?.contains(el) ? Number(el.dataset.gap) : null
  }

  const onMove = (e: PointerEvent) => {
    const p = press.current
    if (!p || e.buttons === 0) return
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_START_PX) return
    p.moved = true
    setDrag({ word: p.word, x: e.clientX, y: e.clientY, over: gapAt(e.clientX, e.clientY) })
  }

  const onUp = (e: PointerEvent) => {
    const p = press.current
    if (p?.moved) {
      const gap = gapAt(e.clientX, e.clientY)
      if (gap !== null) place(gap, p.word)
    }
    setDrag(null)
  }

  return (
    <div ref={root} className="space-y-4">
      {!checked && (
        <ul className="ml-8 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white/70 px-3 py-2">
          {words.map((word, w) => {
            const used = !reusable && placed.includes(w)
            return (
              <li key={word}>
                <button
                  disabled={used}
                  onPointerDown={(e) => {
                    press.current = { word: w, x: e.clientX, y: e.clientY, moved: false }
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={() => {
                    press.current = null
                    setDrag(null)
                  }}
                  onClick={(e) => {
                    // The click that ends a drag has already done its work; a key press (detail 0) never is one.
                    if (e.detail === 0 || !press.current?.moved) place(active, w)
                    press.current = null
                  }}
                  className={`${optionClass} touch-none select-none border-amber-300 bg-amber-50 font-medium text-amber-900 enabled:cursor-grab enabled:hover:bg-amber-100 disabled:opacity-30`}
                >
                  {word}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <ol className="space-y-4">
        {items.map((item, i) => {
          const [before, after = ''] = item.sentence.split(GAP)
          const word = placed[i] === null ? '' : words[placed[i]]
          const shown = before.trim() === '' ? word.charAt(0).toUpperCase() + word.slice(1) : word
          return (
            <ItemShell
              key={i}
              number={i + 1}
              result={results[i]}
              correctAnswer={item.answers[0]}
              flag={() =>
                flagTarget(flagPanel, i + 1, [['Context', item.context], ['Sentence', item.sentence], ['Word box', words.join(' | ')], ['Accepted answers', item.answers.join(' | ')]], word, results[i])
              }
            >
              <Context text={item.context} />
              <p className="text-sm leading-9 text-slate-700">
                {before}
                <button
                  data-gap={i}
                  disabled={checked}
                  aria-label={`${i + 1}. ${shown || t('boxEmptyGap')}`}
                  onClick={() => {
                    setActive(i)
                    setPlaced((p) => p.map((w, k) => (k === i ? null : w)))
                  }}
                  className={`mx-1 inline-flex min-h-8 min-w-20 items-center justify-center rounded-lg border px-3 align-middle leading-none transition ${
                    drag?.over === i
                      ? 'border-amber-500 bg-amber-100'
                      : word
                        ? 'border-slate-300 bg-white font-medium text-slate-900'
                        : active === i && !checked
                          ? 'border-dashed border-amber-400 bg-amber-50'
                          : 'border-dashed border-slate-300 bg-white/60'
                  }`}
                >
                  {shown}
                </button>
                {after}
              </p>
            </ItemShell>
          )
        })}
      </ol>
      {!checked && (
        <div className="pl-8">
          <CheckButton disabled={!full} onClick={() => onCheck(items.map((item, i) => matchesGap(item.sentence, words[placed[i]!], item.answers)))} />
        </div>
      )}
      {drag && (
        <span
          aria-hidden
          style={{ left: drag.x, top: drag.y }}
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-amber-400 bg-amber-100 px-3 py-1.5 text-sm font-medium text-amber-900 shadow-lg"
        >
          {words[drag.word]}
        </span>
      )}
    </div>
  )
}

/** Key word transformation: the first sentence, the key word, and the second sentence to complete. */
export function KeywordItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarKeywordExercise>) {
  const [value, setValue] = useState('')
  const checked = result !== null
  const [before, after = ''] = item.second.split(GAP)
  const check = () => {
    if (!checked && value.trim()) onCheck(matchesGap(item.second, value, item.answers))
  }

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={item.answers[0]}
      flag={() =>
        flagTarget(
          flagPanel,
          number,
          [
            ['First sentence', item.first],
            ['Key word', item.keyword],
            ['Second sentence', item.second],
            ['Accepted answers', item.answers.join(' | ')],
          ],
          value,
          result,
        )
      }
    >
      <p className="pt-1 text-sm text-slate-700">{item.first}</p>
      <p className="text-sm font-semibold tracking-wide text-amber-800">{item.keyword}</p>
      <GapSentence number={number} before={before} after={after} value={value} onChange={setValue} onCheck={check} checked={checked} />
    </ItemShell>
  )
}

const optionClass = 'rounded-lg border px-3 py-1.5 text-left text-sm transition disabled:cursor-default'

/** Choose the option for the gap, or (without a sentence) the one correct sentence. A tap answers. */
export function ChoiceItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarChooseExercise | GrammarSpotExercise>) {
  const [picked, setPicked] = useState<number | null>(null)
  const checked = result !== null
  const sentence = 'sentence' in item ? item.sentence : undefined

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={item.options[item.answer]}
      explain={item.explain}
      flag={() =>
        flagTarget(
          flagPanel,
          number,
          [
            ['Context', item.context],
            ['Sentence', sentence],
            ['Options', item.options.join(' | ')],
            ['Right option', item.options[item.answer]],
            ['Explanation', item.explain],
          ],
          picked === null ? '' : item.options[picked],
          result,
        )
      }
    >
      <Context text={item.context} />
      {sentence && <p className="pt-1 text-sm text-slate-700">{sentence.split(GAP).join('______')}</p>}
      <div className={sentence ? 'flex flex-wrap gap-2' : 'flex flex-col items-stretch gap-1.5'}>
        {item.options.map((option, i) => (
          <button
            key={i}
            disabled={checked}
            aria-pressed={picked === i}
            onClick={() => {
              setPicked(i)
              onCheck(i === item.answer)
            }}
            className={`${optionClass} ${
              checked && i === item.answer
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : checked && picked === i
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-slate-200 bg-white text-slate-700 enabled:hover:border-amber-300 enabled:hover:bg-amber-50'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </ItemShell>
  )
}

/**
 * Match: tap a left part, then its right part. The pairs depend on each other, so the whole
 * section is checked at once; onCheck gets one result per pair.
 */
export function MatchExercise({
  items,
  results,
  onCheck,
  flagPanel,
}: {
  items: GrammarMatchExercise[]
  results: ItemResult[]
  onCheck: (results: boolean[]) => void
  flagPanel: string
}) {
  const { t } = useLanguage()
  const [rightOrder] = useState(() => shuffled(items.map((_, i) => i)))
  /** For each left part the index of the right part joined to it. */
  const [pairs, setPairs] = useState<(number | null)[]>(() => items.map(() => null))
  const [active, setActive] = useState(0)
  const checked = results.some((r) => r !== null)
  const free = rightOrder.filter((i) => !pairs.includes(i))

  const join = (right: number) => {
    const next = pairs.map((p, i) => (i === active ? right : p))
    setPairs(next)
    const open = next.findIndex((p, i) => p === null && i > active)
    setActive(open >= 0 ? open : Math.max(0, next.indexOf(null)))
  }

  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {items.map((item, i) => {
          const pair = pairs[i]
          return (
            <ItemShell
              key={i}
              number={i + 1}
              result={results[i]}
              correctAnswer={item.right}
              flag={() => flagTarget(flagPanel, i + 1, [['Left', item.left], ['Right', item.right]], pair === null ? '' : items[pair].right, results[i])}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={checked}
                  aria-pressed={active === i}
                  onClick={() => {
                    setActive(i)
                    setPairs((p) => p.map((v, k) => (k === i ? null : v)))
                  }}
                  className={`${optionClass} ${active === i && !checked ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-700'}`}
                >
                  {item.left}
                </button>
                <span aria-hidden className="text-slate-400">→</span>
                <span className={`text-sm ${pair === null ? 'text-slate-400' : 'text-slate-800'}`}>{pair === null ? '…' : items[pair].right}</span>
              </div>
            </ItemShell>
          )
        })}
      </ol>
      {!checked && (
        <div className="flex flex-wrap items-center gap-2 pl-8">
          {free.map((i) => (
            <button
              key={i}
              onClick={() => join(i)}
              className={`${optionClass} border-slate-200 bg-white text-slate-700 shadow-sm hover:border-amber-300 hover:bg-amber-50`}
            >
              {items[i].right}
            </button>
          ))}
          {free.length === 0 && <CheckButton disabled={false} onClick={() => onCheck(pairs.map((p, i) => p === i))} />}
          {free.length === 0 && <span className="text-sm text-slate-500">{t('matchChange')}</span>}
        </div>
      )}
    </div>
  )
}

/** A full-sentence answer on one line. */
function SentenceInput({ number, value, onChange, onCheck, checked, canCheck }: { number: number; value: string; onChange: (value: string) => void; onCheck: () => void; checked: boolean; canCheck: boolean }) {
  const { t } = useLanguage()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onCheck()}
        disabled={checked}
        placeholder={t('transformPlaceholder')}
        aria-label={`${number}.`}
        autoComplete="off"
        spellCheck={false}
        className={`${inputClass} min-w-0 flex-1`}
      />
      {!checked && <CheckButton disabled={!canCheck} onClick={onCheck} />}
    </div>
  )
}

export function RespondItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarRespondExercise>) {
  const [value, setValue] = useState('')
  const checked = result !== null
  const check = () => {
    if (!checked && value.trim()) onCheck(matchesAnswer(value, respondAnswers(item.answers)))
  }

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={item.answers[0]}
      flag={() => flagTarget(flagPanel, number, [['Question', item.question], ['Cue', item.cue], ['Accepted answers', item.answers.join(' | ')]], value, result)}
    >
      <p className="pt-1 text-sm text-slate-700">
        {item.question} <span className="text-slate-500">({item.cue})</span>
      </p>
      <SentenceInput number={number} value={value} onChange={setValue} onCheck={check} checked={checked} canCheck={!!value.trim()} />
    </ItemShell>
  )
}

/** Error correction: the wrong sentence stands in the input, and the learner mends it there. */
export function CorrectItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarCorrectExercise>) {
  const [value, setValue] = useState(item.sentence)
  const checked = result !== null
  const accepted = item.answers.map((a) => correctedSentence(item, a))
  const canCheck = !!value.trim() && value.trim() !== item.sentence
  const check = () => {
    if (!checked && canCheck) onCheck(matchesAnswer(value, accepted))
  }

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={accepted[0]}
      explain={item.explain}
      flag={() =>
        flagTarget(
          flagPanel,
          number,
          [
            ['Sentence with the mistake', item.sentence],
            ['Mistake', item.wrong],
            ['Accepted corrections', item.answers.join(' | ')],
            ['Explanation', item.explain],
          ],
          value,
          result,
        )
      }
    >
      {checked && <p className="pt-1 text-sm text-slate-500">{item.sentence}</p>}
      <SentenceInput number={number} value={value} onChange={setValue} onCheck={check} checked={checked} canCheck={canCheck} />
    </ItemShell>
  )
}

export function RewriteItem({ number, item, result, onCheck, flagPanel }: ItemProps<GrammarRewriteExercise>) {
  const { t } = useLanguage()
  const [value, setValue] = useState('')
  const checked = result !== null
  const cue = transformCue(item)
  const accepted = transformAnswers(item)
  // Right words, wrong end mark: "She asked if I was coming?" is not accepted, and says why.
  const wrongMark = questionMarkMismatch(value, accepted) && matchesAnswer(value, accepted)
  const check = () => {
    if (!checked && value.trim()) onCheck(matchesAnswer(value, accepted) && !questionMarkMismatch(value, accepted))
  }

  return (
    <ItemShell
      number={number}
      result={result}
      correctAnswer={item.answers[0]}
      note={wrongMark ? t(/\?\s*$/.test(value) ? 'answerWrongEndMark' : 'answerWrongEndMarkQuestion') : undefined}
      flag={() =>
        flagTarget(
          flagPanel,
          number,
          [
            ['Source', item.source],
            ['Cue shown', cue],
            ['Stored cue', item.cue],
            ['Accepted answers', item.answers.join(' | ')],
          ],
          value,
          result,
        )
      }
    >
      <p className="pt-1 text-sm text-slate-700">
        {item.source}
        {cue && <span className="text-slate-500"> ({cue})</span>}
      </p>
      <SentenceInput number={number} value={value} onChange={setValue} onCheck={check} checked={checked} canCheck={!!value.trim()} />
    </ItemShell>
  )
}

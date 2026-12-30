import { useEffect, useState, type ReactNode } from 'react'
import type { GrammarExerciseSection, GrammarExerciseSet } from '../../lib/types'
import { boxWord } from '../../lib/grammarExercises'
import { useLanguage } from '../../lib/i18n'
import {
  BoxExercise,
  ChoiceItem,
  CorrectItem,
  GapItem,
  KeywordItem,
  MatchExercise,
  OrderItem,
  RespondItem,
  RewriteItem,
  type ItemResult,
} from './WrittenExercises'

const emptyResults = (set: GrammarExerciseSet): ItemResult[][] => set.sections.map((s) => s.items.map(() => null))

const KIND_TEXT = {
  match: ['matchTitle', 'matchInstruction'],
  choose: ['chooseTitle', 'chooseInstruction'],
  spot: ['spotTitle', 'spotInstruction'],
  order: ['orderTitle', 'orderInstruction'],
  rewrite: ['transformTitle', 'rewriteInstruction'],
  respond: ['respondTitle', 'respondInstruction'],
  keyword: ['keywordTitle', 'keywordInstruction'],
  correct: ['correctTitle', 'correctInstruction'],
} as const

const GAP_INSTRUCTION = {
  cue: 'gapCueInstruction',
  context: 'gapContextInstruction',
  box: 'gapBoxInstruction',
  open: 'gapOpenInstruction',
} as const

/** The section's title and what to do in it. */
function useSectionText() {
  const { t } = useLanguage()
  return (section: GrammarExerciseSection): { title: string; instruction: string } => {
    if (section.kind === 'gap' && section.mode === 'box') return { title: t('boxTitle'), instruction: t(section.words ? 'gapWordsInstruction' : 'gapBoxInstruction') }
    if (section.kind === 'gap' && section.words) return { title: t('writeWordTitle'), instruction: t('gapWriteWordsInstruction', { words: section.words.join(', ') }) }
    if (section.kind === 'gap') return { title: t('formTitle'), instruction: t(GAP_INSTRUCTION[section.mode]) }
    const [title, instruction] = KIND_TEXT[section.kind]
    if (section.kind === 'rewrite' && section.instruction) return { title: t(title), instruction: section.instruction }
    if (section.kind === 'order' && section.items.some((i) => i.extra)) return { title: t(title), instruction: t('orderInstructionExtra') }
    return { title: t(title), instruction: t(instruction) }
  }
}

function SectionBlock({ number, title, instruction, children }: { number: number; title: string; instruction: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">
          {number}. {title}
        </h3>
        <p className="text-sm text-slate-500">{instruction}</p>
      </div>
      {children}
    </section>
  )
}

/** The words of a gap fill's box: a closed set, or every item's answer and one extra word in alphabetical order. */
function boxWords(section: Extract<GrammarExerciseSection, { kind: 'gap' }>): string[] {
  if (section.words) return section.words
  const words = [...section.items.map((i) => boxWord(i.sentence, i.answers[0])), ...(section.extra ? [section.extra] : [])]
  return words.sort((x, y) => x.localeCompare(y, 'en'))
}

/** A section's items, each with its result and its own check. */
function SectionItems({
  section,
  results,
  onCheck,
  flagPanel,
}: {
  section: GrammarExerciseSection
  results: ItemResult[]
  onCheck: (index: number, correct: boolean) => void
  flagPanel: string
}) {
  const props = (i: number) => ({ number: i + 1, result: results[i], onCheck: (correct: boolean) => onCheck(i, correct), flagPanel })
  switch (section.kind) {
    case 'match':
      return <MatchExercise items={section.items} results={results} onCheck={(all) => all.forEach((correct, i) => onCheck(i, correct))} flagPanel={flagPanel} />
    case 'choose':
      return <ol className="space-y-4">{section.items.map((item, i) => <ChoiceItem key={i} item={item} {...props(i)} />)}</ol>
    case 'spot':
      return <ol className="space-y-4">{section.items.map((item, i) => <ChoiceItem key={i} item={item} {...props(i)} />)}</ol>
    case 'gap':
      if (section.mode === 'box') {
        return (
          <BoxExercise
            items={section.items}
            words={boxWords(section)}
            reusable={!!section.words}
            results={results}
            onCheck={(all) => all.forEach((correct, i) => onCheck(i, correct))}
            flagPanel={flagPanel}
          />
        )
      }
      return <ol className="space-y-4">{section.items.map((item, i) => <GapItem key={i} item={item} {...props(i)} />)}</ol>
    case 'order':
      return <ol className="space-y-4">{section.items.map((item, i) => <OrderItem key={i} item={item} {...props(i)} />)}</ol>
    case 'rewrite':
      return <ol className="space-y-4">{section.items.map((item, i) => <RewriteItem key={i} item={item} {...props(i)} />)}</ol>
    case 'respond':
      return <ol className="space-y-4">{section.items.map((item, i) => <RespondItem key={i} item={item} {...props(i)} />)}</ol>
    case 'keyword':
      return <ol className="space-y-4">{section.items.map((item, i) => <KeywordItem key={i} item={item} {...props(i)} />)}</ol>
    case 'correct':
      return <ol className="space-y-4">{section.items.map((item, i) => <CorrectItem key={i} item={item} {...props(i)} />)}</ol>
  }
}

/**
 * The three sections of one grammar point's written practice. Items are checked one by one (a
 * matching section all at once); the first check of each round calls onStart, and once all
 * are checked, onComplete gets the share answered correctly (0–1).
 */
export default function WrittenPractice({
  set,
  onStart,
  onComplete,
  flagSource,
}: {
  set: GrammarExerciseSet
  onStart?: () => void
  onComplete: (score: number) => void
  /** Names the set in item flags, e.g. "Grammar Coach · b1-passive-simple (B1, hu)". */
  flagSource: string
}) {
  const { t } = useLanguage()
  const sectionText = useSectionText()
  const [results, setResults] = useState(() => emptyResults(set))
  // Bumped by "Start over" to remount the items with fresh inputs and reshuffled tiles.
  const [round, setRound] = useState(0)

  const all = results.flat()
  const checkedCount = all.filter((r) => r !== null).length
  const correctCount = all.filter((r) => r === true).length
  const isDone = checkedCount === all.length
  const started = checkedCount > 0

  useEffect(() => {
    if (started) onStart?.()
    // Only the first check of a round (or after "Start over") counts as a start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started])

  useEffect(() => {
    if (isDone) onComplete(correctCount / all.length)
    // Only the moment the last item is checked should report.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone])

  const record = (section: number) => (index: number, correct: boolean) =>
    setResults((r) => r.map((items, s) => (s === section ? items.map((v, i) => (i === index ? correct : v)) : items)))

  const startOver = () => {
    setResults(emptyResults(set))
    setRound((n) => n + 1)
  }

  return (
    <div key={round} className="space-y-6">
      {set.sections.map((section, s) => (
        <SectionBlock key={s} number={s + 1} {...sectionText(section)}>
          <SectionItems section={section} results={results[s]} onCheck={record(s)} flagPanel={`${flagSource} · ${section.kind}`} />
        </SectionBlock>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <p className={`text-sm ${isDone ? 'font-semibold text-amber-700' : 'text-slate-500'}`}>
          {isDone
            ? t('writtenDone', { correct: correctCount, total: all.length })
            : t('writtenProgress', { checked: checkedCount, total: all.length, correct: correctCount })}
        </p>
        {checkedCount > 0 && (
          <button onClick={startOver} className="text-sm text-indigo-600 hover:underline">
            {t('startOver')}
          </button>
        )}
      </div>
    </div>
  )
}

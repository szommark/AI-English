import { useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Search, X } from 'lucide-react'
import { getGrammarItem, grammarCurriculum, type CefrLevel, type GrammarItem } from '../../data/grammarCurriculum'
import { highlightMatches, normalizeSearchText, searchGrammar } from '../../lib/grammarSearch'
import { useLanguage } from '../../lib/i18n'
import { MARK_SLOTS, type GrammarMarks, type LessonMarks } from '../../lib/grammarMarks'
import { EmptySlot, MedalIcon } from './MedalIcon'

/** Three medal slots for one practice mode: the best attempts first, then empty stars. */
function MedalSlots({ scores, label }: { scores: number[]; label: (score: number) => string }) {
  return (
    <span className="inline-flex items-center gap-px">
      {Array.from({ length: MARK_SLOTS }, (_, i) =>
        i < scores.length ? <MedalIcon key={i} score={scores[i]} title={label(scores[i])} /> : <EmptySlot key={i} />,
      )}
    </span>
  )
}

/** A lesson's marks: ✓ when watched to the end, then speaking / written medals. */
function LessonMarkLine({ marks }: { marks: LessonMarks }) {
  const { t } = useLanguage()
  return (
    <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-300">
      {marks.watched ? (
        <span title={t('markWatched')} aria-label={t('markWatched')} role="img" className="inline-flex">
          <Check aria-hidden strokeWidth={3} className="h-3.5 w-3.5 text-emerald-600" />
        </span>
      ) : (
        <span className="inline-block w-3.5" />
      )}
      <MedalSlots scores={marks.speaking} label={(score) => t('markSpeaking', { score })} />
      <span aria-hidden>/</span>
      <MedalSlots scores={marks.written} label={(score) => t('markWritten', { score })} />
    </span>
  )
}

/** What the marks mean, under the list. */
function MarkLegend() {
  const { t } = useLanguage()
  return (
    <div className="space-y-1 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1">
          <Check aria-hidden strokeWidth={3} className="h-3.5 w-3.5 text-emerald-600" />
          {t('markWatched')}
        </span>
        <span>{t('markModes')}</span>
      </p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {[95, 80, 60, 30].map((score) => (
          <span key={score} className="inline-flex items-center gap-1">
            <MedalIcon score={score} />
            {score >= 90 ? '90%+' : score >= 75 ? '75%+' : score >= 50 ? '50%+' : t('markBelow50')}
          </span>
        ))}
      </p>
    </div>
  )
}

function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightMatches(text, query).map((run, i) =>
        run.match ? (
          <mark key={i} className="rounded-sm bg-amber-200/70 text-inherit">
            {run.text}
          </mark>
        ) : (
          <span key={i}>{run.text}</span>
        ),
      )}
    </>
  )
}

export default function GrammarRail({
  selectedItemId,
  onSelectItem,
  marks = {},
}: {
  selectedItemId: string | null
  onSelectItem: (level: CefrLevel, item: GrammarItem) => void
  /** The learner's ticks and medals per lesson id (src/lib/grammarMarks.ts). */
  marks?: GrammarMarks
}) {
  const { t } = useLanguage()
  // Opens on the level of an already-selected item (a deep-linked lesson), else A1.
  const [expanded, setExpanded] = useState<Set<CefrLevel>>(
    () => new Set([(selectedItemId && getGrammarItem(selectedItemId)?.level) || 'A1']),
  )
  const [query, setQuery] = useState('')

  const isSearching = normalizeSearchText(query) !== ''
  const results = useMemo(() => (isSearching ? searchGrammar(query) : null), [isSearching, query])
  const resultCount = results?.reduce((sum, g) => sum + g.items.length, 0) ?? 0

  // While searching, show only matching levels (all open); otherwise the learner's own accordion.
  const groups = results
    ? results.map((r) => ({ ...grammarCurriculum.find((g) => g.level === r.level)!, items: r.items }))
    : grammarCurriculum

  function toggleLevel(level: CefrLevel) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(level)) next.delete(level)
      else next.add(level)
      return next
    })
  }

  return (
    <nav className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQuery('')
            }}
            placeholder={t('grammarSearchPlaceholder')}
            aria-label={t('grammarSearchLabel')}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-8 text-sm text-slate-700 placeholder:text-slate-400 focus:border-amber-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label={t('grammarSearchClear')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {isSearching && (
          <p className="mt-2 px-1 text-xs text-slate-400" aria-live="polite">
            {resultCount > 0 ? t('grammarSearchResultCount', { n: resultCount }) : t('grammarSearchNoResults', { q: query.trim() })}
          </p>
        )}
      </div>

      {groups.map((group) => {
        const isOpen = isSearching || expanded.has(group.level)
        return (
          <div key={group.level} className="border-b border-slate-100 last:border-b-0">
            <button
              onClick={() => !isSearching && toggleLevel(group.level)}
              className={`w-full flex items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-slate-700 ${
                isSearching ? 'cursor-default' : 'hover:bg-slate-50'
              }`}
            >
              <span>{group.label}</span>
              {isSearching ? (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{group.items.length}</span>
              ) : isOpen ? (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {isOpen && (
              <ul className={`pb-2 overflow-y-auto ${isSearching ? '' : 'max-h-96'}`}>
                {group.items.map((item) => {
                  const isSelected = item.id === selectedItemId
                  const itemMarks = marks[item.id]
                  // Surface the Hungarian title when that's where the query matched.
                  const showHu =
                    isSearching &&
                    !highlightMatches(item.title, query).some((r) => r.match) &&
                    highlightMatches(item.titleHu, query).some((r) => r.match)
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => onSelectItem(group.level, item)}
                        className={`w-full flex items-start gap-2 px-4 py-2 text-left text-sm transition ${
                          isSelected ? 'bg-amber-50 text-amber-800 font-medium' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {item.review ? (
                          // Tense reviews are signalled by their number instead of a status dot.
                          <span
                            aria-hidden
                            className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-indigo-100 px-1 text-[10px] font-bold text-indigo-700"
                          >
                            {item.review.number}
                          </span>
                        ) : (
                          <span className="grid h-5 w-5 shrink-0 place-items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate">{isSearching ? <Highlighted text={item.title} query={query} /> : item.title}</span>
                          {showHu && (
                            <span className="block truncate text-xs text-slate-400">
                              <Highlighted text={item.titleHu} query={query} />
                            </span>
                          )}
                          {itemMarks && <LessonMarkLine marks={itemMarks} />}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}

      <MarkLegend />
    </nav>
  )
}

import { Plus } from 'lucide-react'
import {
  CLUB_LIMITS,
  type ConversationSection as Conversation,
  type GroupType,
  type OpeningSection as Opening,
  type OpeningVersion,
  type PanelSection as Panel,
  type QuestionItem,
} from '../../lib/clubEvents'
import { Field, LinesField, RowButtons, TextArea, buttonClass, inputClass, moveItem } from './fields'

const GROUP_TYPES: { id: GroupType; label: string; hint: string }[] = [
  { id: 'new', label: 'New', hint: 'Haven’t talked before' },
  { id: 'long', label: 'Long-standing', hint: 'Know each other: no introductions' },
  { id: 'mixed', label: 'Mixed', hint: 'Both versions' },
]

function VersionEditor({ title, value, onChange }: { title: string; value: OpeningVersion; onChange: (v: OpeningVersion) => void }) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
      <LinesField label="Tips" value={value.tips} onChange={(tips) => onChange({ ...value, tips })} maxItems={CLUB_LIMITS.tipsMax} maxChars={CLUB_LIMITS.tip} />
      <LinesField label="Opening phrases" value={value.openers} onChange={(openers) => onChange({ ...value, openers })} maxItems={CLUB_LIMITS.phrasesMax} maxChars={CLUB_LIMITS.phrase} />
      <LinesField label="Follow-up phrases" value={value.followUps} onChange={(followUps) => onChange({ ...value, followUps })} maxItems={CLUB_LIMITS.phrasesMax} maxChars={CLUB_LIMITS.phrase} />
    </div>
  )
}

export function OpeningSection({ value, onChange }: { value: Opening; onChange: (next: Opening) => void }) {
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-slate-600">Group type for this event</legend>
        <div className="flex flex-wrap gap-2">
          {GROUP_TYPES.map((g) => (
            <label
              key={g.id}
              className={`flex cursor-pointer flex-col rounded-lg border px-3 py-2 text-sm ${value.groupType === g.id ? 'border-indigo-500 bg-indigo-50 text-indigo-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}
            >
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name="group-type" checked={value.groupType === g.id} onChange={() => onChange({ ...value, groupType: g.id })} />
                {g.label}
              </span>
              <span className="text-xs text-slate-500">{g.hint}</span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400">Switching keeps the other version’s text; only the chosen version(s) are checked and printed.</p>
      </fieldset>
      <div className="grid gap-4 lg:grid-cols-2">
        {value.groupType !== 'long' && (
          <VersionEditor title="Haven’t talked before" value={value.newcomers} onChange={(newcomers) => onChange({ ...value, newcomers })} />
        )}
        {value.groupType !== 'new' && (
          <VersionEditor title="Long-standing members" value={value.regulars} onChange={(regulars) => onChange({ ...value, regulars })} />
        )}
      </div>
    </div>
  )
}

export function QuestionList({
  value,
  onChange,
  min,
  max,
}: {
  value: QuestionItem[]
  onChange: (next: QuestionItem[]) => void
  min: number
  max: number
}) {
  const set = (i: number, patch: Partial<QuestionItem>) => onChange(value.map((q, j) => (j === i ? { ...q, ...patch } : q)))
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-700">Questions</h3>
        <span className={`text-xs ${value.length < min ? 'text-amber-700' : 'text-slate-400'}`}>
          {value.length} ({min}–{max} needed)
        </span>
      </div>
      <ol className="space-y-2">
        {value.map((q, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 w-5 shrink-0 text-right text-xs text-slate-400">{i + 1}.</span>
            <div className="grid flex-1 gap-1.5 md:grid-cols-2">
              <input value={q.question} maxLength={CLUB_LIMITS.question} placeholder="Question" onChange={(e) => set(i, { question: e.target.value })} className={inputClass} />
              <input value={q.followUp} maxLength={CLUB_LIMITS.followUp} placeholder="Follow-up (optional)" onChange={(e) => set(i, { followUp: e.target.value })} className={inputClass} />
            </div>
            <RowButtons index={i} count={value.length} onMove={(f, t) => onChange(moveItem(value, f, t))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ol>
      <button type="button" className={buttonClass} disabled={value.length >= max} onClick={() => onChange([...value, { question: '', followUp: '' }])}>
        <Plus className="h-4 w-4" /> Add a question
      </button>
    </div>
  )
}

export function ConversationSection({ value, onChange }: { value: Conversation; onChange: (next: Conversation) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">From easy, personal questions to opinions.</p>
      <QuestionList value={value.questions} onChange={(questions) => onChange({ ...value, questions })} min={CLUB_LIMITS.questionsMin} max={CLUB_LIMITS.questionsMax} />
      <LinesField label="Helpful phrases" value={value.phrases} onChange={(phrases) => onChange({ ...value, phrases })} maxItems={CLUB_LIMITS.phrasesMax} maxChars={CLUB_LIMITS.phrase} />
    </div>
  )
}

export function PanelSection({ value, onChange }: { value: Panel; onChange: (next: Panel) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">A much wider angle on the theme: social impact, the future, a moral dilemma.</p>
      <Field label="Framing statement">
        <TextArea value={value.framing} onChange={(framing) => onChange({ ...value, framing })} max={CLUB_LIMITS.framing} rows={3} />
      </Field>
      <QuestionList value={value.questions} onChange={(questions) => onChange({ ...value, questions })} min={CLUB_LIMITS.panelQuestionsMin} max={CLUB_LIMITS.panelQuestionsMax} />
      <Field label="Moderator notes" hint="3–4 panellists, then audience questions. One note per line.">
        <TextArea value={value.moderatorNotes} onChange={(moderatorNotes) => onChange({ ...value, moderatorNotes })} max={CLUB_LIMITS.moderatorNotes} rows={5} />
      </Field>
      <div className="grid gap-4 md:grid-cols-3">
        <LinesField label="Agreeing" value={value.agree} onChange={(agree) => onChange({ ...value, agree })} maxItems={CLUB_LIMITS.phrasesMax} maxChars={CLUB_LIMITS.phrase} />
        <LinesField label="Disagreeing" value={value.disagree} onChange={(disagree) => onChange({ ...value, disagree })} maxItems={CLUB_LIMITS.phrasesMax} maxChars={CLUB_LIMITS.phrase} />
        <LinesField label="Building on a point" value={value.build} onChange={(build) => onChange({ ...value, build })} maxItems={CLUB_LIMITS.phrasesMax} maxChars={CLUB_LIMITS.phrase} />
      </div>
    </div>
  )
}

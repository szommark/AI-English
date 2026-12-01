import { useMemo, useState } from 'react'
import { Copy, ExternalLink, Lock, Plus } from 'lucide-react'
import { scenarios } from '../../data/scenarios'
import { categories } from '../../data/categories'
import {
  CLUB_LIMITS,
  existingDialogue,
  existingScriptProblem,
  existingRoleGaps,
  existingSituation,
  newConversationId,
  newSituation,
  situationKey,
  situationProblems,
  type DialogueLine,
  type ExistingSituation,
  type NewSituation,
  type RoleSide,
  type Situation,
  type TopicSection as Topic,
} from '../../lib/clubEvents'
import type { VoiceGender } from '../../lib/types'
import ConversationPhoto from './ConversationPhoto'
import { DraftButton, Field, Problems, RowButtons, TextArea, TextInput, buttonClass, inputClass, moveItem } from './fields'

interface ScenarioGroup {
  label: string
  items: { id: string; title: string; problem: string }[]
}

function scenarioGroups(): ScenarioGroup[] {
  const placed = new Set<string>()
  const groups: ScenarioGroup[] = []
  for (const c of categories) {
    for (const sub of c.subcategories) {
      const items = sub.scenarioIds.flatMap((id) => {
        const s = scenarios.find((x) => x.id === id)
        if (!s || placed.has(id)) return []
        placed.add(id)
        return [{ id, title: s.title, problem: existingScriptProblem(id) }]
      })
      if (items.length) groups.push({ label: `${c.title} › ${sub.title}`, items })
    }
  }
  const rest = scenarios.filter((s) => !placed.has(s.id)).map((s) => ({ id: s.id, title: s.title, problem: existingScriptProblem(s.id) }))
  if (rest.length) groups.push({ label: 'Other', items: rest })
  return groups
}

function ScenarioPicker({ taken, onPick }: { taken: Set<string>; onPick: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const all = useMemo(scenarioGroups, [])
  const q = query.trim().toLowerCase()
  const groups = all
    .map((g) => ({ ...g, items: g.items.filter((i) => !taken.has(i.id) && (!q || i.title.toLowerCase().includes(q) || g.label.toLowerCase().includes(q))) }))
    .filter((g) => g.items.length)
  const problem = selected ? existingScriptProblem(selected) : ''
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
      <p className="text-xs font-medium text-slate-600">Pick an existing conversation</p>
      <div className="flex flex-wrap gap-2">
        <input value={query} placeholder="Search…" onChange={(e) => setQuery(e.target.value)} className={`${inputClass} max-w-[12rem]`} />
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className={`${inputClass} max-w-md flex-1`}>
          <option value="">{groups.length ? 'Choose a conversation…' : 'No match'}</option>
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.title}
                  {i.problem ? ' — too long for a card' : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          type="button"
          className={buttonClass}
          disabled={!selected}
          onClick={() => {
            onPick(selected)
            setSelected('')
          }}
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>
      {problem && <p className="text-xs text-amber-800">{problem} You can still add it, but the event can’t be published with it: pick another one or create a new conversation.</p>}
    </div>
  )
}

function NewConversationForm({ onCreate }: { onCreate: (voice: VoiceGender) => void }) {
  const [voice, setVoice] = useState<VoiceGender | ''>('')
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
      <p className="text-xs font-medium text-slate-600">Create a new conversation</p>
      <div className="flex flex-wrap items-center gap-2">
        <select value={voice} onChange={(e) => setVoice(e.target.value as VoiceGender | '')} className={`${inputClass} max-w-[16rem]`}>
          <option value="">Role B’s voice on the platform…</option>
          <option value="female">Female voice</option>
          <option value="male">Male voice</option>
        </select>
        <button
          type="button"
          className={buttonClass}
          disabled={!voice}
          onClick={() => {
            if (voice) onCreate(voice)
            setVoice('')
          }}
        >
          <Plus className="h-4 w-4" /> Create
        </button>
      </div>
      <p className="text-[11px] text-slate-400">On the platform the learner plays Role A and the AI plays Role B with this voice.</p>
    </div>
  )
}

/** One side's card. A Conversational English situation's card has no name and no goal. */
function RoleEditor({ role, value, onChange, disabled, existing = false }: { role: 'A' | 'B'; value: RoleSide; onChange: (v: RoleSide) => void; disabled: boolean; existing?: boolean }) {
  const set = (patch: Partial<RoleSide>) => onChange({ ...value, ...patch })
  const persona = (
    <Field label="Persona">
      <TextInput value={value.persona} onChange={(persona) => set({ persona })} max={CLUB_LIMITS.persona} placeholder={role === 'A' ? 'The hotel guest' : 'The receptionist'} disabled={disabled} />
    </Field>
  )
  return (
    <div className={`space-y-2 rounded-lg border p-3 ${role === 'A' ? 'border-blue-200 bg-blue-50/40' : 'border-rose-200 bg-rose-50/40'}`}>
      <p className={`text-xs font-bold uppercase tracking-wide ${role === 'A' ? 'text-blue-800' : 'text-rose-800'}`}>Role {role}</p>
      {existing ? (
        persona
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Name">
            <TextInput value={value.name} onChange={(name) => set({ name })} max={CLUB_LIMITS.name} disabled={disabled} />
          </Field>
          {persona}
        </div>
      )}
      <Field label="Situation">
        <TextArea value={value.situation} onChange={(situation) => set({ situation })} max={existing ? CLUB_LIMITS.existingSituation : CLUB_LIMITS.situation} rows={existing ? 3 : 2} disabled={disabled} />
      </Field>
      {!existing && (
        <Field label="Goal">
          <TextInput value={value.goal} onChange={(goal) => set({ goal })} max={CLUB_LIMITS.goal} disabled={disabled} />
        </Field>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <Field key={i} label={`Useful phrase ${i + 1}`}>
            <TextInput
              value={value.phrases[i] ?? ''}
              onChange={(p) => set({ phrases: [0, 1].map((j) => (j === i ? p : (value.phrases[j] ?? ''))) })}
              max={CLUB_LIMITS.cardPhrase}
              disabled={disabled}
            />
          </Field>
        ))}
      </div>
    </div>
  )
}

function DialogueView({ lines }: { lines: DialogueLine[] }) {
  return (
    <ol className="space-y-1 text-sm">
      {lines.map((l, i) => (
        <li key={i} className="flex gap-2">
          <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${l.role === 'A' ? 'bg-blue-700' : 'bg-rose-700'}`}>{l.role}</span>
          <span className={l.text.length > CLUB_LIMITS.lineChars ? 'text-red-700' : 'text-slate-700'}>{l.text}</span>
        </li>
      ))}
    </ol>
  )
}

function DialogueEditor({ lines, onChange }: { lines: DialogueLine[]; onChange: (lines: DialogueLine[]) => void }) {
  return (
    <div className="space-y-1.5">
      {lines.map((l, i) => (
        <div key={i} className="flex items-start gap-2">
          <button
            type="button"
            onClick={() => onChange(lines.map((x, j) => (j === i ? { ...x, role: x.role === 'A' ? 'B' : 'A' } : x)))}
            className={`mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${l.role === 'A' ? 'bg-blue-700' : 'bg-rose-700'}`}
            title="Switch between A and B"
          >
            {l.role}
          </button>
          <TextInput value={l.text} onChange={(text) => onChange(lines.map((x, j) => (j === i ? { ...x, text } : x)))} max={CLUB_LIMITS.lineChars} className="flex-1" />
          <RowButtons index={i} count={lines.length} onMove={(f, t) => onChange(moveItem(lines, f, t))} onRemove={() => onChange(lines.filter((_, j) => j !== i))} />
        </div>
      ))}
      <button
        type="button"
        className={buttonClass}
        disabled={lines.length >= CLUB_LIMITS.linesMax}
        onClick={() => onChange([...lines, { role: lines.at(-1)?.role === 'A' ? 'B' : 'A', text: '' }])}
      >
        <Plus className="h-4 w-4" /> Add a line
      </button>
      <p className="text-[11px] text-slate-400">
        {lines.length} of {CLUB_LIMITS.linesMin}–{CLUB_LIMITS.linesMax} lines, at most {CLUB_LIMITS.lineChars} characters each, so the card fits its third of the page.
      </p>
    </div>
  )
}

function SituationEditor({
  index,
  count,
  value,
  onChange,
  onMove,
  onRemove,
  onCopyAsNew,
  onDraft,
  drafting,
  error,
  ensureSaved,
  onPhotoPath,
}: {
  index: number
  count: number
  value: Situation
  onChange: (s: Situation) => void
  onMove: (from: number, to: number) => void
  onRemove: () => void
  onCopyAsNew: () => void
  onDraft: () => void
  drafting: boolean
  error?: string
  ensureSaved: () => Promise<boolean>
  onPhotoPath: (path: string) => void
}) {
  const locked = value.kind === 'new' && value.locked
  const lines = value.kind === 'existing' ? existingDialogue(value.scenarioId) : value.lines
  return (
    <article className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            Situation {index + 1}
            {value.title ? `: ${value.title}` : ''}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {value.kind === 'existing' ? (
              <>
                Existing conversation ·{' '}
                <a href={`/scenario/${value.scenarioId}/rehearsal`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline">
                  open <ExternalLink className="h-3 w-3" />
                </a>
              </>
            ) : (
              <>
                New conversation <code className="rounded bg-slate-100 px-1">{value.conversationId}</code> · {value.voiceGender} voice
                {locked && (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 font-medium text-slate-700">
                      <Lock className="h-3 w-3" /> Published: locked
                    </span>
                    <a href={`/scenario/${value.conversationId}/rehearsal`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline">
                      open <ExternalLink className="h-3 w-3" />
                    </a>
                  </>
                )}
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {locked ? (
            <button type="button" className={buttonClass} onClick={onCopyAsNew}>
              <Copy className="h-4 w-4" /> Copy as new conversation
            </button>
          ) : (
            <DraftButton onClick={onDraft} busy={drafting} label={value.kind === 'existing' ? 'Draft role cards with AI' : 'Draft with AI'} />
          )}
          <RowButtons index={index} count={count} onMove={onMove} onRemove={onRemove} />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Problems items={situationProblems(value)} />

      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Title">
          <TextInput value={value.title} onChange={(title) => onChange({ ...value, title })} max={CLUB_LIMITS.title} disabled={locked} />
        </Field>
        {value.kind === 'new' && !locked && (
          <Field label="Idea for the AI (optional, not printed)">
            <TextInput value={value.brief} onChange={(brief) => onChange({ ...value, brief })} max={CLUB_LIMITS.brief} placeholder="e.g. returning a faulty kettle" />
          </Field>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <RoleEditor role="A" value={value.a} onChange={(a) => onChange({ ...value, a })} disabled={locked} existing={value.kind === 'existing'} />
        <RoleEditor role="B" value={value.b} onChange={(b) => onChange({ ...value, b })} disabled={locked} existing={value.kind === 'existing'} />
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-slate-600">
          Dialogue{value.kind === 'existing' ? ' (from the platform, read-only: “You” is A)' : locked ? ' (published, read-only)' : ''}
        </p>
        {value.kind === 'new' && !locked ? (
          <DialogueEditor lines={value.lines} onChange={(l) => onChange({ ...(value as NewSituation), lines: l })} />
        ) : (
          <DialogueView lines={lines} />
        )}
      </div>

      {value.kind === 'new' && <ConversationPhoto situation={value} ensureSaved={ensureSaved} onPhotoPath={onPhotoPath} />}
    </article>
  )
}

export default function TopicSection({
  value,
  onChange,
  onDraftSituation,
  draftingKey,
  draftErrors,
  onAutofill,
  ensureSaved,
  onPhotoPath,
}: {
  value: Topic
  onChange: (next: Topic) => void
  onDraftSituation: (key: string) => void
  draftingKey: string | null
  draftErrors: Record<string, string>
  onAutofill: (s: ExistingSituation) => void
  ensureSaved: () => Promise<boolean>
  onPhotoPath: (conversationId: string, path: string) => void
}) {
  const taken = new Set(value.situations.map(situationKey))
  const setSituations = (situations: Situation[]) => onChange({ ...value, situations })
  const full = value.situations.length >= CLUB_LIMITS.situationsMax

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-700">Topic work <span className="font-normal text-slate-400">(about 3 minutes)</span></h3>
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-medium text-slate-600">Words and phrases</p>
          <span className={`text-xs ${value.vocab.length < CLUB_LIMITS.vocabMin ? 'text-amber-700' : 'text-slate-400'}`}>
            {value.vocab.length} ({CLUB_LIMITS.vocabMin}–{CLUB_LIMITS.vocabMax} needed)
          </span>
        </div>
        <ul className="space-y-1.5">
          {value.vocab.map((v, i) => (
            <li key={i} className="flex gap-2">
              <input value={v.term} maxLength={CLUB_LIMITS.term} placeholder="Word or phrase" onChange={(e) => onChange({ ...value, vocab: value.vocab.map((x, j) => (j === i ? { ...x, term: e.target.value } : x)) })} className={`${inputClass} max-w-[14rem]`} />
              <input value={v.meaning} maxLength={CLUB_LIMITS.meaning} placeholder="Short meaning or example" onChange={(e) => onChange({ ...value, vocab: value.vocab.map((x, j) => (j === i ? { ...x, meaning: e.target.value } : x)) })} className={inputClass} />
              <RowButtons index={i} count={value.vocab.length} onMove={(f, t) => onChange({ ...value, vocab: moveItem(value.vocab, f, t) })} onRemove={() => onChange({ ...value, vocab: value.vocab.filter((_, j) => j !== i) })} />
            </li>
          ))}
        </ul>
        <button type="button" className={buttonClass} disabled={value.vocab.length >= CLUB_LIMITS.vocabMax} onClick={() => onChange({ ...value, vocab: [...value.vocab, { term: '', meaning: '' }] })}>
          <Plus className="h-4 w-4" /> Add a word or phrase
        </button>
        <Field label="Pair or small-group task" hint="Leads into the situations.">
          <TextArea value={value.task} onChange={(task) => onChange({ ...value, task })} max={CLUB_LIMITS.task} rows={3} />
        </Field>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-700">
          Situational English <span className="font-normal text-slate-400">(about 9 minutes · at least {CLUB_LIMITS.situationsMin} situations, printed three per sheet)</span>
        </h3>
        {value.situations.map((s, i) => {
          const key = situationKey(s)
          return (
            <SituationEditor
              key={key}
              index={i}
              count={value.situations.length}
              value={s}
              onChange={(next) => setSituations(value.situations.map((x, j) => (j === i ? next : x)))}
              onMove={(f, t) => setSituations(moveItem(value.situations, f, t))}
              onRemove={() => {
                if (window.confirm(`Remove situation ${i + 1}${s.title ? ` (“${s.title}”)` : ''} from this event?`)) {
                  setSituations(value.situations.filter((_, j) => j !== i))
                }
              }}
              onCopyAsNew={() => {
                if (s.kind !== 'new' || full) return
                const copy: NewSituation = { ...s, conversationId: newConversationId(), locked: false, photoPath: '' }
                setSituations([...value.situations.slice(0, i + 1), copy, ...value.situations.slice(i + 1)])
              }}
              onDraft={() => onDraftSituation(key)}
              drafting={draftingKey === `situation:${key}`}
              error={draftErrors[`situation:${key}`]}
              ensureSaved={ensureSaved}
              onPhotoPath={(path) => onPhotoPath(key, path)}
            />
          )
        })}
        {full ? (
          <p className="text-xs text-slate-500">That’s the maximum of {CLUB_LIMITS.situationsMax} situations.</p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <ScenarioPicker
              taken={taken}
              onPick={(id) => {
                const s = existingSituation(id)
                // Filled from the conversation; the AI drafts only what it doesn't have.
                if (s && existingRoleGaps(s).length) onAutofill(s)
                if (s) setSituations([...value.situations, s])
              }}
            />
            <NewConversationForm onCreate={(voice) => setSituations([...value.situations, newSituation(voice)])} />
          </div>
        )}
      </div>
    </div>
  )
}

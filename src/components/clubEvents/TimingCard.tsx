import {
  PROGRAMME_MINUTES,
  TOPIC_MAX_MINUTES,
  defaultConversationMinutes,
  programmeMinutes,
  suggestedOpeningMinutes,
  timeline,
  type ClubEventContent,
  type TimedId,
} from '../../lib/clubEvents'
import { inputClass } from './fields'

/** Minutes per part with running start times; parts 1–6 must total exactly 60, networking is separate. */
export default function TimingCard({
  content,
  participants,
  onChange,
}: {
  content: ClubEventContent
  participants: number
  onChange: (next: ClubEventContent) => void
}) {
  const rows = timeline(content)
  const total = programmeMinutes(content.minutes)
  const suggestedOpening = suggestedOpeningMinutes(participants)
  const autoConversation = defaultConversationMinutes(content.minutes.opening)

  function setMinutes(id: TimedId, raw: string) {
    const n = Math.max(0, Math.min(120, Math.round(Number(raw) || 0)))
    const minutes = { ...content.minutes, [id]: n }
    let { openingEdited, conversationEdited } = content
    if (id === 'opening') {
      openingEdited = n !== suggestedOpening
      if (!conversationEdited) minutes.conversation = defaultConversationMinutes(n)
    }
    if (id === 'conversation') conversationEdited = n !== defaultConversationMinutes(minutes.opening)
    onChange({ ...content, minutes, openingEdited, conversationEdited })
  }

  function note(id: TimedId) {
    if (id === 'opening') {
      return content.minutes.opening === suggestedOpening ? (
        <span>Suggested for {participants} people</span>
      ) : (
        <span>
          Suggested for {participants} people: {suggestedOpening} min{suggestedOpening === 6 ? ' (7 also works)' : ''} ·{' '}
          <button type="button" className="text-indigo-600 hover:underline" onClick={() => setMinutes('opening', String(suggestedOpening))}>
            use it
          </button>
        </span>
      )
    }
    if (id === 'conversation') {
      return content.conversationEdited ? (
        <span>
          Set by hand ·{' '}
          <button
            type="button"
            className="text-indigo-600 hover:underline"
            onClick={() => onChange({ ...content, conversationEdited: false, minutes: { ...content.minutes, conversation: autoConversation } })}
          >
            back to 16 − part 2 ({autoConversation} min)
          </button>
        </span>
      ) : (
        <span>Automatic: 16 − part 2</span>
      )
    }
    if (id === 'topic') return <span className={content.minutes.topic > TOPIC_MAX_MINUTES ? 'font-semibold text-red-600' : ''}>At most {TOPIC_MAX_MINUTES} (about 3 topic work + 9 situations)</span>
    if (id === 'networking') return <span>Not part of the 60 minutes</span>
    return null
  }

  return (
    <section id="timing" className="scroll-mt-44 space-y-3 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-800">Timing</h2>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Starts at
          <input
            type="time"
            value={content.startTime}
            onChange={(e) => onChange({ ...content, startTime: e.target.value || '08:30' })}
            className={`${inputClass} w-28`}
          />
        </label>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-500">
            <th className="py-1 pr-2 font-medium">Part</th>
            <th className="w-20 py-1 pr-2 font-medium">Minutes</th>
            <th className="w-28 py-1 pr-2 font-medium">Time</th>
            <th className="hidden py-1 font-medium md:table-cell" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.id === 'networking' ? 'border-t-2 border-dashed border-slate-300' : 'border-t border-slate-100'}>
              <td className="py-1.5 pr-2 text-slate-700">
                {r.number !== null ? `${r.number}. ` : ''}
                {r.title}
                <span className="block text-[11px] text-slate-400 md:hidden">{note(r.id)}</span>
              </td>
              <td className="py-1.5 pr-2">
                <input
                  type="number"
                  min={1}
                  max={r.id === 'topic' ? TOPIC_MAX_MINUTES : 120}
                  value={r.minutes}
                  onChange={(e) => setMinutes(r.id, e.target.value)}
                  className={`${inputClass} w-16 ${r.id === 'topic' && r.minutes > TOPIC_MAX_MINUTES ? 'border-red-400' : ''}`}
                />
              </td>
              <td className="py-1.5 pr-2 tabular-nums text-slate-500">
                {r.start}–{r.end}
              </td>
              <td className="hidden py-1.5 text-xs text-slate-400 md:table-cell">{note(r.id)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`text-sm font-medium ${total === PROGRAMME_MINUTES ? 'text-emerald-700' : 'text-red-600'}`}>
        Parts 1–6: {total} of {PROGRAMME_MINUTES} minutes
        {total !== PROGRAMME_MINUTES && ` (${total > PROGRAMME_MINUTES ? `${total - PROGRAMME_MINUTES} over` : `${PROGRAMME_MINUTES - total} short`}). A draft can be saved like this, but not published.`}
      </p>
    </section>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FileText, Loader2 } from 'lucide-react'
import {
  CEFR_LEVELS,
  CLUB_LIMITS,
  MAX_PARTICIPANTS,
  PART_TITLES,
  applyAutoMinutes,
  clubPracticePath,
  problemLabel,
  publishProblems,
  sanitizeContent,
  situationKey,
  type ClubEvent,
  type ClubEventContent,
  type ConversationSection as ConversationContent,
  type OpeningSection as OpeningContent,
  type PanelSection as PanelContent,
  type PublishProblem,
  type ShadowingSection as ShadowingContent,
  type Situation,
  type SongProblem,
  type SongSection as SongContent,
  type TopicSection as TopicContent,
} from '../lib/clubEvents'
import {
  ClubEventsError,
  clubErrorMessage,
  draftClubSection,
  fetchClubEvent,
  restoreClubEvent,
  saveClubEvent,
  setClubEventPublished,
  type DraftSection,
  type LoadedEvent,
} from '../lib/clubEventsApi'
import { practiceItems, practiceSeconds } from '../lib/clubPractice'
import { DraftButton, Field, SectionCard, buttonClass, confirmRedraft, inputClass, primaryButtonClass } from '../components/clubEvents/fields'
import ShadowingSection from '../components/clubEvents/ShadowingSection'
import TopicSection from '../components/clubEvents/TopicSection'
import SongSection from '../components/clubEvents/SongSection'
import TimingCard from '../components/clubEvents/TimingCard'
import PrintPreviewDialog from '../components/clubEvents/PrintPreviewDialog'
import { CARDS_PRINT_NOTE, DOCUMENT_TITLES, cardPageCount, type ClubDocument } from '../lib/clubEventPrint'
import { ConversationSection, OpeningSection, PanelSection } from '../components/clubEvents/TextSections'

/** Which section a problem jumps to. */
function anchorFor(where: string): string {
  if (where.startsWith('situation:')) return 'topic'
  return where === 'event' ? 'details' : where
}

function practiceMinutesLabel(sh: ShadowingContent): string {
  const n = Math.max(1, Math.round(practiceSeconds(practiceItems(sh)) / 60))
  return `${n} minute${n === 1 ? '' : 's'}`
}

const roleFilled = (s: Situation) => [s.a, s.b].some((r) => r.name || r.persona || r.situation || r.goal || r.phrases.some(Boolean))

/** Admin: one club event, section by section, with AI drafts, timing and publishing. */
export default function AdminClubEventEditorPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState<ClubEvent | null>(null)
  const [loadError, setLoadError] = useState('')
  const [songCheck, setSongCheck] = useState<{ activityId: string | null; problem: SongProblem }>({ activityId: null, problem: null })
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState<'save' | 'publish' | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [serverProblems, setServerProblems] = useState<PublishProblem[]>([])
  const [drafting, setDrafting] = useState<string | null>(null)
  const [draftErrors, setDraftErrors] = useState<Record<string, string>>({})
  const [preview, setPreview] = useState<ClubDocument | null>(null)
  /** Bumped on every edit, so a save that returns after further edits doesn't overwrite them. */
  const editVersion = useRef(0)

  const accept = useCallback((loaded: LoadedEvent) => {
    setEvent({ ...loaded.event, content: sanitizeContent(loaded.event.content, loaded.event.expectedParticipants) })
    setSongCheck({ activityId: loaded.event.content.song.activityId, problem: loaded.songProblem })
  }, [])

  useEffect(() => {
    if (!eventId) return
    fetchClubEvent(eventId)
      .then(accept)
      .catch((err) => setLoadError(err instanceof ClubEventsError && err.status === 404 ? 'This event doesn’t exist.' : clubErrorMessage(err)))
  }, [eventId, accept])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const update = useCallback((fn: (e: ClubEvent) => ClubEvent) => {
    editVersion.current++
    setEvent((e) => (e ? fn(e) : e))
    setDirty(true)
    setMessage(null)
  }, [])

  const setContent = useCallback((fn: (c: ClubEventContent) => ClubEventContent) => update((e) => ({ ...e, content: fn(e.content) })), [update])

  if (loadError) {
    return (
      <div className="max-w-5xl space-y-4">
        <Link to="/admin/club-events" className="text-sm text-indigo-600 hover:underline">
          ← Club events
        </Link>
        <p className="text-sm text-red-600">{loadError}</p>
      </div>
    )
  }
  if (!event) return <div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>

  const c = event.content
  const songProblem = songCheck.activityId === c.song.activityId ? songCheck.problem : null
  const problems = publishProblems(event, songProblem)
  const byWhere = (where: string) => problems.filter((p) => p.where === where).map((p) => p.message)
  const archived = Boolean(event.archivedAt)

  async function save(): Promise<ClubEvent | null> {
    if (!event) return null
    const version = editVersion.current
    setBusy('save')
    setMessage(null)
    try {
      const loaded = await saveClubEvent(event)
      if (editVersion.current === version) {
        accept(loaded)
        setDirty(false)
      } else {
        // Edited while saving: keep the newer text, take the new version stamp.
        setEvent((e) => (e ? { ...e, updatedAt: loaded.event.updatedAt, status: loaded.event.status } : e))
      }
      setServerProblems([])
      setMessage({ kind: 'ok', text: 'Saved.' })
      return loaded.event
    } catch (err) {
      setMessage({ kind: 'error', text: clubErrorMessage(err) })
      setServerProblems(err instanceof ClubEventsError ? err.problems : [])
      return null
    } finally {
      setBusy(null)
    }
  }

  async function publish(on: boolean) {
    if (!event) return
    if (!on && !window.confirm('Unpublish this event?\n\nIts conversations and its practice page stay reachable, because printed QR codes link to them.')) return
    if (dirty && !(await save())) return
    setBusy('publish')
    setMessage(null)
    try {
      accept(await setClubEventPublished(event.id, on))
      setDirty(false)
      setServerProblems([])
      setMessage({ kind: 'ok', text: on ? 'Published. Its new conversations are now playable and locked.' : 'Unpublished: back to draft.' })
    } catch (err) {
      setMessage({ kind: 'error', text: clubErrorMessage(err) })
      setServerProblems(err instanceof ClubEventsError ? err.problems : [])
    } finally {
      setBusy(null)
    }
  }

  async function restore() {
    if (!event) return
    if (dirty && !(await save())) return
    try {
      accept(await restoreClubEvent(event.id))
      setMessage({ kind: 'ok', text: 'Restored from the archive.' })
    } catch (err) {
      setMessage({ kind: 'error', text: clubErrorMessage(err) })
    }
  }

  /** Drafts one section; on success only that section of the latest state changes. */
  async function runDraft<T>(opts: {
    key: string
    section: DraftSection
    current: unknown
    hasContent: boolean
    what: string
    apply: (content: ClubEventContent, draft: T) => ClubEventContent
    others?: string[]
    /** Automatic fill of a Conversational English card's empty fields: no question, no theme needed. */
    fillGaps?: boolean
    themeFallback?: string
  }) {
    if (!event) return
    const theme = event.theme.trim() || opts.themeFallback || ''
    if (!theme) {
      setDraftErrors((d) => ({ ...d, [opts.key]: 'Set the theme first: the AI drafts from the theme, level and group size.' }))
      return
    }
    if (!opts.fillGaps && opts.hasContent && !confirmRedraft(opts.what)) return
    setDrafting(opts.key)
    setDraftErrors((d) => ({ ...d, [opts.key]: '' }))
    try {
      const draft = await draftClubSection<T>({
        section: opts.section,
        theme,
        level: event.level,
        participants: event.expectedParticipants,
        current: opts.current,
        others: opts.others,
        fillGaps: opts.fillGaps,
      })
      setContent((content) => opts.apply(content, draft))
    } catch (err) {
      setDraftErrors((d) => ({ ...d, [opts.key]: clubErrorMessage(err) }))
    } finally {
      setDrafting(null)
    }
  }

  /** fill: the picked conversation itself (not in state yet), drafting only its empty fields. */
  function draftSituation(key: string, fill?: Situation) {
    const s = fill ?? c.topic.situations.find((x) => situationKey(x) === key)
    if (!s) return
    runDraft<Situation | null>({
      fillGaps: Boolean(fill),
      themeFallback: s.title,
      key: `situation:${key}`,
      section: 'situation',
      current: s,
      hasContent: s.kind === 'existing' ? roleFilled(s) : roleFilled(s) || s.lines.length > 0,
      what: s.kind === 'existing' ? 'role cards of this situation' : 'content of this situation',
      others: c.topic.situations.filter((x) => situationKey(x) !== key).map((x) => x.title),
      apply: (content, draft) =>
        draft
          ? {
              ...content,
              topic: {
                ...content.topic,
                situations: content.topic.situations.map((x) => (situationKey(x) === key ? draft : x)),
              },
            }
          : content,
    })
  }

  const draftButton = (key: string, onClick: () => void) => <DraftButton onClick={onClick} busy={drafting === key} disabled={drafting !== null && drafting !== key} />

  const statusBadge = archived ? (
    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">Archived</span>
  ) : event.status === 'published' ? (
    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">Published</span>
  ) : (
    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">Draft</span>
  )

  const shownProblems = serverProblems.length ? serverProblems : problems
  // QR codes on paper must lead somewhere: only a saved, published event prints.
  const printBlocker = archived
    ? 'Restore the event from the archive and publish it to print.'
    : event.status !== 'published'
      ? 'Printing needs a published event, so every QR code works.'
      : dirty
        ? 'Save your changes first.'
        : ''

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <Link
          to="/admin/club-events"
          onClick={(e) => {
            if (dirty && !window.confirm('Leave without saving your changes?')) e.preventDefault()
          }}
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Club events
        </Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-xl font-semibold text-slate-800">
          {event.theme || 'Untitled event'} {statusBadge}
        </h1>
      </div>

      <div className="z-30 space-y-2 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur md:sticky md:top-20">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={save} disabled={!dirty || busy !== null} className={primaryButtonClass}>
            {busy === 'save' && <Loader2 className="h-4 w-4 animate-spin" />}
            {dirty ? (event.status === 'published' ? 'Save' : 'Save draft') : 'Saved'}
          </button>
          {event.status === 'published' && !archived ? (
            <button type="button" onClick={() => publish(false)} disabled={busy !== null} className={buttonClass}>
              Unpublish
            </button>
          ) : (
            <button
              type="button"
              onClick={() => publish(true)}
              disabled={busy !== null || problems.length > 0}
              title={problems.length ? 'Fix the items listed below first' : undefined}
              className={buttonClass}
            >
              {busy === 'publish' && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish
            </button>
          )}
          {archived && (
            <button type="button" onClick={restore} disabled={busy !== null} className={buttonClass}>
              Restore from archive
            </button>
          )}
          {message && <span className={`text-sm ${message.kind === 'ok' ? 'text-emerald-700' : 'text-red-600'}`}>{message.text}</span>}
        </div>
        {shownProblems.length > 0 && (
          <details className="text-sm" open={serverProblems.length > 0}>
            <summary className="cursor-pointer text-amber-800">
              {event.status === 'published' ? 'Must be fixed before saving' : 'Missing for publishing'}: {shownProblems.length}
            </summary>
            <ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto text-xs">
              {shownProblems.map((p, i) => (
                <li key={i}>
                  <a href={`#${anchorFor(p.where)}`} className="font-medium text-slate-700 hover:underline">
                    {problemLabel(p.where)}
                  </a>
                  : <span className="text-slate-600">{p.message}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {archived && (
        <p className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          This event is archived. Its practice page and its conversations still work, because printed QR codes link to them.
        </p>
      )}

      <section id="details" className="scroll-mt-44 grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Date">
          <input type="date" value={event.eventDate} onChange={(e) => update((ev) => ({ ...ev, eventDate: e.target.value }))} className={inputClass} />
        </Field>
        <Field label="Theme" className="sm:col-span-2 lg:col-span-1">
          <input value={event.theme} maxLength={CLUB_LIMITS.theme} onChange={(e) => update((ev) => ({ ...ev, theme: e.target.value }))} className={inputClass} />
        </Field>
        <Field label="Level (CEFR)">
          <select value={event.level} onChange={(e) => update((ev) => ({ ...ev, level: e.target.value as ClubEvent['level'] }))} className={inputClass}>
            {CEFR_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Field>
        <Field label="Expected participants" hint={`1–${MAX_PARTICIPANTS} (sets the suggested times)`}>
          <input
            type="number"
            min={1}
            max={MAX_PARTICIPANTS}
            value={event.expectedParticipants}
            onChange={(e) => {
              const n = Math.max(1, Math.min(MAX_PARTICIPANTS, Math.round(Number(e.target.value) || 1)))
              update((ev) => ({ ...ev, expectedParticipants: n, content: applyAutoMinutes(ev.content, n) }))
            }}
            className={inputClass}
          />
        </Field>
      </section>

      <TimingCard content={c} participants={event.expectedParticipants} onChange={(next) => setContent(() => next)} />

      <SectionCard
        id="shadowing"
        number={1}
        title={PART_TITLES.shadowing}
        minutes={c.minutes.shadowing}
        error={draftErrors.shadowing}
        problems={byWhere('shadowing')}
        actions={draftButton('shadowing', () =>
          runDraft<ShadowingContent>({
            key: 'shadowing',
            section: 'shadowing',
            current: c.shadowing,
            hasContent: c.shadowing.words.some((w) => w.source === 'ai') || c.shadowing.pairs.some((p) => p.source === 'ai') || Boolean(c.shadowing.twister),
            what: 'AI words, AI pairs and tongue twister (your own and Sound Bank items stay)',
            apply: (content, draft) => ({ ...content, shadowing: { ...draft, tips: content.shadowing.tips } }),
          }),
        )}
      >
        <ShadowingSection value={c.shadowing} onChange={(shadowing) => setContent((x) => ({ ...x, shadowing }))} />
        <p className="text-xs text-slate-500">
          Participants’ practice page: about {practiceMinutesLabel(c.shadowing)} (words, pairs, the tongue twister built up, then a second round).{' '}
          {event.firstPublishedAt ? (
            <a href={clubPracticePath(event.id)} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
              Open the practice page
            </a>
          ) : (
            'Its link works once the event is published.'
          )}
        </p>
      </SectionCard>

      <SectionCard
        id="opening"
        number={2}
        title={PART_TITLES.opening}
        minutes={c.minutes.opening}
        error={draftErrors.opening}
        problems={byWhere('opening')}
        actions={draftButton('opening', () =>
          runDraft<OpeningContent>({
            key: 'opening',
            section: 'opening',
            current: c.opening,
            hasContent: [c.opening.newcomers, c.opening.regulars].some((v) => v.openers.some(Boolean) || v.followUps.some(Boolean)),
            what: 'opening and follow-up phrases of the shown version(s) (tips stay)',
            // Only the version(s) shown were drafted; the other keeps its text.
            apply: (content, draft) => ({
              ...content,
              opening: {
                ...content.opening,
                newcomers: content.opening.groupType !== 'long' ? { ...content.opening.newcomers, openers: draft.newcomers.openers, followUps: draft.newcomers.followUps } : content.opening.newcomers,
                regulars: content.opening.groupType !== 'new' ? { ...content.opening.regulars, openers: draft.regulars.openers, followUps: draft.regulars.followUps } : content.opening.regulars,
              },
            }),
          }),
        )}
      >
        <OpeningSection value={c.opening} onChange={(opening) => setContent((x) => ({ ...x, opening }))} />
      </SectionCard>

      <SectionCard
        id="topic"
        number={3}
        title={PART_TITLES.topic}
        minutes={c.minutes.topic}
        error={draftErrors.topicWork}
        problems={byWhere('topic')}
        actions={draftButton('topicWork', () =>
          runDraft<TopicContent>({
            key: 'topicWork',
            section: 'topicWork',
            current: c.topic,
            hasContent: c.topic.vocab.length > 0 || Boolean(c.topic.task.trim()),
            what: 'topic words and task (the situations stay)',
            apply: (content, draft) => ({ ...content, topic: { ...content.topic, vocab: draft.vocab, task: draft.task } }),
          }),
        )}
      >
        <TopicSection
          value={c.topic}
          onChange={(topic) => setContent((x) => ({ ...x, topic }))}
          onDraftSituation={draftSituation}
          draftingKey={drafting}
          draftErrors={draftErrors}
          onAutofill={(s) => draftSituation(situationKey(s), s)}
          ensureSaved={async () => !dirty || Boolean(await save())}
          onPhotoPath={(conversationId, photoPath) =>
            // Stored on the conversation, not in the event's text: no unsaved change.
            setEvent((e) =>
              e
                ? {
                    ...e,
                    content: {
                      ...e.content,
                      topic: {
                        ...e.content.topic,
                        situations: e.content.topic.situations.map((s) => (s.kind === 'new' && s.conversationId === conversationId ? { ...s, photoPath } : s)),
                      },
                    },
                  }
                : e,
            )
          }
        />
      </SectionCard>

      <SectionCard
        id="conversation"
        number={4}
        title={PART_TITLES.conversation}
        minutes={c.minutes.conversation}
        error={draftErrors.conversation}
        problems={byWhere('conversation')}
        actions={draftButton('conversation', () =>
          runDraft<ConversationContent>({
            key: 'conversation',
            section: 'conversation',
            current: c.conversation,
            hasContent: c.conversation.questions.length > 0 || c.conversation.phrases.some(Boolean),
            what: 'questions and phrases',
            apply: (content, draft) => ({ ...content, conversation: draft }),
          }),
        )}
      >
        <ConversationSection value={c.conversation} onChange={(conversation) => setContent((x) => ({ ...x, conversation }))} />
      </SectionCard>

      <SectionCard
        id="panel"
        number={5}
        title={PART_TITLES.panel}
        minutes={c.minutes.panel}
        error={draftErrors.panel}
        problems={byWhere('panel')}
        actions={draftButton('panel', () =>
          runDraft<PanelContent>({
            key: 'panel',
            section: 'panel',
            current: c.panel,
            hasContent: Boolean(c.panel.framing.trim()) || c.panel.questions.length > 0 || Boolean(c.panel.moderatorNotes.trim()),
            what: 'panel discussion',
            apply: (content, draft) => ({ ...content, panel: draft }),
          }),
        )}
      >
        <PanelSection value={c.panel} onChange={(panel) => setContent((x) => ({ ...x, panel }))} />
      </SectionCard>

      <SectionCard
        id="song"
        number={6}
        title={PART_TITLES.song}
        minutes={c.minutes.song}
        error={draftErrors.song}
        problems={byWhere('song')}
        actions={draftButton('song', () => {
          if (!c.song.activityId) {
            setDraftErrors((d) => ({ ...d, song: 'Pick a song first.' }))
            return
          }
          runDraft<SongContent>({
            key: 'song',
            section: 'song',
            current: c.song,
            hasContent: Boolean(c.song.why.trim()) || c.song.questions.some(Boolean),
            what: 'note and questions about the song',
            apply: (content, draft) => ({ ...content, song: { ...content.song, why: draft.why, questions: draft.questions } }),
          })
        })}
      >
        <SongSection value={c.song} onChange={(song) => setContent((x) => ({ ...x, song }))} problem={songProblem} />
      </SectionCard>

      <section className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">
          {PART_TITLES.networking} <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{c.minutes.networking} min</span>
        </h2>
        <p className="mt-1 text-sm text-slate-500">After part 6, not numbered and not part of the 60 minutes. Set its length in the timing table.</p>
      </section>

      <section id="documents" className="scroll-mt-44 space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">Printable documents</h2>
        <p className="text-sm text-slate-500">Each opens a preview with a check that nothing is cut off. {printBlocker || 'Ready to print.'}</p>
        <div className="flex flex-wrap gap-2">
          {(['host', 'programme', 'cards'] as ClubDocument[]).map((kind) => (
            <button key={kind} type="button" className={buttonClass} onClick={() => setPreview(kind)}>
              <FileText className="h-4 w-4" />
              {DOCUMENT_TITLES[kind]}
              <span className="text-xs text-slate-400">
                {kind === 'host' ? 'several pages' : kind === 'programme' ? (c.song.activityId ? '1 page, with the song' : '1 page') : `${cardPageCount(c.topic.situations.length)} ${cardPageCount(c.topic.situations.length) === 1 ? 'page' : 'pages'}`}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">Situation cards: {CARDS_PRINT_NOTE} The programme’s second page is the song’s gap-fill, as set in its lyrics activity.</p>
      </section>

      {preview && <PrintPreviewDialog event={event} kind={preview} printBlocker={printBlocker} onClose={() => setPreview(null)} />}


      <div className="flex justify-end">
        <button type="button" className={buttonClass} onClick={() => (dirty && !window.confirm('Leave without saving your changes?') ? undefined : navigate('/admin/club-events'))}>
          Back to the list
        </button>
      </div>
    </div>
  )
}

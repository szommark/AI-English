import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, Printer, X } from 'lucide-react'
import type { ClubEvent } from '../../lib/clubEvents'
import {
  CARDS_PRINT_NOTE,
  DOCUMENT_TITLES,
  PROGRAMME_FIT_STEPS,
  PROGRAMME_PAGE1_FITS,
  buildPrintContext,
  cardPageCount,
  documentHtml,
  programmePageCount,
  type ClubDocument,
  type LyricsLoader,
  type PrintContext,
} from '../../lib/clubEventPrint'
import { fetchLyricsLibraryActivity } from '../../lib/teacherToolsApi'
import { findOverflow, frameReady, printFrame } from '../../lib/printFrame'
import { buttonClass, primaryButtonClass } from './fields'

/**
 * Preview of one club document in an iframe (A4 sheets on grey), with the overflow check, then
 * printing from that same iframe. Printing needs a published, saved event, so every QR code on
 * paper leads somewhere; drafts preview with placeholder QR codes.
 */
export default function PrintPreviewDialog({
  event,
  kind,
  printBlocker,
  onClose,
}: {
  event: ClubEvent
  kind: ClubDocument
  /** Why printing is off ('' = can print). */
  printBlocker: string
  onClose: () => void
}) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [html, setHtml] = useState('')
  const [checking, setChecking] = useState(true)
  const [overflow, setOverflow] = useState<string[]>([])
  const [pages, setPages] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [ctx, setCtx] = useState<PrintContext | null>(null)
  /** Programme only: which PROGRAMME_FIT_STEPS size page 1's columns use (raised until the page fits). */
  const [fitStep, setFitStep] = useState(0)

  useEffect(() => {
    let alive = true
    // The programme prints the song's gap-fill; the host script its answer key.
    const loadLyrics: LyricsLoader | undefined =
      kind === 'programme' || kind === 'host'
        ? async (id) => {
            const { activity } = await fetchLyricsLibraryActivity(id)
            // The whole task: its gaps and worksheet settings decide how the lyrics print.
            return { title: activity.title, artist: activity.artist, lyrics: activity.content.lyrics, content: activity.content }
          }
        : undefined
    setFitStep(0)
    buildPrintContext(event, !printBlocker, loadLyrics)
      .then((built) => {
        if (!alive) return
        setCtx(built)
      })
      .catch(() => alive && setError('The document couldn’t be built.'))
    return () => {
      alive = false
    }
  }, [event, kind, printBlocker])

  useEffect(() => {
    if (ctx) setHtml(documentHtml(kind, event, ctx, { programmeFlowPt: PROGRAMME_FIT_STEPS[fitStep] }))
  }, [ctx, fitStep, kind, event])

  async function onLoad() {
    const frame = frameRef.current
    if (!frame || !html) return
    setChecking(true)
    let retrying = false
    try {
      const doc = await frameReady(frame)
      const found = findOverflow(doc)
      // Page 1 too full: try the next smaller column text before reporting anything.
      if (kind === 'programme' && fitStep < PROGRAMME_FIT_STEPS.length - 1 && found.some((f) => PROGRAMME_PAGE1_FITS.includes(f))) {
        retrying = true
        setFitStep((n) => n + 1)
        return
      }
      setOverflow(found)
      setPages(kind === 'host' ? null : doc.querySelectorAll('.sheet, .page').length)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.')
    } finally {
      if (!retrying) setChecking(false)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function print() {
    const frame = frameRef.current
    if (!frame) return
    if (overflow.length && !window.confirm(`Some text doesn’t fit and would be cut off:\n\n• ${overflow.join('\n• ')}\n\nPrint anyway?`)) return
    printFrame(frame)
  }

  const expectedPages = kind === 'cards' ? cardPageCount(event.content.topic.situations.length) : kind === 'programme' ? programmePageCount({ song: ctx?.song ?? null }) : null
  const lyricsMissing = kind === 'programme' && ctx !== null && Boolean(event.content.song.activityId) && !ctx.song

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`${DOCUMENT_TITLES[kind]} preview`}>
      <div className="flex max-h-full w-full max-w-[900px] flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <h2 className="text-base font-semibold text-slate-800">{DOCUMENT_TITLES[kind]}</h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={print} disabled={Boolean(printBlocker) || checking || !html} title={printBlocker || undefined} className={primaryButtonClass}>
              <Printer className="h-4 w-4" /> Print or save as PDF
            </button>
            <button type="button" onClick={onClose} className={buttonClass} aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="space-y-1.5 border-b border-slate-200 px-4 py-2 text-sm">
          {printBlocker && <p className="text-amber-800">{printBlocker} The preview shows placeholder QR codes.</p>}
          {kind === 'cards' && <p className="font-medium text-slate-700">{CARDS_PRINT_NOTE}</p>}
          {kind === 'programme' && !event.content.song.activityId && <p className="text-slate-600">No song chosen in Part 6, so the programme has no lyrics.</p>}
          {lyricsMissing && <p className="text-amber-800">The song’s lyrics couldn’t be loaded, so they’re left out.</p>}
          {error && <p className="text-red-600">{error}</p>}
          {checking ? (
            <p className="flex items-center gap-1.5 text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking that everything fits…
            </p>
          ) : overflow.length ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
              <p className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="h-4 w-4" /> Some text doesn’t fit and would be cut off:
              </p>
              <ul className="ml-6 list-disc">
                {overflow.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <p className="mt-1 text-xs">Shorten it in the editor, then open the preview again.</p>
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Everything fits
              {pages !== null && expectedPages !== null && ` · ${pages} ${pages === 1 ? 'page' : 'pages'}${pages !== expectedPages ? ` (expected ${expectedPages})` : ''}`}.
            </p>
          )}
          {kind === 'programme' && fitStep > 0 && !checking && (
            <p className="text-slate-600">The page is full, so its text is set at {PROGRAMME_FIT_STEPS[fitStep]} pt instead of {PROGRAMME_FIT_STEPS[0]} pt.</p>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-hidden bg-slate-200">
          {html ? (
            // No scripts in the document (its text is escaped anyway); allow-modals lets it print.
            <iframe
              ref={frameRef}
              title={`${DOCUMENT_TITLES[kind]} preview`}
              srcDoc={html}
              sandbox="allow-same-origin allow-modals"
              onLoad={onLoad}
              className="h-[70vh] w-full border-0"
            />
          ) : (
            <div className="flex h-[70vh] items-center justify-center text-slate-500">Building…</div>
          )}
        </div>
      </div>
    </div>
  )
}

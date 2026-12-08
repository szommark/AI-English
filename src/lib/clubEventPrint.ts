import QRCode from 'qrcode'
import { getPhoneme } from '../data/phonemes'
import { QR_SITE_URL } from './qrTracking'
import { scenarioConversationLink } from './roleCardPrint'
import { PRINT_FONTS, escHtml as esc } from './printFrame'
import {
  buildGapGroups,
  buildWordBank,
  choiceOptions,
  defaultInstructions,
  gapHint,
  groupsByWord,
  lineSegments,
  tokenizeLyrics,
  type GapGroup,
  type LyricsActivityContent,
} from './lyricsGapFill'
import {
  PART_TITLES,
  clubPracticePath,
  programmeMinutes,
  situationKey,
  timeline,
  type CardRole,
  type ClubEvent,
  type OpeningVersion,
  type QuestionItem,
  type RoleSide,
  type Situation,
} from './clubEvents'

/**
 * The club event's three printable documents (A4, browser print): the host script (several
 * pages, activities only), the participant programme (one Art Deco page, with the song's
 * gap-fill on it when a song is chosen; type shrinks to fit) and the situation cards (one-sided, three
 * situations per A4 page, each a row of two small cards: Role A beside Role B, with useful
 * phrases and no dialogue, cut apart along dashed lines). Every text is escaped. Fixed boxes carry data-fit for the overflow
 * check (src/lib/printFrame.ts). QR codes need a published event (the editor enforces it); a
 * preview of a draft shows a placeholder instead.
 */

export type ClubDocument = 'host' | 'programme' | 'cards'

export const DOCUMENT_TITLES: Record<ClubDocument, string> = {
  host: 'Host script',
  programme: 'Participant programme',
  cards: 'Situation cards',
}

export const CARDS_PRINT_NOTE = 'Print one-sided. Cut along the dashed lines: each partner gets one card.'

export interface PrintContext {
  /** False: QR codes are placeholders (preview of an unpublished or unsaved event). */
  live: boolean
  practiceQr: string
  /** By situation key (scenario id or conversation id). */
  conversationQr: Record<string, string>
  /** The chosen song's lyrics for the programme's second page; null = no song chosen or it couldn't be loaded. */
  song: PrintSong | null
}

export interface PrintSong {
  title: string
  artist: string
  lyrics: string
  /** The lyrics activity itself: its gaps and worksheet settings print the lyrics as in the task. */
  content?: LyricsActivityContent
}

/** Loads a lyrics activity by id (the lyrics tool's library call); null when it can't be read. */
export type LyricsLoader = (activityId: string) => Promise<PrintSong | null>

const qrSvg = (url: string) =>
  QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } })

const PLACEHOLDER_QR = `<div class="qr-placeholder">QR code<br />when published</div>`

export function practiceUrl(eventId: string): string {
  return `${QR_SITE_URL}${clubPracticePath(eventId)}`
}

async function loadSong(event: ClubEvent, loadLyrics?: LyricsLoader): Promise<PrintSong | null> {
  const id = event.content.song.activityId
  if (!id || !loadLyrics) return null
  try {
    const song = await loadLyrics(id)
    return song && song.lyrics.trim() ? song : null
  } catch {
    return null
  }
}

export async function buildPrintContext(event: ClubEvent, live: boolean, loadLyrics?: LyricsLoader): Promise<PrintContext> {
  const song = await loadSong(event, loadLyrics)
  if (!live) return { live, practiceQr: PLACEHOLDER_QR, conversationQr: {}, song }
  const entries = await Promise.all(
    event.content.topic.situations.map(async (s) => {
      const id = s.kind === 'existing' ? s.scenarioId : s.conversationId
      return [situationKey(s), await qrSvg(scenarioConversationLink(id))] as const
    }),
  )
  return { live, practiceQr: await qrSvg(practiceUrl(event.id)), conversationQr: Object.fromEntries(entries), song }
}

// ---------------------------------------------------------------------------------------------
// Shared bits

function longDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

const GROUP_LABEL = { new: 'New members (haven’t talked before)', long: 'Long-standing members', mixed: 'Mixed group' } as const

function list(items: string[], cls = ''): string {
  const shown = items.filter((i) => i.trim())
  return shown.length ? `<ul${cls ? ` class="${cls}"` : ''}>${shown.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '<p class="empty">—</p>'
}

function questions(items: QuestionItem[], withFollowUps = true): string {
  if (!items.length) return '<p class="empty">—</p>'
  return `<ol>${items
    .map((q) => `<li>${esc(q.question)}${withFollowUps && q.followUp ? `<span class="follow"> ↳ ${esc(q.followUp)}</span>` : ''}</li>`)
    .join('')}</ol>`
}

function soundLabel(phonemeId: string): string {
  const p = getPhoneme(phonemeId)
  return p ? `/${p.ipaSymbol}/` : ''
}

function doc(title: string, css: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
${PRINT_FONTS}
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>`
}

const BASE_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #fff; }
  body { font-family: Inter, 'Segoe UI', Arial, sans-serif; color: #1f2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1, h2, h3 { font-family: 'EB Garamond', Georgia, serif; color: #0f2a24; margin: 0; }
  ul, ol { margin: 0; padding-left: 5mm; }
  .empty { color: #9ca3af; margin: 0; }
  .qr svg { display: block; background: #fff; }
  .qr-placeholder { display: flex; align-items: center; justify-content: center; text-align: center; border: 0.4mm dashed #9ca3af; color: #6b7280; font-size: 7pt; line-height: 1.3; }
  @media screen { body { background: #e5e7eb; } .sheet, .page, .script { background: #fff; margin: 0 auto 6mm; box-shadow: 0 1px 4px rgba(0,0,0,0.15); } }
`

// ---------------------------------------------------------------------------------------------
// Art Deco pieces shared by the documents (the club poster's look)

const GOLD = '#c9a227'

/** Stepped Art Deco corner (the club poster's frame), drawn top-left and rotated for the others. */
const DECO_CORNERS = [0, 90, 180, 270]
  .map(
    (deg, i) =>
      `<svg class="corner c${i}" viewBox="0 0 28 28" style="transform: rotate(${deg}deg)" aria-hidden="true"><g fill="none" stroke="${GOLD}" stroke-width="1.4"><path d="M1 27V1h26"/><path d="M6 22V6h16"/><path d="M11 17v-6h6"/></g></svg>`,
  )
  .join('')

/** The sunburst fan from the poster's crest. */
const DECO_FAN = (() => {
  const rays = Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI - (i + 1) * (Math.PI / 12)
    return `<line x1="60" y1="58" x2="${(60 + 54 * Math.cos(a)).toFixed(1)}" y2="${(58 - 54 * Math.sin(a)).toFixed(1)}"/>`
  }).join('')
  return `<svg class="fan" viewBox="0 0 120 60" aria-hidden="true"><g stroke="${GOLD}" stroke-width="2" fill="none"><path d="M4 58a56 56 0 0 1 112 0"/>${rays}</g><path d="M44 58a16 16 0 0 1 32 0z" fill="${GOLD}"/></svg>`
})()

const DECO_FOOT = '<div class="foot" aria-hidden="true"><span></span>avln.hu<span></span></div>'

// ---------------------------------------------------------------------------------------------
// 1. Host script (several pages): activities only, compact, thin Art Deco banners

function partHead(n: number | null, id: keyof typeof PART_TITLES, minutes: number, start: string, end: string): string {
  return `<div class="part-head">${n !== null ? `<span class="num"><b>${n}</b></span>` : ''}<h2>${esc(PART_TITLES[id])}</h2><span class="time">${esc(start)}–${esc(end)} · ${minutes} min</span></div>`
}

/** "Role A: The hotel guest (Kate)": who each partner plays (the full cards are printed separately). */
function roleLine(role: CardRole, side: RoleSide): string {
  const who = [side.persona, side.name ? `(${side.name})` : ''].filter(Boolean).join(' ')
  return `<span class="role role-${role}"><b>Role ${role}:</b> ${esc(who || '—')}</span>`
}

/** The song's answers in running lines: "1 morning · 2 street · …" (no key when the task has no gaps). */
function lyricsKey(song: PrintSong | null): string {
  const content = song?.content
  if (!song || !content || !content.gaps.length) return ''
  const groups = buildGapGroups(tokenizeLyrics(song.lyrics), content.gaps, content.sheet.phraseGaps)
  if (!groups.length) return ''
  return `<p class="label">Lyrics key</p><p class="key">${groups.map((g) => `<b>${g.number}</b> ${esc(g.answer)}`).join(' · ')}</p>`
}

const HOST_CSS = `${BASE_CSS}
  @page { size: A4 portrait; margin: 12mm 13mm 14mm; }
  .script { width: 184mm; padding: 0; font-size: 9pt; line-height: 1.38; }
  @media screen { .script { padding: 12mm 13mm; width: 210mm; } }
  /* Thin banner: the fan, a green title and the details on one line between gold rules. */
  .band { display: flex; align-items: center; gap: 3mm; border-top: 0.9mm double ${GOLD}; border-bottom: 0.9mm double ${GOLD}; padding: 1.2mm 1mm; }
  .band .fan { width: 11mm; height: 5.5mm; flex: none; }
  .band h1 { font-size: 16pt; line-height: 1.1; color: #0f2a24; flex: 1; min-width: 0; }
  .band .meta { margin: 0; text-align: right; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 7pt; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #8a6d14; line-height: 1.45; }
  .practice { display: flex; gap: 2.5mm; align-items: center; font-size: 7.5pt; color: #374151; margin: 2mm 0 3mm; }
  .practice .qr svg, .practice .qr-placeholder { width: 17mm; height: 17mm; }
  table.timeline { width: 100%; border-collapse: collapse; margin: 0 0 2mm; font-size: 8.5pt; }
  table.timeline td { padding: 0.5mm 2mm; border-bottom: 0.2mm solid #eee6cc; }
  table.timeline td.t { width: 24mm; font-variant-numeric: tabular-nums; color: #374151; }
  table.timeline td.m { width: 14mm; text-align: right; color: #6b7280; }
  table.timeline tr.net td { border-top: 0.4mm dashed ${GOLD}; color: #4b5563; }
  table.timeline tr.total td { font-weight: 700; border-bottom: 0; }
  section.part { margin-top: 3.5mm; }
  .part-head { display: flex; align-items: center; gap: 2mm; border-top: 0.6mm double ${GOLD}; border-bottom: 0.25mm solid ${GOLD}; padding: 0.8mm 1mm 0.6mm; margin-bottom: 1.5mm; break-after: avoid; }
  .part-head h2 { flex: 1; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 9.5pt; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #0f2a24; }
  .num { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 4.4mm; height: 4.4mm; margin: 0 0.6mm; border: 0.3mm solid #0f2a24; transform: rotate(45deg); }
  .num b { transform: rotate(-45deg); font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 7pt; color: #0f2a24; }
  .time { font-size: 8pt; color: #6b7280; white-space: nowrap; }
  p { margin: 0.4mm 0; }
  .label { margin: 1.4mm 0 0.3mm; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 7pt; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #8a6d14; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
  .twister { font-style: italic; }
  ol.two, ul.two { column-count: 2; column-gap: 6mm; }
  ol.two li, ul.two li { break-inside: avoid; margin-bottom: 0.6mm; }
  .follow { color: #6b7280; }
  ol.situations { padding-left: 5mm; }
  ol.situations li { margin-bottom: 0.8mm; break-inside: avoid; }
  ol.situations .title { font-weight: 700; }
  .role { display: inline-block; margin-right: 4mm; }
  .role-A b { color: #0f2a24; }
  .role-B b { color: #6e1f2b; }
  .vocab td { padding: 0.3mm 2mm 0.3mm 0; vertical-align: top; }
  .vocab td:first-child { font-weight: 700; white-space: nowrap; }
  p.para { white-space: pre-line; }
  .key { line-height: 1.55; }
  .key b { color: #8a6d14; }
`

export function hostScriptHtml(event: ClubEvent, ctx: PrintContext): string {
  const c = event.content
  const rows = timeline(c)
  const row = (id: string) => rows.find((r) => r.id === id)!
  const total = programmeMinutes(c.minutes)
  const sound = soundLabel(c.shadowing.phonemeId)
  const phoneme = getPhoneme(c.shadowing.phonemeId)

  const timelineHtml = `<table class="timeline">${rows
    .map(
      (r) =>
        `<tr class="${r.id === 'networking' ? 'net' : ''}"><td class="t">${esc(r.start)}–${esc(r.end)}</td><td>${r.number !== null ? `${r.number}. ` : ''}${esc(r.title)}${r.id === 'networking' ? ' (after the session)' : ''}</td><td class="m">${r.minutes} min</td></tr>`,
    )
    .join('')}<tr class="total"><td></td><td>Parts 1–6</td><td class="m">${total} min</td></tr></table>`

  const sh = c.shadowing
  const shadowing = `<section class="part">${partHead(1, 'shadowing', c.minutes.shadowing, row('shadowing').start, row('shadowing').end)}
    <p><b>Target sound:</b> ${esc(sound)}${phoneme ? ` as in ${esc(phoneme.exampleWords.map((w) => w.word).slice(0, 2).join(', '))}` : ''}</p>
    <p><span class="label">Words</span> ${esc(sh.words.map((w) => w.text).join(' · '))}</p>
    <p><span class="label">Minimal pairs</span> ${esc(sh.pairs.map((p) => `${p.a} – ${p.b}`).join(' · '))}</p>
    <p><span class="label">Tongue twister</span> <span class="twister">${esc(sh.twister)}</span></p>
  </section>`

  const op = c.opening
  const versions: [string, OpeningVersion][] = []
  if (op.groupType !== 'long') versions.push(['Haven’t talked before', op.newcomers])
  if (op.groupType !== 'new') versions.push(['Long-standing members', op.regulars])
  const opening = `<section class="part">${partHead(2, 'opening', c.minutes.opening, row('opening').start, row('opening').end)}
    <div class="${versions.length > 1 ? 'cols' : ''}">${versions
      .map(([title, v]) => `<div><p class="label">${esc(title)}</p>${list([...v.openers, ...v.followUps])}</div>`)
      .join('')}</div>
  </section>`

  const tp = c.topic
  const situations = tp.situations.length
    ? `<ol class="situations">${tp.situations.map((s) => `<li><span class="title">${esc(s.title)}</span><br />${roleLine('A', s.a)}${roleLine('B', s.b)}</li>`).join('')}</ol>`
    : '<p class="empty">—</p>'
  const topic = `<section class="part">${partHead(3, 'topic', c.minutes.topic, row('topic').start, row('topic').end)}
    <p class="label">Words and phrases</p><table class="vocab">${tp.vocab.map((v) => `<tr><td>${esc(v.term)}</td><td>${esc(v.meaning)}</td></tr>`).join('')}</table>
    <p class="label">Task</p><p class="para">${esc(tp.task)}</p>
    <p class="label">Situations</p>${situations}
  </section>`

  const twoColQuestions = (items: QuestionItem[]) =>
    items.length
      ? `<ol class="two">${items.map((q) => `<li>${esc(q.question)}${q.followUp ? `<span class="follow"> ↳ ${esc(q.followUp)}</span>` : ''}</li>`).join('')}</ol>`
      : '<p class="empty">—</p>'
  const conversation = `<section class="part">${partHead(4, 'conversation', c.minutes.conversation, row('conversation').start, row('conversation').end)}${twoColQuestions(c.conversation.questions)}</section>`
  const panel = `<section class="part">${partHead(5, 'panel', c.minutes.panel, row('panel').start, row('panel').end)}${twoColQuestions(c.panel.questions)}</section>`

  const sg = c.song
  const song = `<section class="part">${partHead(6, 'song', c.minutes.song, row('song').start, row('song').end)}
    <p><b>${esc(sg.title || '—')}</b>${sg.artist ? ` — ${esc(sg.artist)}` : ''}</p>
    ${lyricsKey(ctx.song)}
    ${sg.questions.some((q) => q.trim()) ? `<p class="label">Questions</p>${list(sg.questions)}` : ''}
  </section>`

  const net = row('networking')
  const networking = `<section class="part">${partHead(null, 'networking', c.minutes.networking, net.start, net.end)}</section>`

  const body = `<div class="script">
    <header class="band">${DECO_FAN}<h1>${esc(event.theme || 'Untitled event')}</h1>
      <p class="meta">Host script · ${esc(longDate(event.eventDate))}<br />Level ${esc(event.level)} · ${event.expectedParticipants} people · ${esc(GROUP_LABEL[op.groupType])}</p></header>
    <div class="practice"><div class="qr">${ctx.practiceQr}</div><p>Shadowing practice (5 minutes, signed in):<br />${esc(practiceUrl(event.id))}</p></div>
    ${timelineHtml}
    ${shadowing}${opening}${topic}${conversation}${panel}${song}${networking}
  </div>`
  return doc(`Host script – ${event.eventDate} – ${event.theme}`, HOST_CSS, body)
}

// ---------------------------------------------------------------------------------------------
// 2. Participant programme (one A4 page: the plan, and the song's gap-fill when a song is chosen)

/** Most "Let's talk" questions the programme shows (the host script keeps them all). */
export const PROGRAMME_QUESTIONS_MAX = 5

/** Short part names for the one-line timeline. */
const SHORT_TITLES: Record<string, string> = {
  shadowing: 'Shadowing',
  opening: 'Opening round',
  topic: 'Topic & situations',
  conversation: 'Conversation',
  panel: 'Panel',
  song: 'Song',
  networking: 'Networking',
}

const PROGRAMME_CSS = `${BASE_CSS}
  @page { size: A4 portrait; margin: 9mm; }
  .page { width: 192mm; height: 278mm; overflow: hidden; font-size: 8.5pt; line-height: 1.3; }
  @media screen { .page { width: 210mm; height: 296mm; padding: 9mm; } }
  .frame { position: relative; height: 100%; border: 0.8mm solid ${GOLD}; padding: 1.3mm; }
  .inner { position: relative; height: 100%; border: 0.3mm solid ${GOLD}; padding: 4.5mm 6mm 4.5mm; display: flex; flex-direction: column; gap: 2.2mm; overflow: hidden; }
  .corner { position: absolute; width: 8mm; height: 8mm; }
  .c0 { left: 1.2mm; top: 1.2mm; } .c1 { right: 1.2mm; top: 1.2mm; } .c2 { right: 1.2mm; bottom: 1.2mm; } .c3 { left: 1.2mm; bottom: 1.2mm; }
  /* Thin banner: the fan, the green title and the details on one line between gold rules. */
  .band { display: flex; align-items: center; gap: 3mm; border-top: 0.9mm double ${GOLD}; border-bottom: 0.9mm double ${GOLD}; padding: 1mm 1mm; margin: 1.5mm 2mm 0; }
  .band .fan { width: 12mm; height: 6mm; flex: none; }
  .band h1 { flex: 1; min-width: 0; color: #0f2a24; line-height: 1.05; letter-spacing: 0.01em; }
  .band .meta { margin: 0; flex: none; text-align: right; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 7pt; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #8a6d14; line-height: 1.45; }
  /* The timeline on one line. */
  .timeline { display: flex; justify-content: space-between; gap: 2mm; padding: 0 2mm; white-space: nowrap; font-size: 7.6pt; overflow: hidden; }
  .timeline span b { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-weight: 700; font-variant-numeric: tabular-nums; color: #8a6d14; margin-right: 0.8mm; }
  .timeline .net { color: #4b5563; border-left: 0.4mm dashed ${GOLD}; padding-left: 1.8mm; }
  .card { border: 0.9mm double ${GOLD}; padding: 1.6mm 2.6mm 1.8mm; break-inside: avoid; margin-bottom: 2.2mm; background: #fff; }
  h2 { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 8.4pt; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #0f2a24; margin-bottom: 0.8mm; display: flex; align-items: center; gap: 1.8mm; }
  h2::before { content: ''; flex: none; width: 1.6mm; height: 1.6mm; background: ${GOLD}; transform: rotate(45deg); }
  h2 .sub { font-family: 'EB Garamond', Georgia, serif; font-size: 10pt; font-weight: 600; letter-spacing: 0; text-transform: none; color: #0f2a24; }
  .shadow { display: grid; grid-template-columns: 1fr 18mm; gap: 3mm; margin-bottom: 0; }
  .shadow .qr svg, .shadow .qr-placeholder { width: 18mm; height: 18mm; }
  .shadow .qr p { margin: 0.5mm 0 0; font-size: 6.2pt; color: #6b7280; text-align: center; }
  .shadow p { margin: 0 0 0.5mm; }
  .k { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-weight: 700; color: #8a6d14; font-size: 7pt; letter-spacing: 0.1em; text-transform: uppercase; }
  .twister { font-style: italic; }
  .flow { column-count: 2; column-gap: 5mm; column-fill: balance; }
  .flow.fill { flex: 1; min-height: 0; overflow: hidden; }
  .flow .card:last-child { margin-bottom: 0; }
  .foot { display: flex; align-items: center; gap: 2.5mm; margin: 0 6mm; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 6.6pt; font-weight: 700; letter-spacing: 0.3em; text-transform: uppercase; color: #8a6d14; }
  .foot span { flex: 1; height: 0.3mm; background: ${GOLD}; }
  p { margin: 0; }
  ul, ol { padding-left: 4.5mm; }
  ol li, ul li { margin-bottom: 0.3mm; }
  ol li::marker { color: #8a6d14; font-weight: 700; }
  .vocab p { margin-bottom: 0.3mm; }
  .vocab b { color: #0f2a24; }
  .framing { font-style: italic; }
  /* The song: shrinks (never grows) into the rest of the page; its lyrics flow in columns. */
  .song { flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; margin-bottom: 0; }
  .lyrics { min-height: 0; overflow: hidden; column-gap: 5mm; column-rule: 0.25mm solid #e9d28a; column-fill: balance; }
  .lyrics.c2 { column-count: 2; } .lyrics.c3 { column-count: 3; }
  .lyrics p { break-inside: avoid; }
  .lyrics .hd { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 0.78em; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #8a6d14; margin-top: 0.8mm; }
  .lyrics .stanza { height: 0.7em; }
  .lyrics.gapped p { line-height: 1.6; }
  .lyrics .gap { white-space: nowrap; }
  .lyrics .blank { letter-spacing: 0.06em; }
  .lyrics .choice { border: 0.25mm solid #8a6d14; border-radius: 1mm; padding: 0 0.8mm; font-size: 0.9em; }
  .lyrics sup.n, .bank sup.n { font-size: 0.65em; font-weight: 700; color: #8a6d14; margin-right: 0.4mm; }
  .instructions { margin: 0 0 1mm; font-weight: 600; }
  .bank { display: flex; flex-wrap: wrap; gap: 0.6mm 3.5mm; border: 0.3mm solid ${GOLD}; border-radius: 1.5mm; padding: 1mm 2.5mm; margin: 0 0 1.2mm; }
  .songq { margin-top: 1mm; }
  .songq b { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 0.85em; letter-spacing: 0.08em; text-transform: uppercase; color: #8a6d14; }
`

function programmeFrame(dataFit: string, content: string): string {
  return `<div class="page" data-fit="${esc(dataFit)}"><div class="frame"><div class="inner">${DECO_CORNERS}${content}</div></div></div>`
}

/**
 * The song as in its lyrics task: the activity's gaps, shown the way its worksheet shows them
 * (blanks with the chosen hint, a word bank, or multiple-choice options; numbered if the task
 * numbers them), with its instructions. No answer key: this page is the participants'.
 * Without gaps (or without the activity's content) the lyrics print in full.
 */
function gappedLyrics(song: PrintSong): { lines: { kind: 'blank' | 'header' | 'lyric'; html: string }[]; instructions: string; bank: string } {
  const doc = tokenizeLyrics(song.lyrics)
  const content = song.content
  const plain = (kind: 'blank' | 'header' | 'lyric', tokens: { text: string }[]) => ({ kind, html: esc(tokens.map((t) => t.text).join('')) })
  if (!content || !content.gaps.length) {
    return { lines: doc.lines.map((l) => plain(l.kind, l.tokens)), instructions: '', bank: '' }
  }
  const { sheet } = content
  const groups = buildGapGroups(doc, content.gaps, sheet.phraseGaps)
  const byWord = groupsByWord(groups)
  const seed = content.auto.seed
  const label = (g: GapGroup) => (sheet.numberGaps ? `<sup class="n">${g.number}</sup>` : '')
  const gapHtml = (g: GapGroup) =>
    sheet.answerMode === 'choice'
      ? `<span class="gap">${label(g)}<span class="choice">${choiceOptions(g, groups, content.distractors, sheet.choiceCount, seed).map(esc).join(' / ')}</span></span>`
      : `<span class="gap">${label(g)}<span class="blank">${esc(gapHint(g.answer, sheet.hintStyle))}</span></span>`
  const lines = doc.lines.map((line) => {
    if (line.kind !== 'lyric') return plain(line.kind, line.tokens)
    const html = lineSegments(line, byWord)
      .map((seg) => (seg.kind === 'gap' ? gapHtml(seg.group) : esc(seg.text)))
      .join('')
    return { kind: 'lyric' as const, html }
  })
  const bank =
    sheet.answerMode === 'wordBank' && groups.length
      ? `<div class="bank">${buildWordBank(groups, sheet, seed).map((w) => `<span>${esc(w)}</span>`).join('')}</div>`
      : ''
  return { lines, instructions: sheet.instructions.trim() || defaultInstructions(sheet.answerMode), bank }
}

/** The song block on the programme page: title, the task's instructions and word bank, the gapped lyrics in columns, its questions. */
function songBlock(event: ClubEvent, song: PrintSong): string {
  const { lines, instructions, bank } = gappedLyrics(song)
  const gapped = Boolean(instructions)
  // Trim blank lines at either end; keep one blank line between stanzas.
  while (lines.length && lines[0].kind === 'blank') lines.shift()
  while (lines.length && lines[lines.length - 1].kind === 'blank') lines.pop()
  const shown = lines.filter((l, i) => !(l.kind === 'blank' && lines[i - 1]?.kind === 'blank'))
  const columns = shown.length > 30 ? 'c3' : shown.length > 12 ? 'c2' : ''
  const body = shown
    .map((l) => (l.kind === 'blank' ? '<p class="stanza"></p>' : l.kind === 'header' ? `<p class="hd">${l.html.trim()}</p>` : `<p>${l.html}</p>`))
    .join('')
  const title = song.title || event.content.song.title || 'Song'
  const artist = song.artist || event.content.song.artist
  const questionsText = event.content.song.questions.filter((q) => q.trim())
  return `<div class="card song"><h2>Song <span class="sub">${esc(title)}${artist ? ` – ${esc(artist)}` : ''}</span></h2>
    ${gapped ? `<p class="instructions">${esc(instructions)}</p>${bank}` : ''}
    <div class="lyrics ${columns}${gapped ? ' gapped' : ''}" data-fit="The song lyrics">${body}</div>
    ${questionsText.length ? `<p class="songq"><b>Let’s talk:</b> ${questionsText.map(esc).join(' · ')}</p>` : ''}
  </div>`
}

/**
 * The page's text size, in points: the preview tries these in turn until everything (the plan
 * and the song) fits on the one page. Normal content stays at the first.
 */
export const PROGRAMME_FIT_STEPS = [8.5, 8, 7.5, 7, 6.5, 6] as const

/** The data-fit labels that a smaller text size can fix. */
export const PROGRAMME_PAGE1_FITS = ['The programme page', "The programme's two columns", 'The song lyrics', 'The timeline']

export interface DocumentOptions {
  /** The programme page's text size (one of PROGRAMME_FIT_STEPS). */
  programmeFlowPt?: number
}

/** The theme as the banner's title, on one line with the fan: long themes get smaller type. */
function themeTitlePt(theme: string): number {
  const n = theme.trim().length
  if (n <= 30) return 20
  if (n <= 50) return 16
  if (n <= 80) return 13
  return 11.5
}

export function programmeHtml(event: ClubEvent, ctx: PrintContext, opts: DocumentOptions = {}): string {
  const pt = opts.programmeFlowPt ?? PROGRAMME_FIT_STEPS[0]
  const c = event.content
  const rows = timeline(c)
  const sh = c.shadowing
  const situationTitles = c.topic.situations.map((s) => s.title).filter((t) => t.trim())
  const song = ctx.song

  const page = programmeFrame(
    'The programme page',
    `<header class="band">${DECO_FAN}<h1 style="font-size:${themeTitlePt(event.theme)}pt">${esc(event.theme || 'Club session')}</h1><p class="meta">Avalon English Club<br />${esc(longDate(event.eventDate))}</p></header>
    <div class="timeline" data-fit="The timeline">${rows
      .map((r) => `<span class="${r.id === 'networking' ? 'net' : ''}"><b>${esc(r.start)}</b>${esc(SHORT_TITLES[r.id] ?? r.title)}</span>`)
      .join('')}</div>
    <div class="card shadow" style="font-size:${pt}pt"><div>
      <h2>Shadowing ${esc(soundLabel(sh.phonemeId))}</h2>
      <p><span class="k">Words</span> ${esc(sh.words.map((w) => w.text).join(' · '))}</p>
      <p><span class="k">Minimal pairs</span> ${esc(sh.pairs.map((p) => `${p.a} – ${p.b}`).join(' · '))}</p>
      <p><span class="k">Tongue twister</span> <span class="twister">${esc(sh.twister)}</span></p></div>
      <div class="qr">${ctx.practiceQr}<p>Practise at home</p></div></div>
    <div class="flow${song ? '' : ' fill'}" style="font-size:${pt}pt" data-fit="The programme's two columns">
      <div class="card vocab"><h2>Words and phrases</h2>${c.topic.vocab.map((v) => `<p><b>${esc(v.term)}</b> – ${esc(v.meaning)}</p>`).join('')}</div>
      <div class="card"><h2>Situations</h2>${situationTitles.length ? `<ol>${situationTitles.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p class="empty">—</p>'}</div>
      <div class="card"><h2>Let’s talk</h2>${questions(c.conversation.questions.slice(0, PROGRAMME_QUESTIONS_MAX), false)}</div>
      <div class="card"><h2>Panel discussion</h2><p class="framing">${esc(c.panel.framing)}</p></div>
    </div>
    ${song ? songBlock(event, song).replace('class="card song"', `class="card song" style="font-size:${pt}pt"`) : ''}
    ${DECO_FOOT}`,
  )
  return doc(`Programme – ${event.eventDate} – ${event.theme}`, PROGRAMME_CSS, page)
}

/** The programme is always one page now (the song's gap-fill is on it). */
export function programmePageCount(_ctx?: Pick<PrintContext, 'song'>): number {
  return 1
}

// ---------------------------------------------------------------------------------------------
// 3. Situation cards (one-sided: three situations per A4, Role A and Role B cards side by side)

/** Role A in the club green, Role B in a deep burgundy, on cream; "ROLE A/B" labels keep them apart in black and white. */
const CARD_THEME: Record<CardRole, { ink: string; soft: string }> = {
  A: { ink: '#0f2a24', soft: '#f6f1e1' },
  B: { ink: '#6e1f2b', soft: '#f8ede8' },
}

const CARDS_CSS = `${BASE_CSS}
  @page { size: A4 portrait; margin: 7mm; }
  .sheet { width: 196mm; height: 282mm; display: grid; grid-template-rows: repeat(3, 1fr); row-gap: 5mm; break-after: page; overflow: hidden; }
  .sheet:last-child { break-after: auto; }
  @media screen { .sheet { width: 210mm; height: 296mm; padding: 7mm; } }
  /* One situation: Role A and Role B side by side, a dashed cut line between them and between rows. */
  .pair { position: relative; display: grid; grid-template-columns: 1fr 1fr; column-gap: 5mm; min-height: 0; }
  .pair::before { content: ''; position: absolute; left: 50%; top: -2.5mm; bottom: -2.5mm; border-left: 0.25mm dashed #b9b2a0; }
  .pair:not(:first-child)::after { content: ''; position: absolute; left: -3mm; right: -3mm; top: -2.5mm; border-top: 0.25mm dashed #b9b2a0; }
  .pair.blank::before, .pair.blank::after { display: none; }
  /* Art Deco card: gold double frame with stepped corners, as on the programme. */
  .card { position: relative; border: 0.6mm solid ${GOLD}; padding: 0.7mm; min-height: 0; overflow: hidden; background: #fff; }
  .cardin { position: relative; height: 100%; border: 0.25mm solid ${GOLD}; background: var(--soft); display: flex; flex-direction: column; overflow: hidden; }
  .card .corner { position: absolute; width: 4mm; height: 4mm; z-index: 2; }
  .card .c0 { left: 0.4mm; top: 0.4mm; } .card .c1 { right: 0.4mm; top: 0.4mm; } .card .c2 { right: 0.4mm; bottom: 0.4mm; } .card .c3 { left: 0.4mm; bottom: 0.4mm; }
  .rolehead { display: flex; align-items: center; gap: 1.6mm; padding: 1.1mm 3mm 1mm; background: var(--ink); border-bottom: 0.6mm double ${GOLD}; }
  .rolehead .fan { width: 7.5mm; height: 3.75mm; flex: none; }
  .rolename { margin: 0; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 9pt; font-weight: 700; letter-spacing: 0.28em; color: #e9d28a; line-height: 1; white-space: nowrap; flex: none; }
  .rolehead .name { margin: 0 0 0 auto; min-width: 0; font-family: 'EB Garamond', Georgia, serif; font-size: 9.5pt; font-weight: 600; color: #f6ecd2; line-height: 1; text-align: right; }
  .body { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 1.6mm 3mm 2mm; font-size: 8pt; line-height: 1.25; overflow: hidden; }
  .body p { margin: 0; }
  .sit { display: flex; align-items: baseline; gap: 1.6mm; font-family: 'EB Garamond', Georgia, serif; font-size: 10.5pt; font-weight: 600; line-height: 1.1; color: #0f2a24; margin-bottom: 0.8mm !important; }
  .num { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 3.8mm; height: 3.8mm; margin: 0 0.5mm; border: 0.3mm solid var(--ink); background: #fff; transform: rotate(45deg) translateY(-0.3mm); }
  .num b { transform: rotate(-45deg); font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 6pt; color: var(--ink); }
  .persona { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 7.4pt; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink); margin-bottom: 0.6mm !important; }
  .label { display: flex; align-items: center; gap: 1.2mm; margin: 1mm 0 0.2mm !important; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 6.4pt; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #8a6d14; }
  .label::before { content: ''; flex: none; width: 1.2mm; height: 1.2mm; background: ${GOLD}; transform: rotate(45deg); }
  ul.phrases { list-style: none; margin: 0; padding: 0; }
  ul.phrases li { position: relative; padding-left: 3mm; margin-bottom: 0.5mm; font-style: italic; }
  ul.phrases li::before { content: ''; position: absolute; left: 0.6mm; top: 1.3mm; width: 1.1mm; height: 1.1mm; border: 0.25mm solid var(--ink); transform: rotate(45deg); }
  /* Two columns under the title: the situation, goal and QR code on the left, the useful phrases on the right. */
  .cols { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; margin-top: 0.4mm; }
  .left { display: flex; flex-direction: column; min-height: 0; overflow: hidden; padding-right: 2.4mm; }
  .right { min-height: 0; overflow: hidden; padding-left: 2.4mm; border-left: 0.25mm solid ${GOLD}; font-size: 8.8pt; line-height: 1.28; }
  .right ul.phrases li { margin-bottom: 1mm; }
  .cols .label:first-child { margin-top: 0 !important; }
  .qr { margin-top: auto; display: flex; align-items: center; gap: 1.6mm; padding-top: 1.2mm; }
  .qrbox { flex: none; border: 0.3mm solid ${GOLD}; padding: 0.5mm; background: #fff; }
  .qr svg, .qr .qr-placeholder { display: block; width: 13mm; height: 13mm; }
  .qr p { margin: 0; font-size: 5.8pt; line-height: 1.2; color: #4b5563; }
`

function roleCard(s: Situation, n: number, role: CardRole, ctx: PrintContext): string {
  const { ink, soft } = CARD_THEME[role]
  const side = role === 'A' ? s.a : s.b
  const qr = ctx.live ? (ctx.conversationQr[situationKey(s)] ?? PLACEHOLDER_QR) : PLACEHOLDER_QR
  const phrases = side.phrases.filter((p) => p.trim())
  return `<div class="card" style="--ink:${ink};--soft:${soft}">${DECO_CORNERS}<div class="cardin">
    <div class="rolehead">${DECO_FAN}<p class="rolename">ROLE ${role}</p>${side.name ? `<p class="name">${esc(side.name)}</p>` : ''}</div>
    <div class="body">
      <p class="sit"><span class="num"><b>${n}</b></span><span>${esc(s.title)}</span></p>
      ${side.persona ? `<p class="persona">${esc(side.persona)}</p>` : ''}
      <div class="cols">
        <div class="left" data-fit="${esc(`Situation ${n} · Role ${role}, left side`)}">
          <p class="label">The situation</p><p>${esc(side.situation)}</p>
          ${side.goal ? `<p class="label">Your goal</p><p>${esc(side.goal)}</p>` : ''}
          <div class="qr"><div class="qrbox">${qr}</div><p>Practise online as Role A</p></div>
        </div>
        <div class="right" data-fit="${esc(`Situation ${n} · Role ${role}, useful phrases`)}">
          <p class="label">Useful phrases</p>${phrases.length ? `<ul class="phrases">${phrases.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>
    </div>
  </div></div>`
}

/** One situation: its Role A card beside its Role B card; an empty row keeps the page layout. */
function cardPair(s: Situation | null, n: number, ctx: PrintContext): string {
  if (!s) return '<section class="pair blank"></section>'
  return `<section class="pair">${roleCard(s, n, 'A', ctx)}${roleCard(s, n, 'B', ctx)}</section>`
}

/** Three situations per one-sided A4 page, each a row of two cards (Role A, Role B), cut apart along dashed lines. */
export function situationCardsHtml(event: ClubEvent, ctx: PrintContext): string {
  const all = event.content.topic.situations
  const sheets: string[] = []
  for (let start = 0; start < Math.max(all.length, 1); start += 3) {
    const group = [0, 1, 2].map((k) => all[start + k] ?? null)
    sheets.push(`<div class="sheet">${group.map((s, k) => cardPair(s, start + k + 1, ctx)).join('')}</div>`)
  }
  return doc(`Situation cards – ${event.eventDate} – ${event.theme}`, CARDS_CSS, sheets.join('\n'))
}

/** Pages the cards print on: one per three situations. */
export function cardPageCount(situations: number): number {
  return Math.max(1, Math.ceil(situations / 3))
}

export function documentHtml(kind: ClubDocument, event: ClubEvent, ctx: PrintContext, opts: DocumentOptions = {}): string {
  if (kind === 'host') return hostScriptHtml(event, ctx)
  if (kind === 'programme') return programmeHtml(event, ctx, opts)
  return situationCardsHtml(event, ctx)
}

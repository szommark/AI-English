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
  situationLines,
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
 * pages), the participant programme (one Art Deco page, plus the song's lyrics on a second page
 * when a song is chosen and its lyrics load) and the situation cards (one-sided, three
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
// 1. Host script (several pages)

const HOST_DOES: Record<string, string[]> = {
  shadowing: [
    'About 5 minutes with the app: everyone scans the practice QR and works through the words, pairs and tongue twister on their phone (headphones help).',
    'About 5 minutes together: practise the same items as a group, using the tips below.',
  ],
  opening: [
    'Pair people up; in a mixed group, put new and long-standing members together.',
    'Swap partners once if there is time.',
  ],
  topic: [
    'About 3 minutes of topic work: go through the words and phrases, then run the task.',
    'About 9 minutes of situations: cut each row of cards in two and hand one partner Role A, the other Role B. Pairs act out the situation with the useful phrases on their cards (the full dialogue is below, for you).',
  ],
  conversation: ['One-to-one or in groups of three. Move from the easy, personal questions to the opinion questions.'],
  panel: ['Choose 3–4 panellists and read out the framing statement. Then open it up to questions from the audience.'],
  song: ['Play the song: participants fill in the gaps on the lyrics page of their programme (answers with the activity in the lyrics tool). Then talk about the questions.'],
}

function hostDoes(id: string): string {
  return `<div class="does"><p class="label">What the host does</p>${list(HOST_DOES[id] ?? [])}</div>`
}

function partHead(n: number | null, id: keyof typeof PART_TITLES, minutes: number, start: string, end: string): string {
  return `<div class="part-head"><h2>${n !== null ? `<span class="num">${n}</span>` : ''}${esc(PART_TITLES[id])}</h2><span class="time">${esc(start)}–${esc(end)} · ${minutes} min</span></div>`
}

function roleBlock(role: CardRole, side: RoleSide): string {
  return `<div class="role role-${role}"><p class="role-label">Role ${role}${side.name ? ` · ${esc(side.name)}` : ''}${side.persona ? ` · ${esc(side.persona)}` : ''}</p>
    <p>${esc(side.situation)}</p>${side.goal ? `<p><b>Goal:</b> ${esc(side.goal)}</p>` : ''}<p><b>Phrases:</b> ${side.phrases.filter(Boolean).map((p) => `“${esc(p)}”`).join(' · ')}</p></div>`
}

function dialogueHtml(lines: { role: CardRole; text: string }[], bold?: CardRole): string {
  if (!lines.length) return '<p class="empty">—</p>'
  return `<ol class="dialogue">${lines
    .map((l) => `<li class="${bold && l.role === bold ? 'own' : ''}"><span class="badge badge-${l.role}">${l.role}</span><span>${esc(l.text)}</span></li>`)
    .join('')}</ol>`
}

function openingVersion(title: string, v: OpeningVersion): string {
  return `<div class="box"><h3>${esc(title)}</h3><p class="label">Tips</p>${list(v.tips)}<p class="label">Opening phrases</p>${list(v.openers)}<p class="label">Follow-up phrases</p>${list(v.followUps)}</div>`
}

const HOST_CSS = `${BASE_CSS}
  @page { size: A4 portrait; margin: 14mm 14mm 16mm; }
  .script { width: 182mm; padding: 0; font-size: 9.5pt; line-height: 1.45; }
  @media screen { .script { padding: 14mm; width: 210mm; } }
  header { display: flex; justify-content: space-between; gap: 6mm; border-bottom: 0.6mm solid #c9a227; padding-bottom: 3mm; margin-bottom: 4mm; }
  header h1 { font-size: 22pt; }
  .kicker { margin: 0; font-size: 8pt; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #8a6d14; }
  .meta { margin: 1mm 0 0; color: #374151; }
  .practice { display: flex; gap: 3mm; align-items: center; font-size: 8pt; color: #374151; max-width: 62mm; }
  .practice .qr svg, .practice .qr-placeholder { width: 24mm; height: 24mm; }
  table.timeline { width: 100%; border-collapse: collapse; margin-bottom: 5mm; }
  table.timeline td { padding: 1.2mm 2mm; border-bottom: 0.2mm solid #e5e7eb; }
  table.timeline td.t { width: 28mm; font-variant-numeric: tabular-nums; color: #374151; }
  table.timeline td.m { width: 16mm; text-align: right; color: #6b7280; }
  table.timeline tr.net td { border-top: 0.5mm dashed #9ca3af; color: #4b5563; }
  table.timeline tr.total td { font-weight: 700; }
  section.part { break-inside: auto; margin-top: 5mm; }
  .part-head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 0.3mm solid #0f2a24; padding-bottom: 1mm; margin-bottom: 2mm; break-after: avoid; }
  .part-head h2 { font-size: 15pt; display: flex; align-items: center; gap: 2.5mm; }
  .num { display: inline-flex; width: 6.5mm; height: 6.5mm; align-items: center; justify-content: center; border-radius: 50%; background: #0f2a24; color: #e9d28a; font-family: Inter, Arial, sans-serif; font-size: 9pt; }
  .time { font-size: 8.5pt; color: #6b7280; white-space: nowrap; }
  .label { margin: 2mm 0 0.5mm; font-size: 7.5pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #8a6d14; }
  .does { background: #f6f1e1; border-left: 1mm solid #c9a227; padding: 1.5mm 3mm 2mm; margin-bottom: 2mm; break-inside: avoid; }
  .does .label { margin-top: 0; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
  .box { break-inside: avoid; }
  .box h3 { font-size: 12pt; margin-top: 1mm; }
  .twister { font-size: 11pt; font-style: italic; margin: 0.5mm 0; }
  .follow { color: #6b7280; }
  .situation { border: 0.3mm solid #d1d5db; border-radius: 2mm; padding: 2.5mm 3mm; margin-top: 3mm; break-inside: avoid; }
  .situation h3 { font-size: 12pt; }
  .situation .link { font-size: 7.5pt; color: #6b7280; margin: 0.5mm 0 1.5mm; word-break: break-all; }
  .role p { margin: 0.3mm 0; }
  .role-label { font-weight: 700; }
  .role-A .role-label { color: #1f3a6e; }
  .role-B .role-label { color: #b4232c; }
  ol.dialogue { list-style: none; padding: 0; margin: 1.5mm 0 0; }
  ol.dialogue li { display: flex; gap: 2mm; margin-bottom: 0.8mm; }
  .badge { flex: none; display: inline-flex; width: 4.5mm; height: 4.5mm; align-items: center; justify-content: center; border-radius: 50%; color: #fff; font-size: 6.5pt; font-weight: 700; margin-top: 0.4mm; }
  .badge-A { background: #1f3a6e; }
  .badge-B { background: #b4232c; }
  .vocab td { padding: 0.6mm 2mm 0.6mm 0; vertical-align: top; }
  .vocab td:first-child { font-weight: 700; white-space: nowrap; }
  p.para { margin: 0.5mm 0; white-space: pre-line; }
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
        `<tr class="${r.id === 'networking' ? 'net' : ''}"><td class="t">${esc(r.start)}–${esc(r.end)}</td><td>${r.number !== null ? `${r.number}. ` : ''}${esc(r.title)}${r.id === 'networking' ? ' (after the session, not part of the 60 minutes)' : ''}</td><td class="m">${r.minutes} min</td></tr>`,
    )
    .join('')}<tr class="total"><td></td><td>Parts 1–6</td><td class="m">${total} min</td></tr></table>`

  const sh = c.shadowing
  const shadowing = `<section class="part">${partHead(1, 'shadowing', c.minutes.shadowing, row('shadowing').start, row('shadowing').end)}${hostDoes('shadowing')}
    <p><b>Target sound:</b> ${esc(sound)}${phoneme ? ` as in ${esc(phoneme.exampleWords.map((w) => w.word).slice(0, 2).join(', '))}` : ''}</p>
    <div class="cols">
      <div class="box"><p class="label">Words</p><p>${esc(sh.words.map((w) => w.text).join(' · '))}</p><p class="label">Group practice</p>${list(sh.tips.words)}</div>
      <div class="box"><p class="label">Minimal pairs</p><p>${esc(sh.pairs.map((p) => `${p.a} – ${p.b}`).join(' · '))}</p><p class="label">Group practice</p>${list(sh.tips.pairs)}</div>
    </div>
    <div class="box"><p class="label">Tongue twister</p><p class="twister">${esc(sh.twister)}</p><p class="label">Group practice</p>${list(sh.tips.twister)}</div>
  </section>`

  const op = c.opening
  const opening = `<section class="part">${partHead(2, 'opening', c.minutes.opening, row('opening').start, row('opening').end)}${hostDoes('opening')}
    <p><b>Group:</b> ${esc(GROUP_LABEL[op.groupType])}</p>
    <div class="${op.groupType === 'mixed' ? 'cols' : ''}">
      ${op.groupType !== 'long' ? openingVersion('Haven’t talked before', op.newcomers) : ''}
      ${op.groupType !== 'new' ? openingVersion('Long-standing members (no introductions)', op.regulars) : ''}
    </div>
  </section>`

  const tp = c.topic
  const situations = tp.situations
    .map((s, i) => {
      const id = s.kind === 'existing' ? s.scenarioId : s.conversationId
      return `<div class="situation"><h3>Situation ${i + 1}: ${esc(s.title)}</h3><p class="link">On the platform: ${esc(scenarioConversationLink(id))}</p>
        <div class="cols">${roleBlock('A', s.a)}${roleBlock('B', s.b)}</div>${dialogueHtml(situationLines(s))}</div>`
    })
    .join('')
  const topic = `<section class="part">${partHead(3, 'topic', c.minutes.topic, row('topic').start, row('topic').end)}${hostDoes('topic')}
    <div class="box"><p class="label">Topic work: words and phrases</p><table class="vocab">${tp.vocab.map((v) => `<tr><td>${esc(v.term)}</td><td>${esc(v.meaning)}</td></tr>`).join('')}</table>
    <p class="label">Task</p><p class="para">${esc(tp.task)}</p></div>
    <p class="label">Situational English</p>${situations || '<p class="empty">—</p>'}
  </section>`

  const conversation = `<section class="part">${partHead(4, 'conversation', c.minutes.conversation, row('conversation').start, row('conversation').end)}${hostDoes('conversation')}
    <p class="label">Questions</p>${questions(c.conversation.questions)}<p class="label">Helpful phrases</p>${list(c.conversation.phrases)}</section>`

  const pn = c.panel
  const panel = `<section class="part">${partHead(5, 'panel', c.minutes.panel, row('panel').start, row('panel').end)}${hostDoes('panel')}
    <p class="label">Framing statement</p><p class="para">${esc(pn.framing)}</p>
    <p class="label">Questions</p>${questions(pn.questions)}
    <p class="label">Moderator notes</p>${list(pn.moderatorNotes.split('\n'))}
    <div class="cols" style="grid-template-columns: 1fr 1fr 1fr"><div><p class="label">Agreeing</p>${list(pn.agree)}</div><div><p class="label">Disagreeing</p>${list(pn.disagree)}</div><div><p class="label">Building on a point</p>${list(pn.build)}</div></div>
  </section>`

  const sg = c.song
  const song = `<section class="part">${partHead(6, 'song', c.minutes.song, row('song').start, row('song').end)}${hostDoes('song')}
    <p><b>${esc(sg.title || '—')}</b>${sg.artist ? ` — ${esc(sg.artist)}` : ''}</p>
    <p class="label">Why it fits</p><p class="para">${esc(sg.why)}</p><p class="label">Questions</p>${list(sg.questions)}</section>`

  const net = row('networking')
  const networking = `<section class="part">${partHead(null, 'networking', c.minutes.networking, net.start, net.end)}<p>Relaxed conversation in English after the session. Not part of the 60 minutes.</p></section>`

  const body = `<div class="script">
    <header>
      <div><p class="kicker">Avalon English Club · Host script</p><h1>${esc(event.theme || 'Untitled event')}</h1>
      <p class="meta">${esc(longDate(event.eventDate))} · Level ${esc(event.level)} · ${event.expectedParticipants} participants · ${esc(GROUP_LABEL[op.groupType])}</p></div>
      <div class="practice"><div class="qr">${ctx.practiceQr}</div><p>Shadowing practice (5 minutes, signed in):<br />${esc(practiceUrl(event.id))}</p></div>
    </header>
    ${timelineHtml}
    ${shadowing}${opening}${topic}${conversation}${panel}${song}${networking}
  </div>`
  return doc(`Host script – ${event.eventDate} – ${event.theme}`, HOST_CSS, body)
}

// ---------------------------------------------------------------------------------------------
// 2. Participant programme (one A4 page, plus a lyrics page when a song is chosen)

/** Most "Let's talk" questions the programme shows (the host script keeps them all). */
export const PROGRAMME_QUESTIONS_MAX = 5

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

const DECO_DIVIDER ='<div class="divider" aria-hidden="true"><span></span><i></i><span></span></div>'

const PROGRAMME_CSS = `${BASE_CSS}
  @page { size: A4 portrait; margin: 9mm; }
  .page { width: 192mm; height: 278mm; overflow: hidden; font-size: 8.5pt; line-height: 1.3; break-after: page; }
  .page:last-child { break-after: auto; }
  @media screen { .page { width: 210mm; height: 296mm; padding: 9mm; } }
  .frame { position: relative; height: 100%; border: 0.8mm solid ${GOLD}; padding: 1.3mm; }
  .inner { position: relative; height: 100%; border: 0.3mm solid ${GOLD}; padding: 5mm 6.5mm 5.5mm; display: flex; flex-direction: column; gap: 2.6mm; overflow: hidden; }
  .corner { position: absolute; width: 9mm; height: 9mm; }
  .c0 { left: 1.2mm; top: 1.2mm; } .c1 { right: 1.2mm; top: 1.2mm; } .c2 { right: 1.2mm; bottom: 1.2mm; } .c3 { left: 1.2mm; bottom: 1.2mm; }
  .band { position: relative; background: #0f2a24; color: #f6ecd2; text-align: center; padding: 2.5mm 8mm 3.2mm; border: 1.1mm double ${GOLD}; margin: 2mm 4mm 0; }
  .band .fan { display: block; width: 26mm; height: 13mm; margin: 0 auto 1mm; }
  .kicker { margin: 0; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 7.5pt; font-weight: 700; letter-spacing: 0.32em; text-transform: uppercase; color: #e9d28a; }
  .band h1 { color: #f6ecd2; font-size: 23pt; line-height: 1.08; margin: 0.8mm 0 0.6mm; letter-spacing: 0.02em; }
  .band .date { margin: 0; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 8pt; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: #e9d28a; }
  .divider { display: flex; align-items: center; gap: 2.5mm; margin: 0 6mm; }
  .divider span { flex: 1; height: 0.3mm; background: ${GOLD}; }
  .divider i { width: 2mm; height: 2mm; background: ${GOLD}; transform: rotate(45deg); }
  .timeline { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.2mm 3mm; padding: 0 1mm; }
  .timeline div { display: flex; gap: 1.5mm; }
  .timeline .t { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-weight: 700; font-variant-numeric: tabular-nums; color: #8a6d14; }
  .timeline .net { color: #4b5563; border-left: 0.4mm dashed ${GOLD}; padding-left: 1.5mm; }
  .card { border: 0.9mm double ${GOLD}; padding: 1.8mm 2.8mm 2mm; break-inside: avoid; margin-bottom: 2.6mm; background: #fff; }
  h2 { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 8.6pt; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #0f2a24; margin-bottom: 1mm; display: flex; align-items: center; gap: 1.8mm; }
  h2::before { content: ''; flex: none; width: 1.7mm; height: 1.7mm; background: ${GOLD}; transform: rotate(45deg); }
  .shadow { display: grid; grid-template-columns: 1fr 20mm; gap: 3mm; margin-bottom: 0; }
  .shadow .qr svg, .shadow .qr-placeholder { width: 20mm; height: 20mm; }
  .shadow .qr p { margin: 0.6mm 0 0; font-size: 6.3pt; color: #6b7280; text-align: center; }
  .shadow p { margin: 0 0 0.6mm; }
  .k { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-weight: 700; color: #8a6d14; font-size: 7pt; letter-spacing: 0.1em; text-transform: uppercase; }
  .twister { font-style: italic; }
  .flow { flex: 1; min-height: 0; column-count: 2; column-gap: 5mm; column-fill: balance; overflow: hidden; }
  .foot { display: flex; align-items: center; gap: 2.5mm; margin: 0 6mm; font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 6.8pt; font-weight: 700; letter-spacing: 0.3em; text-transform: uppercase; color: #8a6d14; }
  .foot span { flex: 1; height: 0.3mm; background: ${GOLD}; }
  p { margin: 0; }
  ul, ol { padding-left: 4.5mm; }
  ol li, ul li { margin-bottom: 0.4mm; }
  ol li::marker { color: #8a6d14; font-weight: 700; }
  .vocab p { margin-bottom: 0.4mm; }
  .vocab b { color: #0f2a24; }
  .framing { font-style: italic; }
  .lyrics { flex: 1; min-height: 0; overflow: hidden; padding: 0 2mm; }
  .lyrics.two { column-count: 2; column-gap: 7mm; column-rule: 0.3mm solid #e9d28a; column-fill: auto; }
  .lyrics p { break-inside: avoid; }
  .lyrics .hd { font-family: 'Josefin Sans', Inter, Arial, sans-serif; font-size: 0.8em; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #8a6d14; margin-top: 1.2mm; }
  .lyrics .stanza { height: 0.9em; }
  .lyrics.gapped p { line-height: 1.75; }
  .lyrics .gap { white-space: nowrap; }
  .lyrics .blank { letter-spacing: 0.06em; }
  .lyrics .choice { border: 0.25mm solid #8a6d14; border-radius: 1mm; padding: 0 1mm; font-size: 0.9em; }
  .lyrics sup.n, .bank sup.n { font-size: 0.65em; font-weight: 700; color: #8a6d14; margin-right: 0.4mm; }
  .instructions { margin: 0 2mm 1.5mm; font-weight: 600; }
  .bank { display: flex; flex-wrap: wrap; gap: 0.8mm 4mm; border: 0.35mm solid #c9a227; border-radius: 1.5mm; padding: 1.5mm 3mm; margin: 0 2mm 2mm; }
`

function programmeFrame(dataFit: string, content: string): string {
  return `<div class="page" data-fit="${esc(dataFit)}"><div class="frame"><div class="inner">${DECO_CORNERS}${content}</div></div></div>`
}

/** Font size for the lyrics page by the rows in the fuller column: long songs get smaller type so they still fit one page. */
function lyricsFontPt(rowsPerColumn: number): number {
  if (rowsPerColumn <= 34) return 9.8
  if (rowsPerColumn <= 40) return 8.8
  if (rowsPerColumn <= 46) return 8
  if (rowsPerColumn <= 52) return 7.2
  return 6.6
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
      ? `<div class="bank" data-fit="The word bank">${buildWordBank(groups, sheet, seed).map((w) => `<span>${esc(w)}</span>`).join('')}</div>`
      : ''
  return { lines, instructions: sheet.instructions.trim() || defaultInstructions(sheet.answerMode), bank }
}

function lyricsPage(event: ClubEvent, song: PrintSong): string {
  const { lines, instructions, bank } = gappedLyrics(song)
  const gapped = Boolean(instructions)
  // Trim blank lines at either end; keep one blank line between stanzas.
  while (lines.length && lines[0].kind === 'blank') lines.shift()
  while (lines.length && lines[lines.length - 1].kind === 'blank') lines.pop()
  const shown = lines.filter((l, i) => !(l.kind === 'blank' && lines[i - 1]?.kind === 'blank'))
  const twoColumns = shown.length > 30
  // Gapped lines are taller (room to write) and the instructions and bank take space too.
  const rows = Math.ceil(shown.length / (twoColumns ? 2 : 1))
  const fontPt = lyricsFontPt(gapped ? Math.ceil(rows * 1.3) + (bank ? 4 : 0) : rows)
  const body = shown
    .map((l) => (l.kind === 'blank' ? '<p class="stanza"></p>' : l.kind === 'header' ? `<p class="hd">${l.html.trim()}</p>` : `<p>${l.html}</p>`))
    .join('')
  const intro = gapped ? `<p class="instructions" style="font-size:${fontPt}pt">${esc(instructions)}</p>${bank ? bank.replace('class="bank"', `class="bank" style="font-size:${fontPt}pt"`) : ''}` : ''
  const songQuestions = event.content.song.questions.filter((q) => q.trim())
  return programmeFrame(
    'The lyrics page',
    `<header class="band">${DECO_FAN}<p class="kicker">Avalon English Club · Song</p><h1>${esc(song.title || event.content.song.title || 'Song')}</h1>${
      song.artist ? `<p class="date">${esc(song.artist)}</p>` : ''
    }</header>
    ${DECO_DIVIDER}
    ${intro}
    <div class="lyrics${twoColumns ? ' two' : ''}${gapped ? ' gapped' : ''}" style="font-size:${fontPt}pt" data-fit="The song lyrics">${body}</div>
    ${songQuestions.length ? `<div class="card" style="margin-bottom:0"><h2>Let’s talk about the song</h2>${list(songQuestions)}</div>` : ''}`,
  )
}

/**
 * Page 1's two-column text, in points: the preview tries these in turn until the page fits
 * (normal content stays at the first; only very long content gets smaller type).
 */
export const PROGRAMME_FIT_STEPS = [8.5, 8, 7.5, 7] as const

/** The data-fit labels on page 1 that a smaller step can fix. */
export const PROGRAMME_PAGE1_FITS = ['The programme page', "The programme's two columns"]

export interface DocumentOptions {
  /** Page 1's two-column text size (one of PROGRAMME_FIT_STEPS). */
  programmeFlowPt?: number
}

/** The theme as the page title: long themes get smaller type so the header band stays compact. */
function themeTitlePt(theme: string): number {
  const n = theme.trim().length
  if (n <= 40) return 23
  if (n <= 70) return 19
  if (n <= 100) return 16.5
  return 15
}

export function programmeHtml(event: ClubEvent, ctx: PrintContext, opts: DocumentOptions = {}): string {
  const flowPt = opts.programmeFlowPt ?? PROGRAMME_FIT_STEPS[0]
  const c = event.content
  const rows = timeline(c)
  const sh = c.shadowing
  const situationTitles = c.topic.situations.map((s) => s.title).filter((t) => t.trim())

  const first = programmeFrame(
    'The programme page',
    `<header class="band">${DECO_FAN}<p class="kicker">Avalon English Club</p><h1 style="font-size:${themeTitlePt(event.theme)}pt">${esc(event.theme || 'Club session')}</h1><p class="date">${esc(longDate(event.eventDate))}</p></header>
    <div class="timeline">${rows
      .map((r) => `<div class="${r.id === 'networking' ? 'net' : ''}"><span class="t">${esc(r.start)}</span><span>${r.number !== null ? `${r.number}. ` : ''}${esc(r.title)}</span></div>`)
      .join('')}</div>
    ${DECO_DIVIDER}
    <div class="card shadow"><div>
      <h2>Shadowing ${esc(soundLabel(sh.phonemeId))}</h2>
      <p><span class="k">Words</span> ${esc(sh.words.map((w) => w.text).join(' · '))}</p>
      <p><span class="k">Minimal pairs</span> ${esc(sh.pairs.map((p) => `${p.a} – ${p.b}`).join(' · '))}</p>
      <p><span class="k">Tongue twister</span> <span class="twister">${esc(sh.twister)}</span></p></div>
      <div class="qr">${ctx.practiceQr}<p>Practise at home</p></div></div>
    <div class="flow" style="font-size:${flowPt}pt" data-fit="The programme's two columns">
      <div class="card vocab"><h2>Words and phrases</h2>${c.topic.vocab.map((v) => `<p><b>${esc(v.term)}</b> – ${esc(v.meaning)}</p>`).join('')}</div>
      <div class="card"><h2>Situations</h2>${situationTitles.length ? `<ol>${situationTitles.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p class="empty">—</p>'}</div>
      <div class="card"><h2>Let’s talk</h2>${questions(c.conversation.questions.slice(0, PROGRAMME_QUESTIONS_MAX), false)}</div>
      <div class="card"><h2>Panel discussion</h2><p class="framing">${esc(c.panel.framing)}</p></div>
    </div>
    ${DECO_FOOT}`,
  )
  const body = ctx.song ? first + lyricsPage(event, ctx.song) : first
  return doc(`Programme – ${event.eventDate} – ${event.theme}`, PROGRAMME_CSS, body)
}

/** Pages the programme prints on: one, plus the lyrics page when the song's lyrics are loaded. */
export function programmePageCount(ctx: Pick<PrintContext, 'song'>): number {
  return ctx.song ? 2 : 1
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

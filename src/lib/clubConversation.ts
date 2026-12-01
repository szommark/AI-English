import { CLUB_LIMITS, clip, isClubConversationId, sanitizeLevel, sanitizeLines, sanitizeRole, type DialogueLine, type RoleSide } from './clubEvents.js'
import type { Scenario, VoiceGender } from './types.js'

/**
 * A new conversation from a club event (club_conversations, id `club-…`) as a Scenario, so the
 * existing rehearsal screen and chat flow play it: the learner is Role A ("You"), the AI Role B.
 * Shared by the client resolver (src/lib/scenarioResolver.ts) and the server one
 * (api/_lib/scenarioResolver.ts). The system prompt is only ever built on the server.
 */

/** The published columns a signed-in user may read (RLS: published_at is not null). */
export const CLUB_CONVERSATION_COLUMNS = 'id, title, level, voice_gender, role_a, role_b, lines, photo_path, published_at'

export interface ClubConversationRecord {
  id: string
  title: string
  level: string
  voice_gender: VoiceGender
  role_a: unknown
  role_b: unknown
  lines: unknown
  photo_path: string | null
  published_at: string | null
}

export interface ClubConversationParts {
  title: string
  level: string
  a: RoleSide
  b: RoleSide
  lines: DialogueLine[]
}

export function clubConversationParts(row: ClubConversationRecord): ClubConversationParts {
  return {
    title: clip(row.title, CLUB_LIMITS.title) || 'Club conversation',
    level: sanitizeLevel(row.level) ?? 'B1',
    a: sanitizeRole(row.role_a),
    b: sanitizeRole(row.role_b),
    lines: sanitizeLines(row.lines),
  }
}

/** "Tom, the busy neighbour" (or the persona alone), used as the AI's label in transcripts. */
export function partnerLabel(b: RoleSide): string {
  const persona = b.persona.replace(/^the\s+/i, '').trim()
  if (b.name && persona) return `${b.name}, the ${persona.toLowerCase()}`
  return b.name || persona || 'your partner'
}

export function clubConversationScenario(row: ClubConversationRecord, opts: { systemPrompt?: string; photoUrl?: string } = {}): Scenario | undefined {
  if (!isClubConversationId(row.id)) return undefined
  const p = clubConversationParts(row)
  const speaker = p.b.name || 'Partner'
  return {
    id: row.id,
    title: p.title,
    // No Hungarian title: the English one (withGloss then shows it once, without empty brackets).
    titleHu: p.title,
    description: [p.a.situation, p.a.goal].filter(Boolean).join(' '),
    aiRole: partnerLabel(p.b),
    setting: p.b.situation,
    systemPrompt: opts.systemPrompt ?? '',
    rehearsalPhrases: p.a.phrases.filter(Boolean).map((en) => ({ en, hu: '' })),
    rehearsalScript: p.lines.map((l) => ({ speaker: l.role === 'A' ? 'You' : speaker, line: l.text, lineHu: '' })),
    voiceGender: row.voice_gender === 'male' ? 'male' : 'female',
    ...(opts.photoUrl ? { photoUrl: opts.photoUrl } : {}),
    club: true,
  }
}

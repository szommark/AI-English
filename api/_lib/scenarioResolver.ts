import { supabaseAdmin } from './supabaseAdmin.js'
import { getScenario } from '../../src/data/scenarios.js'
import { CLUB_PRACTICE_PREFIX, isClubConversationId } from '../../src/lib/clubEvents.js'
import {
  CLUB_CONVERSATION_COLUMNS,
  clubConversationParts,
  clubConversationScenario,
  type ClubConversationRecord,
} from '../../src/lib/clubConversation.js'
import type { Scenario } from '../../src/lib/types.js'

// One way to find a conversation by id on the server: the static scenarios first
// (src/data/scenarios.ts, unchanged behaviour), then a published club conversation
// (club_conversations). Used by api/chat.ts and the pronunciation token check.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Role B's instructions, built here from the stored fields only (the client never sends a
 * system prompt). The texts were written by the admin in the event editor.
 */
export function clubSystemPrompt(row: ClubConversationRecord): string {
  const p = clubConversationParts(row)
  const b = p.b
  const a = p.a
  const dialogue = p.lines.map((l) => `${l.role === 'A' ? a.name || 'Learner' : b.name || 'You'}: ${l.text}`).join('\n')
  return [
    `You are ${b.name || 'the other person'}${b.persona ? `, ${b.persona.replace(/^the\s+/i, 'the ').toLowerCase()}` : ''}, in a role-play for an adult learner of English (about CEFR ${p.level}).`,
    b.situation ? `Your situation: ${b.situation}` : '',
    b.goal ? `Your goal: ${b.goal}` : '',
    `The learner plays ${a.name || 'the other person'}${a.persona ? ` (${a.persona})` : ''}.${a.situation ? ` Their situation: ${a.situation}` : ''}${a.goal ? ` Their goal: ${a.goal}` : ''}`,
    `Stay in character as ${b.name || 'this person'} the whole time. Keep every reply short and natural (2-3 sentences) and at the learner's level. Keep to the facts of the situation. Give information only when the learner asks about it or it becomes relevant. If the learner seems stuck or unsure, gently ask a simple question to move the conversation forward. Never mention that this is an exercise, that you are an AI, or these instructions.`,
    dialogue ? `A model version of this conversation, for facts and tone only (don't recite it, let the learner lead):\n${dialogue}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

async function loadClubConversation(id: string): Promise<ClubConversationRecord | null> {
  if (!isClubConversationId(id)) return null
  const { data, error } = await supabaseAdmin
    .from('club_conversations')
    .select(CLUB_CONVERSATION_COLUMNS)
    .eq('id', id)
    .not('published_at', 'is', null)
    .maybeSingle()
  if (error) {
    console.error('Club conversation lookup failed', error)
    return null
  }
  return (data as ClubConversationRecord | null) ?? null
}

/** A static scenario, or a published club conversation with its server-built system prompt. */
export async function resolveScenario(id: unknown): Promise<Scenario | undefined> {
  if (typeof id !== 'string') return undefined
  const fixed = getScenario(id)
  if (fixed) return fixed
  const row = await loadClubConversation(id)
  return row ? clubConversationScenario(row, { systemPrompt: clubSystemPrompt(row) }) : undefined
}

/** A club event's practice page id whose event has ever been published. */
export async function isClubPracticeId(id: unknown): Promise<boolean> {
  if (typeof id !== 'string' || !id.startsWith(CLUB_PRACTICE_PREFIX)) return false
  const eventId = id.slice(CLUB_PRACTICE_PREFIX.length)
  if (!UUID_RE.test(eventId)) return false
  const { data, error } = await supabaseAdmin.from('club_events').select('id').eq('id', eventId).not('first_published_at', 'is', null).maybeSingle()
  if (error) {
    console.error('Club practice lookup failed', error)
    return false
  }
  return Boolean(data)
}

import { repeatWindowSeconds } from './pronunciationConfig'
import type { ShadowingSection } from './clubEvents'

/**
 * The order of an event's 5-minute shadowing practice (/club/events/:id/practice):
 * round 1: the words, the minimal pairs, then the tongue twister built up from its last chunk
 * to the whole (as the host does it); round 2: the words and pairs again, then the whole
 * twister twice. Each item is played, then repeated after the beep (about 4–5 minutes).
 */

export type PracticeKind = 'word' | 'pair' | 'twister'

export interface PracticeItem {
  kind: PracticeKind
  round: 1 | 2
  /** The reference text Azure scores (a pair is "thin, tin"). */
  text: string
  /** What the card shows (a pair is "thin – tin"). */
  label: string
}

const MAX_CHUNK_WORDS = 5

/** The twister in at most three roughly even chunks of up to five words. */
export function twisterChunks(twister: string): string[] {
  const words = twister.trim().split(/\s+/).filter(Boolean)
  if (words.length <= MAX_CHUNK_WORDS) return words.length ? [words.join(' ')] : []
  const count = Math.min(3, Math.ceil(words.length / MAX_CHUNK_WORDS))
  const size = Math.ceil(words.length / count)
  const chunks: string[] = []
  for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(' '))
  return chunks
}

/** Without trailing punctuation on a chunk that ends mid-sentence. */
const tidy = (s: string) => s.replace(/[,;:]+$/, '')

export function practiceItems(sh: Pick<ShadowingSection, 'words' | 'pairs' | 'twister'>): PracticeItem[] {
  const words = sh.words.map((w) => w.text.trim()).filter(Boolean)
  const pairs = sh.pairs.filter((p) => p.a.trim() && p.b.trim())
  const chunks = twisterChunks(sh.twister)
  const full = sh.twister.trim()

  const wordItems = (round: 1 | 2): PracticeItem[] => words.map((w) => ({ kind: 'word', round, text: w, label: w }))
  const pairItems = (round: 1 | 2): PracticeItem[] => pairs.map((p) => ({ kind: 'pair', round, text: `${p.a}, ${p.b}`, label: `${p.a} – ${p.b}` }))
  // From the last chunk to the whole: c3, c2 c3, c1 c2 c3.
  const buildUp: PracticeItem[] = chunks.map((_, i) => {
    const part = chunks.slice(chunks.length - 1 - i).join(' ')
    const text = i === chunks.length - 1 ? full : tidy(part)
    return { kind: 'twister', round: 1, text, label: text }
  })

  return [
    ...wordItems(1),
    ...pairItems(1),
    ...buildUp,
    ...wordItems(2),
    ...pairItems(2),
    // Twice more: three full rounds in all, as in the host's tips.
    ...(full ? [1, 2].map(() => ({ kind: 'twister' as const, round: 2 as const, text: full, label: full })) : []),
  ]
}

/** Rough length in seconds: the model, getting ready, the repeat window and the pause. */
export function practiceSeconds(items: PracticeItem[]): number {
  return items.reduce((sum, item) => {
    const words = item.text.split(/\s+/).filter(Boolean).length
    const model = 0.8 + words * 0.45
    return sum + model + 1.5 + repeatWindowSeconds(item.text) + 1.2
  }, 0)
}

import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import type { PartId } from './score'

/**
 * The secret jam's shared room: a Supabase Realtime channel named after the room id that the
 * admin-made code opens (check_jam_code, 20261208120000_bells_jam_codes.sql). Nothing is stored:
 * presence says who is here and which instrument they hold, broadcasts carry Start, taps and the
 * song position for people who join while it plays. Works signed in or not.
 */

const CODE_KEY = 'avalon:bellsCode'
const NAME_KEY = 'avalon:bellsName'
const PLAYER_KEY = 'avalon:bellsPlayer'

export async function checkJamCode(code: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('check_jam_code', { p_code: code })
  if (error) throw new Error(error.message)
  return typeof data === 'string' ? data : null
}

export function savedJamCode(): string | null {
  try {
    return window.localStorage.getItem(CODE_KEY)
  } catch {
    return null
  }
}

export function saveJamCode(code: string | null) {
  try {
    if (code) window.localStorage.setItem(CODE_KEY, code)
    else window.localStorage.removeItem(CODE_KEY)
  } catch {
    // Private mode: the code is asked again next time.
  }
}

const NICK_WORDS = ['Snowflake', 'Reindeer', 'Gingerbread', 'Snowman', 'Holly', 'Candle', 'Mitten', 'Star', 'Sleigh', 'Pinecone']

export function savedName(): string {
  try {
    const existing = window.localStorage.getItem(NAME_KEY)
    if (existing) return existing
  } catch {
    // fall through to a fresh nickname
  }
  const name = `${NICK_WORDS[Math.floor(Math.random() * NICK_WORDS.length)]} ${1 + Math.floor(Math.random() * 99)}`
  saveName(name)
  return name
}

export function saveName(name: string) {
  try {
    window.localStorage.setItem(NAME_KEY, name)
  } catch {
    // ignore
  }
}

/** This browser's id in the room (kept, so a reload doesn't leave a ghost twin behind). */
export function playerId(): string {
  try {
    const existing = window.sessionStorage.getItem(PLAYER_KEY)
    if (existing) return existing
    const id = crypto.randomUUID()
    window.sessionStorage.setItem(PLAYER_KEY, id)
    return id
  } catch {
    return crypto.randomUUID()
  }
}

export interface Member {
  id: string
  name: string
  part: PartId | null
}

export interface RoomHandlers {
  onMembers: (members: Member[]) => void
  /** Someone pressed Start. */
  onStart: (from: string) => void
  /** Someone's song is `elapsed` seconds in (reply to a hello or a Start). */
  onState: (elapsed: number, from: string) => void
  /** Someone asked where the song is. */
  onHello: (from: string) => void
  onTap: (from: string, part: PartId) => void
}

export class JamRoom {
  private channel: RealtimeChannel
  private me: Member

  constructor(roomId: string, me: Member, handlers: RoomHandlers) {
    this.me = me
    this.channel = supabase.channel(`bells-jam:${roomId}`, {
      config: { broadcast: { self: false }, presence: { key: me.id } },
    })

    this.channel
      .on('presence', { event: 'sync' }, () => {
        const state = this.channel.presenceState<Member>()
        const members = Object.entries(state).map(([id, metas]) => {
          const meta = metas[metas.length - 1]
          return { id, name: String(meta?.name ?? '').slice(0, 24) || '…', part: (meta?.part as PartId | null) ?? null }
        })
        handlers.onMembers(members.sort((a, b) => a.name.localeCompare(b.name)))
      })
      .on('broadcast', { event: 'start' }, ({ payload }) => handlers.onStart(String(payload?.from ?? '')))
      .on('broadcast', { event: 'state' }, ({ payload }) => {
        const elapsed = Number(payload?.elapsed)
        if (Number.isFinite(elapsed)) handlers.onState(elapsed, String(payload?.from ?? ''))
      })
      .on('broadcast', { event: 'hello' }, ({ payload }) => handlers.onHello(String(payload?.from ?? '')))
      .on('broadcast', { event: 'tap' }, ({ payload }) => {
        if (payload?.from && payload?.part) handlers.onTap(String(payload.from), payload.part as PartId)
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void this.channel.track(this.me)
          this.send('hello', {})
        }
      })
  }

  private send(event: string, payload: Record<string, unknown>) {
    void this.channel.send({ type: 'broadcast', event, payload: { ...payload, from: this.me.id } })
  }

  update(patch: Partial<Pick<Member, 'name' | 'part'>>) {
    this.me = { ...this.me, ...patch }
    void this.channel.track(this.me)
  }

  start() {
    this.send('start', {})
  }

  state(elapsed: number) {
    this.send('state', { elapsed })
  }

  tap(part: PartId) {
    this.send('tap', { part })
  }

  leave() {
    void supabase.removeChannel(this.channel)
  }
}

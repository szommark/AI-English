import { useEffect, useState, useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { getScenario } from '../data/scenarios'
import { isClubConversationId } from './clubEvents'
import { CLUB_CONVERSATION_COLUMNS, clubConversationScenario, type ClubConversationRecord } from './clubConversation'
import type { Scenario } from './types'

/** Club conversation pictures live in the mini courses' public bucket (IMAGE_BUCKET in src/lib/courses.ts). */
const IMAGE_BUCKET = 'course-images'

/**
 * One way to find a conversation by id in the browser: the static scenarios first (unchanged
 * behaviour), then a published club conversation (club_conversations, readable by signed-in
 * users through RLS). Loaded club conversations are cached, and synchronous callers (the
 * breadcrumb trail, history labels, voice choice) read the cache and re-render when it fills.
 * The server has its own resolver (api/_lib/scenarioResolver.ts), which also builds the
 * system prompt.
 */

/** null: looked up, not found (or not published). */
const cache = new Map<string, Scenario | null>()
const pending = new Map<string, Promise<Scenario | null>>()
let version = 0
const listeners = new Set<() => void>()

function bump() {
  version++
  listeners.forEach((l) => l())
}

/** Synchronous: a static scenario, or a club conversation that has already been loaded. */
export function getScenarioCached(id: string | null | undefined): Scenario | undefined {
  if (!id) return undefined
  return getScenario(id) ?? cache.get(id) ?? undefined
}

export function loadScenario(id: string): Promise<Scenario | null> {
  const fixed = getScenario(id)
  if (fixed) return Promise.resolve(fixed)
  if (!isClubConversationId(id)) return Promise.resolve(null)
  if (cache.has(id)) return Promise.resolve(cache.get(id) ?? null)
  const inFlight = pending.get(id)
  if (inFlight) return inFlight
  const request = (async () => {
    const { data, error } = await supabase.from('club_conversations').select(CLUB_CONVERSATION_COLUMNS).eq('id', id).maybeSingle()
    if (error) throw error
    const row = data as ClubConversationRecord | null
    const scenario = row
      ? (clubConversationScenario(row, {
          photoUrl: row.photo_path ? supabase.storage.from(IMAGE_BUCKET).getPublicUrl(row.photo_path).data.publicUrl : undefined,
        }) ?? null)
      : null
    cache.set(id, scenario)
    bump()
    return scenario
  })().finally(() => pending.delete(id))
  pending.set(id, request)
  return request
}

/**
 * Every published club conversation, newest first (the hub's "Club situations" category).
 * RLS lets signed-in users read only published ones; they also fill the cache.
 */
export async function listClubScenarios(): Promise<Scenario[]> {
  const { data, error } = await supabase
    .from('club_conversations')
    .select(CLUB_CONVERSATION_COLUMNS)
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .limit(200)
  if (error) throw error
  const list = ((data ?? []) as ClubConversationRecord[]).flatMap((row) => {
    const scenario = clubConversationScenario(row, {
      photoUrl: row.photo_path ? supabase.storage.from(IMAGE_BUCKET).getPublicUrl(row.photo_path).data.publicUrl : undefined,
    })
    if (scenario) cache.set(row.id, scenario)
    return scenario ? [scenario] : []
  })
  bump()
  return list
}

/** Loads several (e.g. the club conversations in a history list); errors are ignored. */
export function preloadScenarios(ids: (string | null | undefined)[]): void {
  for (const id of new Set(ids)) {
    if (id && isClubConversationId(id) && !cache.has(id)) loadScenario(id).catch(() => {})
  }
}

/** Re-renders when a club conversation arrives in the cache. */
export function useScenarioCacheVersion(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => version,
  )
}

export type ScenarioState = { status: 'loading' } | { status: 'ready'; scenario: Scenario } | { status: 'missing' } | { status: 'error' }

/** The scenario for a route param: ready at once for a static one, loaded for a club one. */
export function useScenario(id: string | undefined): ScenarioState {
  const initial = getScenarioCached(id)
  const [state, setState] = useState<ScenarioState>(() =>
    initial ? { status: 'ready', scenario: initial } : id && isClubConversationId(id) && !cache.has(id) ? { status: 'loading' } : { status: 'missing' },
  )
  useEffect(() => {
    if (!id) {
      setState({ status: 'missing' })
      return
    }
    const known = getScenarioCached(id)
    if (known) {
      setState({ status: 'ready', scenario: known })
      return
    }
    if (!isClubConversationId(id)) {
      setState({ status: 'missing' })
      return
    }
    let alive = true
    setState({ status: 'loading' })
    loadScenario(id)
      .then((s) => alive && setState(s ? { status: 'ready', scenario: s } : { status: 'missing' }))
      .catch(() => alive && setState({ status: 'error' }))
    return () => {
      alive = false
    }
  }, [id])
  return state
}

/** A scenario's picture: the static photo, or a club conversation's own (null: none). */
export function scenarioPhoto(scenario: Scenario, staticPhotos: Record<string, string>): string | null {
  return staticPhotos[scenario.id] ?? scenario.photoUrl ?? null
}

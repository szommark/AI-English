import { supabase } from './supabase'
import type { ClubEvent, ClubEventSummary, PublishProblem, SongProblem } from './clubEvents'

// Client for the club event editor's actions on api/teacher-tools.ts (admins only).

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export class ClubEventsError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly problems: PublishProblem[] = [],
  ) {
    super(code)
  }
}

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = { ...(await authHeader()), ...(init.body ? { 'Content-Type': 'application/json' } : {}) }
  const res = await fetch(url, { ...init, headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ClubEventsError(
      res.status,
      typeof body.error === 'string' ? body.error : 'request_failed',
      Array.isArray(body.problems) ? body.problems : [],
    )
  }
  return res.json() as Promise<T>
}

export interface LoadedEvent {
  event: ClubEvent
  songProblem: SongProblem
}

const base = '/api/teacher-tools?action='

export async function listClubEvents(archived = false): Promise<ClubEventSummary[]> {
  const body = await request<{ events: ClubEventSummary[] }>(`${base}club-events${archived ? '&archived=1' : ''}`)
  return body.events
}

export function fetchClubEvent(id: string): Promise<LoadedEvent> {
  return request(`${base}club-events&id=${encodeURIComponent(id)}`)
}

export function createClubEvent(input: { eventDate: string; theme: string; level: string; expectedParticipants: number }): Promise<LoadedEvent> {
  return request(`${base}club-events`, { method: 'POST', body: JSON.stringify(input) })
}

export function saveClubEvent(event: ClubEvent): Promise<LoadedEvent> {
  const { eventDate, theme, level, expectedParticipants, content, updatedAt } = event
  return request(`${base}club-events&id=${encodeURIComponent(event.id)}`, {
    method: 'PUT',
    body: JSON.stringify({ eventDate, theme, level, expectedParticipants, content, updatedAt }),
  })
}

export async function deleteClubEvent(id: string): Promise<'deleted' | 'archived'> {
  const body = await request<{ result: 'deleted' | 'archived' }>(`${base}club-events&id=${encodeURIComponent(id)}`, { method: 'DELETE' })
  return body.result
}

export function duplicateClubEvent(id: string): Promise<LoadedEvent> {
  return request(`${base}club-event-duplicate&id=${encodeURIComponent(id)}`, { method: 'POST' })
}

export function restoreClubEvent(id: string): Promise<LoadedEvent> {
  return request(`${base}club-event-restore&id=${encodeURIComponent(id)}`, { method: 'POST' })
}

export function setClubEventPublished(id: string, publish: boolean): Promise<LoadedEvent> {
  return request(`${base}club-event-publish&id=${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ publish }) })
}

// --- New conversation pictures (the mini courses' image creator, course-images bucket) ---------

export function clubPhotoUrl(path: string): string {
  return supabase.storage.from('course-images').getPublicUrl(path).data.publicUrl
}

export interface PhotoResult {
  photoPath: string
  photoPrompt: string
}

export function makeClubPhoto(conversationId: string, prompt: string): Promise<PhotoResult> {
  return request(`${base}club-conversation-photo&id=${encodeURIComponent(conversationId)}`, { method: 'POST', body: JSON.stringify({ mode: 'ai', prompt }) })
}

/** The admin's own picture: resized in the browser to at most 1280 px, sent as JPEG. */
export async function uploadClubPhoto(conversationId: string, file: File): Promise<PhotoResult> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const data = canvas.toDataURL('image/jpeg', 0.85)
  return request(`${base}club-conversation-photo&id=${encodeURIComponent(conversationId)}`, {
    method: 'POST',
    body: JSON.stringify({ mode: 'upload', type: 'image/jpeg', data }),
  })
}

export function removeClubPhoto(conversationId: string): Promise<PhotoResult> {
  return request(`${base}club-conversation-photo&id=${encodeURIComponent(conversationId)}`, { method: 'DELETE' })
}

export type DraftSection = 'shadowing' | 'opening' | 'topicWork' | 'situation' | 'conversation' | 'panel' | 'song'

export async function draftClubSection<T>(input: {
  section: DraftSection
  theme: string
  level: string
  participants: number
  current: unknown
  others?: string[]
  fillGaps?: boolean
}): Promise<T> {
  const body = await request<{ draft: T }>(`${base}club-event-draft`, { method: 'POST', body: JSON.stringify(input) })
  return body.draft
}

/** Plain-English message for an API error code. */
export function clubErrorMessage(err: unknown): string {
  if (!(err instanceof ClubEventsError)) return 'Something went wrong. Check your connection and try again.'
  switch (err.code) {
    case 'stale':
      return 'This event was changed somewhere else since you opened it. Reload the page to get the latest version (copy anything you want to keep first).'
    case 'daily_limit':
      return 'Today’s AI drafts are used up. Try again tomorrow.'
    case 'draft_failed':
      return 'The AI draft failed. Your content was not changed. Try again, or pick another model in Admin › Tutor Bot personas.'
    case 'theme_required':
      return 'Set the theme first.'
    case 'pick_sound':
      return 'Pick a target sound first.'
    case 'pick_song':
      return 'Pick a song first.'
    case 'locked':
      return 'This conversation is published and locked.'
    case 'conversation_in_use':
      return 'One of the new conversations belongs to another event. Remove it and create a new one.'
    case 'published_incomplete':
      return 'A published event must stay complete. Fix the items below, or unpublish it first.'
    case 'not_ready':
      return 'The event can’t be published yet. Fix the items below.'
    case 'image_failed':
      return 'The picture couldn’t be made. Try again, change the description, or upload your own.'
    case 'bad_image':
      return 'That file isn’t a usable picture (JPEG, PNG or WebP, at most 3 MB).'
    case 'save_first':
      return 'Save the event first, then add the picture.'
    case 'Forbidden':
      return 'Only admins can use the club event editor.'
    default:
      return `Request failed (${err.status}).`
  }
}

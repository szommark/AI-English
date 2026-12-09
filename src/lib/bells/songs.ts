import { supabase } from '../supabase'
import { buildChartScore, meterInfo, type Meter } from './chart'
import { BUILTIN_PLAN, type SongPlan } from './engine'

/**
 * The jam's song menu: the built-in carol (synthesised, always first) and the YouTube songs the
 * admin added (jam_songs, read through list_jam_songs with the room's code —
 * 20261209120000_bells_jam_songs.sql).
 */

export const BUILTIN_SONG_ID = 'builtin'

export interface VideoSong {
  id: string
  title: string
  artist: string
  youtubeId: string
  meter: Meter
  bpm: number
  /** Seconds into the video where bar 1 begins. */
  firstBeat: number
  key: string
  chords: string
}

interface SongRow {
  id: string
  title: string
  artist: string
  youtube_id: string
  meter: Meter
  bpm: number | string
  first_beat: number | string
  key_name: string
  chords: string
}

export async function listJamSongs(code: string): Promise<VideoSong[]> {
  const { data, error } = await supabase.rpc('list_jam_songs', { p_code: code })
  if (error) throw new Error(error.message)
  return ((data ?? []) as SongRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    artist: row.artist,
    youtubeId: row.youtube_id,
    meter: row.meter,
    bpm: Number(row.bpm),
    firstBeat: Number(row.first_beat),
    key: row.key_name,
    chords: row.chords,
  }))
}

/** The plan for a video song of `seconds` length (a long guess until the video says). */
export function videoPlan(song: VideoSong, seconds = 600): SongPlan {
  const { ticksPerBar, secondsPerTick } = meterInfo(song.meter, song.bpm)
  const barSeconds = ticksPerBar * secondsPerTick
  const bars = Math.max(1, Math.ceil((seconds - song.firstBeat) / barSeconds))
  return {
    score: buildChartScore(song, bars),
    secondsPerBeat: secondsPerTick,
    offset: song.firstBeat,
    holdSeconds: barSeconds + 0.15,
    length: Infinity,
  }
}

export { BUILTIN_PLAN }

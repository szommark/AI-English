import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Sparkles, Trash2 } from 'lucide-react'
import { CLUB_PHOTO_PROMPT_MAX, type NewSituation } from '../../lib/clubEvents'
import { clubErrorMessage, clubPhotoUrl, makeClubPhoto, removeClubPhoto, uploadClubPhoto } from '../../lib/clubEventsApi'
import { buttonClass, inputClass } from './fields'

/**
 * A new conversation's picture on the rehearsal screen, from the mini courses' image creator
 * (or the admin's own upload). Role B is shown; there are no speech bubbles on it, so no mouth
 * anchor is needed. The event is saved first, so the conversation exists on the server.
 */
export default function ConversationPhoto({
  situation,
  ensureSaved,
  onPhotoPath,
}: {
  situation: NewSituation
  ensureSaved: () => Promise<boolean>
  onPhotoPath: (path: string) => void
}) {
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState<'ai' | 'upload' | 'remove' | null>(null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const gender = situation.voiceGender === 'male' ? 'a man' : 'a woman'
  const placeholder = `Friendly portrait of ${gender}${situation.b.persona ? `, ${situation.b.persona.replace(/^the\s+/i, '').toLowerCase()}` : ''}, upper body…`

  async function run(kind: 'ai' | 'upload' | 'remove', fn: () => Promise<{ photoPath: string }>) {
    setError('')
    setBusy(kind)
    try {
      if (!(await ensureSaved())) {
        setError('Save the event first (fix the save error above), then add the picture.')
        return
      }
      onPhotoPath((await fn()).photoPath)
    } catch (err) {
      setError(clubErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-xs font-medium text-slate-600">Picture on the platform <span className="font-normal text-slate-400">(optional · shows Role B; not printed)</span></p>
      <div className="flex flex-wrap items-start gap-3">
        {situation.photoPath ? (
          <img src={clubPhotoUrl(situation.photoPath)} alt={situation.title} className="h-24 w-36 rounded-lg border border-slate-200 object-cover" />
        ) : (
          <div className="flex h-24 w-36 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400">No picture</div>
        )}
        <div className="min-w-[14rem] flex-1 space-y-2">
          <input value={prompt} maxLength={CLUB_PHOTO_PROMPT_MAX} placeholder={placeholder} onChange={(e) => setPrompt(e.target.value)} className={inputClass} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} disabled={busy !== null} onClick={() => run('ai', () => makeClubPhoto(situation.conversationId, prompt))}>
              {busy === 'ai' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-indigo-500" />}
              {busy === 'ai' ? 'Making it… (up to a minute)' : situation.photoPath ? 'New AI picture' : 'Make an AI picture'}
            </button>
            <button type="button" className={buttonClass} disabled={busy !== null} onClick={() => fileRef.current?.click()}>
              {busy === 'upload' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Upload
            </button>
            {situation.photoPath && (
              <button type="button" className={buttonClass} disabled={busy !== null} onClick={() => run('remove', () => removeClubPhoto(situation.conversationId))}>
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) run('upload', () => uploadClubPhoto(situation.conversationId, file))
              }}
            />
          </div>
          <p className="text-[11px] text-slate-400">Empty description: one is made from Role B’s card. Saves the event first.</p>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

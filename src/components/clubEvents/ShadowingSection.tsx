import { useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import { phonemes, type PhonemeCategory } from '../../data/phonemes'
import { CLUB_LIMITS, soundBankItems, type ItemSource, type ShadowingSection as Section } from '../../lib/clubEvents'
import { Field, LinesField, buttonClass, inputClass } from './fields'

const CATEGORY_LABEL: Record<PhonemeCategory, string> = {
  consonant: 'Consonants',
  monophthong: 'Vowels',
  diphthong: 'Diphthongs',
}

const SOURCE_LABEL: Record<ItemSource, string> = { bank: 'Sound Bank', ai: 'AI', manual: 'Yours' }

/** When a sound is picked for an empty section: a few Sound Bank items, leaving room for theme words. */
const BANK_WORDS_ON_PICK = 4
const BANK_PAIRS_ON_PICK = 3

function SourceBadge({ source }: { source: ItemSource }) {
  return <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">{SOURCE_LABEL[source]}</span>
}

function CheckBadge({ onConfirm }: { onConfirm: () => void }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
      Check pronunciation
      <button type="button" onClick={onConfirm} className="inline-flex items-center gap-0.5 rounded-full bg-amber-600 px-1.5 text-white hover:bg-amber-700">
        <Check className="h-3 w-3" /> OK
      </button>
    </span>
  )
}

export default function ShadowingSection({ value, onChange }: { value: Section; onChange: (next: Section) => void }) {
  const [newWord, setNewWord] = useState('')
  const [newPair, setNewPair] = useState({ a: '', b: '' })
  const bank = value.phonemeId ? soundBankItems(value.phonemeId) : { words: [], pairs: [] }
  const usedWords = new Set(value.words.map((w) => w.text.toLowerCase()))
  const usedPairs = new Set(value.pairs.map((p) => `${p.a.toLowerCase()}|${p.b.toLowerCase()}`))
  const freeBankWords = bank.words.filter((w) => !usedWords.has(w.toLowerCase()))
  const freeBankPairs = bank.pairs.filter(([a, b]) => !usedPairs.has(`${a.toLowerCase()}|${b.toLowerCase()}`))
  const twisterWords = value.twister.trim().split(/\s+/).filter(Boolean).length
  const groups = (['consonant', 'monophthong', 'diphthong'] as PhonemeCategory[]).map((c) => ({
    category: c,
    items: phonemes.filter((p) => p.category === c),
  }))

  function pickSound(phonemeId: string) {
    if (!value.words.length && !value.pairs.length) {
      const items = soundBankItems(phonemeId)
      onChange({
        ...value,
        phonemeId,
        words: items.words.slice(0, BANK_WORDS_ON_PICK).map((text) => ({ text, source: 'bank', confirmed: true })),
        pairs: items.pairs.slice(0, BANK_PAIRS_ON_PICK).map(([a, b]) => ({ a, b, source: 'bank', confirmed: true })),
      })
      return
    }
    onChange({ ...value, phonemeId })
  }

  function addWord(text: string, source: ItemSource) {
    const t = text.trim()
    if (!t || usedWords.has(t.toLowerCase()) || value.words.length >= CLUB_LIMITS.wordsMax) return
    onChange({ ...value, words: [...value.words, { text: t, source, confirmed: true }] })
  }

  function addPair(a: string, b: string, source: ItemSource) {
    if (!a.trim() || !b.trim() || value.pairs.length >= CLUB_LIMITS.pairsMax) return
    onChange({ ...value, pairs: [...value.pairs, { a: a.trim(), b: b.trim(), source, confirmed: true }] })
  }

  return (
    <div className="space-y-5">
      <Field label="Target sound" hint="From the Sound Bank. Picking a sound for an empty section fills in a few of its words and pairs.">
        <select value={value.phonemeId} onChange={(e) => pickSound(e.target.value)} className={`${inputClass} max-w-sm`}>
          <option value="">Choose a sound…</option>
          {groups.map((g) => (
            <optgroup key={g.category} label={CATEGORY_LABEL[g.category]}>
              {g.items.map((p) => (
                <option key={p.id} value={p.id}>
                  /{p.ipaSymbol}/ as in {p.exampleWords.map((w) => w.word).slice(0, 2).join(', ')}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-slate-700">Words</h3>
          <span className={`text-xs ${value.words.length < CLUB_LIMITS.wordsMin ? 'text-amber-700' : 'text-slate-400'}`}>
            {value.words.length} ({CLUB_LIMITS.wordsMin}–{CLUB_LIMITS.wordsMax} needed)
          </span>
        </div>
        <ul className="space-y-1.5">
          {value.words.map((w, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                value={w.text}
                maxLength={CLUB_LIMITS.word}
                onChange={(e) => onChange({ ...value, words: value.words.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })}
                className={`${inputClass} max-w-[14rem]`}
              />
              <SourceBadge source={w.source} />
              {!w.confirmed && (
                <CheckBadge onConfirm={() => onChange({ ...value, words: value.words.map((x, j) => (j === i ? { ...x, confirmed: true } : x)) })} />
              )}
              <button type="button" onClick={() => onChange({ ...value, words: value.words.filter((_, j) => j !== i) })} className="rounded p-1 text-slate-400 hover:text-slate-700" aria-label="Remove word">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={newWord}
            maxLength={CLUB_LIMITS.word}
            placeholder="Add a word"
            onChange={(e) => setNewWord(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addWord(newWord, 'manual')
                setNewWord('')
              }
            }}
            className={`${inputClass} max-w-[14rem]`}
          />
          <button type="button" className={buttonClass} disabled={!newWord.trim() || value.words.length >= CLUB_LIMITS.wordsMax} onClick={() => (addWord(newWord, 'manual'), setNewWord(''))}>
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
        {freeBankWords.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            Sound Bank:
            {freeBankWords.map((w) => (
              <button key={w} type="button" disabled={value.words.length >= CLUB_LIMITS.wordsMax} onClick={() => addWord(w, 'bank')} className="rounded-full border border-slate-300 px-2 py-0.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                + {w}
              </button>
            ))}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-slate-700">Minimal pairs</h3>
          <span className={`text-xs ${value.pairs.length < CLUB_LIMITS.pairsMin ? 'text-amber-700' : 'text-slate-400'}`}>
            {value.pairs.length} (at least {CLUB_LIMITS.pairsMin})
          </span>
        </div>
        <ul className="space-y-1.5">
          {value.pairs.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <input
                value={p.a}
                maxLength={CLUB_LIMITS.word}
                onChange={(e) => onChange({ ...value, pairs: value.pairs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })}
                className={`${inputClass} max-w-[10rem]`}
              />
              <span className="text-slate-400">–</span>
              <input
                value={p.b}
                maxLength={CLUB_LIMITS.word}
                onChange={(e) => onChange({ ...value, pairs: value.pairs.map((x, j) => (j === i ? { ...x, b: e.target.value } : x)) })}
                className={`${inputClass} max-w-[10rem]`}
              />
              <SourceBadge source={p.source} />
              {!p.confirmed && (
                <CheckBadge onConfirm={() => onChange({ ...value, pairs: value.pairs.map((x, j) => (j === i ? { ...x, confirmed: true } : x)) })} />
              )}
              <button type="button" onClick={() => onChange({ ...value, pairs: value.pairs.filter((_, j) => j !== i) })} className="rounded p-1 text-slate-400 hover:text-slate-700" aria-label="Remove pair">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <input value={newPair.a} maxLength={CLUB_LIMITS.word} placeholder="Word with the sound" onChange={(e) => setNewPair({ ...newPair, a: e.target.value })} className={`${inputClass} max-w-[10rem]`} />
          <span className="text-slate-400">–</span>
          <input value={newPair.b} maxLength={CLUB_LIMITS.word} placeholder="Contrast word" onChange={(e) => setNewPair({ ...newPair, b: e.target.value })} className={`${inputClass} max-w-[10rem]`} />
          <button
            type="button"
            className={buttonClass}
            disabled={!newPair.a.trim() || !newPair.b.trim() || value.pairs.length >= CLUB_LIMITS.pairsMax}
            onClick={() => {
              addPair(newPair.a, newPair.b, 'manual')
              setNewPair({ a: '', b: '' })
            }}
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
        {freeBankPairs.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            Sound Bank:
            {freeBankPairs.map(([a, b]) => (
              <button key={`${a}|${b}`} type="button" disabled={value.pairs.length >= CLUB_LIMITS.pairsMax} onClick={() => addPair(a, b, 'bank')} className="rounded-full border border-slate-300 px-2 py-0.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                + {a} – {b}
              </button>
            ))}
          </p>
        )}
      </div>

      <Field
        label="Tongue twister"
        hint={
          <span className={twisterWords > CLUB_LIMITS.twisterWords ? 'font-semibold text-red-600' : ''}>
            {twisterWords} words (at most {CLUB_LIMITS.twisterWords}, so it fits one recording on the practice page)
          </span>
        }
      >
        <input value={value.twister} maxLength={CLUB_LIMITS.twisterChars} onChange={(e) => onChange({ ...value, twister: e.target.value })} className={inputClass} />
      </Field>

      <div className="grid gap-4 md:grid-cols-3">
        <LinesField label="Tips: words" value={value.tips.words} onChange={(words) => onChange({ ...value, tips: { ...value.tips, words } })} maxItems={CLUB_LIMITS.tipsMax} maxChars={CLUB_LIMITS.tip} />
        <LinesField label="Tips: minimal pairs" value={value.tips.pairs} onChange={(pairs) => onChange({ ...value, tips: { ...value.tips, pairs } })} maxItems={CLUB_LIMITS.tipsMax} maxChars={CLUB_LIMITS.tip} />
        <LinesField label="Tips: tongue twister" value={value.tips.twister} onChange={(twister) => onChange({ ...value, tips: { ...value.tips, twister } })} maxItems={CLUB_LIMITS.tipsMax} maxChars={CLUB_LIMITS.tip} />
      </div>
    </div>
  )
}

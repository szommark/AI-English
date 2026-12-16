import { Skull, Star } from 'lucide-react'
import { medalFor, type Medal } from '../../lib/grammarMarks'

const MEDAL_CLASSES: Record<Medal, string> = {
  gold: 'fill-yellow-400 text-yellow-500',
  silver: 'fill-slate-300 text-slate-400',
  bronze: 'fill-amber-700 text-amber-800',
  skull: 'text-slate-600',
}

/** One practice attempt's mark: a gold, silver or bronze star, or a skull below 50%. */
export function MedalIcon({ score, title, className = 'h-3.5 w-3.5' }: { score: number; title?: string; className?: string }) {
  const medal = medalFor(score)
  const Icon = medal === 'skull' ? Skull : Star
  return (
    <span title={title} aria-label={title} role="img" className="inline-flex">
      <Icon aria-hidden strokeWidth={2} className={`${className} ${MEDAL_CLASSES[medal]}`} />
    </span>
  )
}

/** A trial not used yet. */
export function EmptySlot({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return <Star aria-hidden strokeWidth={1.5} className={`${className} text-slate-200`} />
}

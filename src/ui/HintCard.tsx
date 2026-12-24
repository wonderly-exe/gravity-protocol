import { Lightbulb } from 'lucide-react'
import { experiments } from '@/game/missions'
import { hintUnlocked } from '@/game/progress'
import { useGame } from '@/game/store'

/** The unlocked hint for the current experiment, for screens with room to read. */
export function HintCard({ className = '' }: { className?: string }) {
  const mode = useGame((s) => s.mode)
  const unlocked = useGame((s) => s.mode !== 'sandbox' && hintUnlocked(s.progress, s.mode))
  if (mode === 'sandbox' || !unlocked) return null
  return (
    <section aria-label="Hint" className={`border-l-2 border-cyan pl-4 ${className}`}>
      <h2 className="flex items-center gap-2.5 text-lg font-semibold text-ice"><Lightbulb size={18} /> Hint</h2>
      <ul className="mt-1.5 max-w-2xl space-y-1.5 leading-snug">{experiments[mode].hint.map((line) => <li key={line}>{line}</li>)}</ul>
    </section>
  )
}

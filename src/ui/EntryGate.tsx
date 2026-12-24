import { motion } from 'framer-motion'
import { Volume2, VolumeX } from 'lucide-react'
import { audio } from '@/audio/engine'
import { useGame } from '@/game/store'

/** First screen. It exists because browsers only allow sound after a real user gesture. */
export function EntryGate({ ready }: { ready: boolean }) {
  const enter = (sound: boolean) => {
    const s = useGame.getState()
    s.updateSettings({ muted: !sound })
    audio.unlock()
    s.setPhase('intro')
  }
  return (
    <motion.main className="fixed inset-0 grid place-items-center bg-void px-6" exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
      <div className="flex w-full max-w-sm flex-col items-start">
        <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
          <g className={ready ? '' : 'origin-center animate-spin [animation-duration:3s]'}>
            <circle cx="32" cy="32" r="26" fill="none" stroke="#dfe9f2" strokeWidth="2.5" strokeDasharray="124 40" transform="rotate(-61 32 32)" />
          </g>
          <path d="M32 17v27M22 34.500l10 11 10-11" fill="none" stroke="#6fdcff" strokeWidth="3" />
        </svg>
        <h1 className="mt-7 font-display text-xl">Gravity Protocol</h1>
        <p className="mt-3 text-lg leading-snug text-mute">
          {ready ? 'The generator hall is open. It sounds best with headphones.' : 'Bringing the generator hall online'}
        </p>
        <div className="mt-8 min-h-[7rem]">
          {ready && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-start gap-3">
              <button className="btn-primary" autoFocus onClick={() => enter(true)}><Volume2 size={19} /> Enter with sound</button>
              <button className="btn-quiet" onClick={() => enter(false)}><VolumeX size={18} /> Enter silently</button>
            </motion.div>
          )}
        </div>
      </div>
    </motion.main>
  )
}

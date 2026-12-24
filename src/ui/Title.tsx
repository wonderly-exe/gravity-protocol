import { motion } from 'framer-motion'
import { ArrowDown } from 'lucide-react'
import { audio } from '@/audio/engine'
import { useGame } from '@/game/store'
import { releaseCamera } from './opening'

const drop = [-150, -90, -210, -120, -70, -180, -110]

/** Each letter of GRAVITY falls from its own height and lands, in step with the debris behind it. */
export function Title() {
  const begin = () => {
    audio.uiSelect()
    releaseCamera()
    useGame.getState().setPhase('menu')
  }
  return (
    <motion.main className="fixed inset-0 flex flex-col items-center justify-center px-5 pb-[4vh] text-center"
      exit={{ opacity: 0, scale: 1.03 }} transition={{ duration: 0.45 }}>
      <h1 aria-label="Gravity Protocol" className="font-display leading-none [text-shadow:0_0_60px_rgb(3_6_11/0.9)]">
        <span aria-hidden="true" className="flex justify-center text-[clamp(2.5rem,10.5vw,9rem)]">
          {[...'GRAVITY'].map((c, i) => (
            <motion.span key={i} className="inline-block" initial={{ y: drop[i], opacity: 0, rotate: i % 2 ? 7 : -9 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ y: { type: 'spring', stiffness: 210, damping: 15, mass: 0.9, delay: i * 0.03 }, rotate: { duration: 0.4 }, opacity: { duration: 0.1 } }}>
              {c}
            </motion.span>
          ))}
        </span>
        <motion.span aria-hidden="true" className="mt-[0.7em] block pl-[0.9em] text-[clamp(0.95rem,3.2vw,2.7rem)] tracking-[0.9em] text-ice"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45, duration: 0.9 }}>
          PROTOCOL
        </motion.span>
      </h1>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.8 }} className="mt-10 flex flex-col items-center">
        <p className="text-xl font-medium [text-shadow:0_0_18px_#03060b] sm:text-2xl">Break the laws. Control the universe.</p>
        <button className="btn-primary mt-9" autoFocus onClick={begin}>Begin experiment <ArrowDown size={18} /></button>
      </motion.div>
    </motion.main>
  )
}

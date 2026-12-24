import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ArrowRight, List, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { audio } from '@/audio/engine'
import { experiments, nextExperiment } from '@/game/missions'
import { HINT_AFTER } from '@/game/progress'
import { ratingLabel } from '@/game/scoring'
import { useGame } from '@/game/store'
import { formatTime } from '@/lib/format'
import { prefersReducedMotion } from '@/lib/device'
import { commands } from './commands'
import { HintCard } from './HintCard'

function CountUp({ to, format, delay }: { to: number; format: (v: number) => string; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (prefersReducedMotion()) {
      el.textContent = format(to)
      return
    }
    const v = { n: 0 }
    el.textContent = format(0)
    const tween = gsap.to(v, { n: to, duration: 1.1, delay, ease: 'power3.out', onUpdate: () => { el.textContent = format(v.n) } })
    return () => { tween.kill() }
  }, [to, format, delay])
  return <span ref={ref} />
}

const whole = (v: number) => Math.round(v).toLocaleString('en')
const percent = (v: number) => `${Math.round(v * 100)}%`

export function Results() {
  const result = useGame((s) => s.result)
  if (!result) return null
  const def = experiments[result.id]
  const next = nextExperiment(result.id)
  const { enterMode, exitToMenu } = useGame.getState()
  const stats: [string, number, (v: number) => string][] = result.success
    ? [['Time taken', result.time, formatTime], ['Accuracy', result.accuracy, percent], ['Attempts', result.attempts, whole]]
    : [['Time taken', result.time, formatTime], ['Attempts', result.attempts, whole]]

  return (
    <motion.main className="scroll-thin fixed inset-0 flex overflow-y-auto" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <motion.div className="fixed inset-x-0 top-1/2 h-full -translate-y-1/2 bg-void/85" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }} />
      <div className="relative m-auto w-full max-w-5xl px-[7vw] py-10">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
          <p className={`text-lg font-medium ${result.success ? 'text-cyan' : 'text-warn'}`}>{result.success ? 'Experiment complete' : 'Experiment lost'}</p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl">{def.title}</h1>
        </motion.div>

        <div className="mt-8 grid items-center gap-x-14 gap-y-8 sm:mt-10 md:grid-cols-[auto_1fr]">
          {result.rating ? (
            <motion.div initial={{ opacity: 0, scale: 1.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
              <p className="font-display text-[7rem] leading-none text-ice sm:text-[11rem]" aria-label={`Rating ${result.rating}`}>{result.rating}</p>
              <p className="mt-3 text-lg font-medium">{ratingLabel[result.rating]}</p>
            </motion.div>
          ) : (
            <p className="max-w-xs text-2xl font-medium leading-snug">{result.reason}.{result.time < def.limit && ` ${def.failure}`}</p>
          )}
          <motion.dl className="num" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55, duration: 0.5 }}>
            {result.success && (
              <div className="flex items-baseline justify-between border-b border-line pb-3">
                <dt className="text-lg text-mute">Score {result.newBest && <span className="ml-2 font-semibold text-cyan">New best</span>}</dt>
                <dd className="text-5xl font-medium sm:text-6xl"><CountUp to={result.score} format={whole} delay={0.6} /></dd>
              </div>
            )}
            {stats.map(([label, value, format], i) => (
              <div key={label} className="flex items-baseline justify-between border-b border-line py-3">
                <dt className="text-lg text-mute">{label}</dt><dd className="text-2xl font-medium"><CountUp to={value} format={format} delay={0.7 + i * 0.12} /></dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {!result.success && (
          <motion.div className="mt-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.5 }}>
            {result.fails >= HINT_AFTER ? (
              <>
                <HintCard className="text-lg" />
                <p className="mt-2 pl-4 text-mute">On your next try, arrows in the chamber show the way.</p>
              </>
            ) : (
              <p className="text-lg text-mute">
                {HINT_AFTER - result.fails === 1 ? 'One more failed try unlocks a hint.' : `${HINT_AFTER - result.fails} more failed tries unlock a hint.`}
              </p>
            )}
          </motion.div>
        )}

        <motion.div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 0.5 }}>
          {result.success && next ? (
            <>
              <button className="btn-primary" autoFocus onClick={() => { audio.clunk(0.6); enterMode(next) }}>Next: {experiments[next].title} <ArrowRight size={18} /></button>
              <button className="btn-quiet" onClick={commands.reset}><RotateCcw size={17} /> Run it again</button>
            </>
          ) : (
            <button className="btn-primary" autoFocus onClick={commands.reset}><RotateCcw size={17} /> {result.success ? 'Run it again' : 'Try again'}</button>
          )}
          <button className="btn-quiet" onClick={() => { audio.uiSelect(); exitToMenu() }}><List size={17} /> All experiments</button>
        </motion.div>
      </div>
    </motion.main>
  )
}

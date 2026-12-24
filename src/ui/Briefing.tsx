import { motion } from 'framer-motion'
import { ArrowLeft, Play } from 'lucide-react'
import { audio } from '@/audio/engine'
import { experiments } from '@/game/missions'
import { useGame } from '@/game/store'
import { formatTime } from '@/lib/format'
import { HintCard } from './HintCard'

export function Briefing() {
  const mode = useGame((s) => s.mode)
  const best = useGame((s) => (s.mode === 'sandbox' ? undefined : s.progress[s.mode]))
  if (mode === 'sandbox') return null
  const def = experiments[mode]
  const start = () => {
    audio.clunk(0.8)
    useGame.getState().start()
  }
  return (
    <motion.main className="scroll-thin fixed inset-0 overflow-y-auto bg-linear-to-r from-void/95 via-void/75 to-transparent sm:right-[38%] portrait:right-0 portrait:bg-linear-to-t portrait:from-void portrait:via-void/85"
      initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
      <div className="flex min-h-full max-w-xl flex-col justify-center px-[6vw] py-8 sm:pr-0 portrait:justify-end">
        <p className="label text-base">{def.sector}</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl">{def.title}</h1>
        <p className="mt-5 text-xl leading-snug">{def.summary}</p>
        <ol className="mt-7 space-y-3">
          {def.instructions.map((line, i) => (
            <li key={line} className="flex gap-4 leading-relaxed text-ink/90">
              <span className="num w-4 font-label text-lg font-semibold text-cyan">{i + 1}</span>
              <span className="flex-1">{line}</span>
            </li>
          ))}
        </ol>
        <HintCard className="mt-5" />
        <p className="mt-5 border-l-2 border-warn pl-4 leading-relaxed text-ink/90">{def.failure}</p>
        <dl className="num mt-7 flex flex-wrap gap-x-10 gap-y-3">
          {[
            ['Time limit', formatTime(def.limit)],
            ['Full marks under', formatTime(def.par)],
            ...(best?.bestTime != null ? [['Your best', formatTime(best.bestTime)]] : []),
          ].map(([k, v]) => (
            <div key={k}><dt className="label">{k}</dt><dd className="text-xl font-medium">{v}</dd></div>
          ))}
        </dl>
        <div className="mt-8 flex items-center gap-8">
          <button className="btn-primary" autoFocus onClick={start}><Play size={17} /> Start experiment</button>
          <button className="btn-quiet" onClick={() => { audio.uiSelect(); useGame.getState().exitToMenu() }}><ArrowLeft size={17} /> Back</button>
        </div>
      </div>
    </motion.main>
  )
}

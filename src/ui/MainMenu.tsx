import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Clapperboard, Settings } from 'lucide-react'
import { useState } from 'react'
import { audio } from '@/audio/engine'
import { experimentOrder, experiments, missionOrder } from '@/game/missions'
import { completedCount, useGame } from '@/game/store'
import type { ModeId } from '@/game/types'
import { formatTime } from '@/lib/format'
import { releaseCamera } from './opening'

const entries: { id: ModeId; code: string; title: string; summary: string }[] = [
  {
    id: 'sandbox', code: '00', title: 'Free Laboratory',
    summary: 'No objective and no clock. Spawn objects, throw them around and bend the field any way you like.',
  },
  ...experimentOrder.map((id) => ({ id, code: experiments[id].code, title: experiments[id].title, summary: experiments[id].summary })),
]

export function MainMenu() {
  const progress = useGame((s) => s.progress)
  const repaired = completedCount(progress, missionOrder)
  // Open on the first unfinished experiment.
  const [selected, setSelected] = useState<ModeId>(() => experimentOrder.find((id) => !progress[id]?.completions) ?? 'sandbox')

  const open = (id: ModeId) => {
    audio.clunk(0.6)
    releaseCamera()
    useGame.getState().enterMode(id)
  }
  return (
    <motion.main className="scroll-thin fixed inset-0 overflow-y-auto bg-linear-to-r from-void/95 via-void/70 to-transparent sm:right-[42%] portrait:right-0 portrait:bg-linear-to-t portrait:from-void portrait:via-void/85"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex min-h-full max-w-xl flex-col justify-center px-[6vw] py-8 sm:pr-0 portrait:justify-end">
        <p className="label text-base">
          {repaired === missionOrder.length ? 'All three sectors are stable' : `${repaired} of ${missionOrder.length} sectors stable`}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl">Choose an experiment</h1>
        <ul className="mt-7 border-t border-line">
          {entries.map((entry) => {
            const active = entry.id === selected
            const record = entry.id === 'sandbox' ? undefined : progress[entry.id]
            return (
              <li key={entry.id} className="border-b border-line">
                <button
                  className={`flex min-h-14 w-full items-center gap-4 text-left transition-colors ${active ? 'text-ink' : 'text-mute hover:text-ink'}`}
                  aria-expanded={active}
                  onClick={() => { setSelected(entry.id); audio.uiTick() }}
                >
                  <span className={`num w-7 font-label text-lg font-semibold ${active ? 'text-cyan' : ''}`}>{entry.code}</span>
                  <span className="flex-1 font-display text-[0.95rem] sm:text-base">{entry.title}</span>
                  {record?.bestRating && (
                    <span className="flex items-baseline gap-3">
                      <span className="label num">{record.bestScore.toLocaleString('en')}</span>
                      <span className="w-5 text-right font-display text-base text-cyan" aria-label={`Best rating ${record.bestRating}`}>{record.bestRating}</span>
                    </span>
                  )}
                </button>
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
                      <div className="pb-5 pl-11">
                        <p className="max-w-md leading-relaxed text-ink/90">{entry.summary}</p>
                        {record && record.attempts > 0 && (
                          <p className="label num mt-2">
                            {record.attempts} {record.attempts === 1 ? 'attempt' : 'attempts'}
                            {record.bestTime !== null && `, best time ${formatTime(record.bestTime)}, best accuracy ${Math.round(record.bestAccuracy * 100)}%`}
                          </p>
                        )}
                        <button className="btn-primary mt-4" onClick={() => open(entry.id)}>
                          {entry.id === 'sandbox' ? 'Enter the laboratory' : 'Open briefing'} <ArrowRight size={18} />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 flex gap-8">
          <button className="btn-quiet" onClick={() => useGame.getState().setSettingsOpen(true)}><Settings size={17} /> Settings</button>
          <button className="btn-quiet" onClick={() => useGame.getState().setPhase('intro')}><Clapperboard size={17} /> Replay intro</button>
        </div>
      </div>
    </motion.main>
  )
}

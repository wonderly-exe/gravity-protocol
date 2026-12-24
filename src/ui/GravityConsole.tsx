import { ArrowUpDown, CircleDashed, Pause, Play, RotateCcw } from 'lucide-react'
import type { CSSProperties } from 'react'
import { gravityRules } from '@/game/missions'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import { directionLabel } from '@/lib/format'
import { commands } from './commands'
import { Live } from './Live'
import { VectorDial } from './VectorDial'

export function GravityConsole() {
  const mode = useGame((s) => s.mode)
  const strength = useGame((s) => s.strength)
  const angle = useGame((s) => s.angle)
  const simPaused = useGame((s) => s.simPaused)
  const cue = useGame((s) => (s.outcome === 'running' ? s.guide?.cue : undefined))
  const setStrength = useGame((s) => s.setStrength)
  const rules = gravityRules(mode)
  const direction = directionLabel(angle, strength)
  const fill = ((strength - rules.min) / (rules.max - rules.min)) * 100

  return (
    <section aria-label="Gravity control"
      className="pointer-events-auto relative grid w-full max-w-[52rem] grid-cols-[6.5rem_1fr] items-end gap-x-4 gap-y-1 px-3 pb-2 pt-1 sm:grid-cols-[1fr_9.25rem_1fr] sm:gap-x-6 sm:px-0 sm:py-0 short:grid-cols-[1fr_5.75rem_1fr]">
      <div className="glass absolute inset-x-0 bottom-0 top-0 -z-10 border-t border-line sm:top-auto sm:h-[7rem] short:h-[4.25rem]" />

      <div data-cue={cue === 'dial' || undefined} className="col-start-1 row-start-1 rounded-full h-[6.5rem] sm:col-start-2 sm:h-[9.25rem] short:h-[5.75rem]">
        <VectorDial steerable={rules.vector} />
      </div>

      <div className="col-start-2 row-start-1 min-w-0 sm:col-start-1 sm:self-end sm:pb-2 sm:pl-5 short:flex short:items-center short:gap-4 short:pb-3">
        <div className="flex items-end justify-between gap-3 short:block">
          <p className="num whitespace-nowrap text-3xl font-medium leading-none">{strength.toFixed(2)}<span className="ml-1 text-lg text-mute">g</span></p>
          <p className="num whitespace-nowrap text-right font-label text-base font-medium leading-tight short:hidden">
            <span className="block">{direction}</span>
            <span className="block text-mute"><Live read={() => runtime.field.length().toFixed(2)} /> m/s²</span>
          </p>
        </div>
        <input
          type="range" className="scale" data-cue={cue === 'strength' || undefined} aria-label="Gravity strength" min={rules.min} max={rules.max} step={0.05} value={strength}
          aria-valuetext={`${strength.toFixed(2)} g`} style={{ '--fill': `${fill}%` } as CSSProperties}
          onChange={(e) => setStrength(Number(e.target.value))}
        />
      </div>

      <div className="col-span-2 grid grid-cols-4 gap-1.5 sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:grid-cols-2 sm:self-end sm:pb-3 sm:pr-3 short:grid-cols-4">
        <button className="btn-tool" disabled={!rules.invert} data-cue={cue === 'invert' || undefined} onClick={commands.invert} title="Invert the field (F)"><ArrowUpDown size={17} /> <span className="short:sr-only">Invert</span></button>
        <button className="btn-tool" disabled={!rules.zero} aria-pressed={strength === 0} data-cue={cue === 'zero' || undefined} onClick={commands.zero}
          title={rules.zero ? 'Set zero g, or restore the field (Z)' : 'Zero g is locked out in this experiment'}><CircleDashed size={17} /> <span className="short:sr-only">Zero g</span></button>
        <button className="btn-tool" aria-pressed={simPaused} onClick={commands.toggleSim} title="Pause or resume the simulation (Space)">
          {simPaused ? <Play size={17} /> : <Pause size={17} />} <span className="short:sr-only">{simPaused ? 'Resume' : 'Pause'}</span>
        </button>
        <button className="btn-tool" onClick={commands.reset} title={mode === 'sandbox' ? 'Reset the environment (R)' : 'Restart the experiment (R)'}><RotateCcw size={17} /> <span className="short:sr-only">Reset</span></button>
      </div>
    </section>
  )
}

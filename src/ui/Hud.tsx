import { AnimatePresence, motion } from 'framer-motion'
import {
  Box, Check, Circle, Lightbulb, Cylinder, Diamond, Volleyball, Maximize, Menu, Minimize, Volume2, VolumeX, Weight, type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { experiments } from '@/game/missions'
import { runtime } from '@/game/runtime'
import { hintUnlocked } from '@/game/progress'
import { MAX_OBJECTS, useGame } from '@/game/store'
import type { BodyKind } from '@/game/types'
import { formatTime } from '@/lib/format'
import { catalog, spawnable } from '@/physics/catalog'
import { commands } from './commands'
import { GravityConsole } from './GravityConsole'
import { Live, useLive } from './Live'

const icons: Partial<Record<BodyKind, LucideIcon>> = {
  cube: Box, sphere: Circle, canister: Cylinder, crystal: Diamond, mass: Weight, polymer: Volleyball,
}

function SpawnTray() {
  const count = useGame((s) => s.bodies.length)
  const full = count >= MAX_OBJECTS
  return (
    <section aria-label="Spawn objects" className="pointer-events-auto">
      <p className="label mb-1.5 hidden lg:block">{full ? 'Chamber is full. Reset to clear it.' : 'Add an object'}</p>
      <div className="flex gap-1.5 overflow-x-auto lg:grid lg:grid-cols-2 short:grid short:grid-cols-2">
        {spawnable.map((kind, i) => {
          const Icon = icons[kind]!
          return (
            <button key={kind} className="btn-tool glass shrink-0 lg:justify-start" disabled={full} onClick={() => commands.spawn(kind)}
              title={`${catalog[kind].label} (${i + 1})`} aria-label={`Add ${catalog[kind].label}`}>
              <Icon size={17} /> <span className="hidden lg:inline">{catalog[kind].label}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function Objectives() {
  const mode = useGame((s) => s.mode)
  const objectives = useGame((s) => s.objectives)
  const integrity = useGame((s) => s.integrity)
  if (mode === 'sandbox') return (
    <div>
      <h1 className="font-display text-base sm:text-lg">Free Laboratory</h1>
      <p className="mt-1.5 hidden max-w-60 leading-snug text-mute sm:block short:hidden">Press and hold an object to lift it, and let go to throw it. Then try Invert and Zero g.</p>
    </div>
  )
  const def = experiments[mode]
  const next = objectives.findIndex((o) => !o.done)
  return (
    <div className="max-w-[17rem]">
      <h1 className="font-display text-base sm:text-lg">{def.title}</h1>
      <ol className="mt-2.5 space-y-1">
        {objectives.map((o, i) => (
          <li key={o.label} className={`flex items-start gap-2.5 leading-snug ${o.done ? 'text-mute' : i === next ? 'text-ink' : 'text-ink/65'} ${i !== next ? 'max-sm:hidden' : ''}`}>
            <span className={`mt-[3px] grid h-4 w-4 shrink-0 place-items-center border ${o.done ? 'border-cyan bg-cyan text-void' : i === next ? 'border-cyan' : 'border-mute/60'}`}>
              {o.done && <Check size={12} strokeWidth={3.5} />}
            </span>
            <span>{o.label}{o.detail && <span className="num ml-2 font-semibold text-cyan">{o.detail}</span>}</span>
          </li>
        ))}
      </ol>
      {def.integrityLabel && (
        <div className="mt-3.5 w-48">
          <p className="flex justify-between"><span className="label">{def.integrityLabel}</span><span className={`num font-medium ${integrity <= 40 ? 'text-warn' : ''}`}>{integrity}%</span></p>
          <div className="mt-1 h-[3px] bg-ice/15"><div className={`h-full origin-left transition-transform duration-300 ${integrity <= 40 ? 'bg-warn' : 'bg-ice'}`} style={{ transform: `scaleX(${integrity / 100})` }} /></div>
        </div>
      )}
    </div>
  )
}

function Clock() {
  const mode = useGame((s) => s.mode)
  const ref = useRef<HTMLDivElement>(null)
  useLive(() => {
    if (mode === 'sandbox' || !ref.current) return
    ref.current.classList.toggle('text-warn', experiments[mode].limit - runtime.time <= 10)
  })
  if (mode === 'sandbox') return null
  const { limit, id } = experiments[mode]
  return (
    <div ref={ref} className="text-center" role="timer" aria-label="Time remaining">
      <Live className="num text-3xl font-medium leading-none sm:text-4xl" read={() => formatTime(limit - runtime.time)} />
      {id === 'challenge' && <p className="label mt-1 short:hidden">Accuracy <Live className="num text-ink" read={() => `${Math.round(runtime.accuracy * 100)}%`} /></p>}
    </div>
  )
}

/** The next step in plain words, always in the same place. */
function GuideLine() {
  const text = useGame((s) =>
    s.mode === 'sandbox' || s.outcome !== 'running' ? null
      : s.simPaused ? 'Paused. Press Resume (Space) to continue' : s.guide?.text ?? null)
  if (!text) return null
  return <p role="status" className="mt-2 max-w-[34rem] text-balance bg-void/80 px-4 py-1.5 text-center text-lg font-semibold leading-snug text-ice short:mt-1 short:max-w-[26rem] short:py-0.5 short:text-[0.9375rem]">{text}</p>
}

/** Earned after repeated failures. Opening it also draws the route in the chamber. */
function Hint() {
  const mode = useGame((s) => s.mode)
  const unlocked = useGame((s) => s.mode !== 'sandbox' && s.outcome === 'running' && hintUnlocked(s.progress, s.mode))
  const open = useGame((s) => s.hintOpen)
  if (mode === 'sandbox' || !unlocked) return null
  return (
    <section aria-label="Hint" className="mt-3 max-w-[17rem]">
      <button className="btn-tool bg-void/90! pointer-events-auto" aria-expanded={open} title="Show or hide the hint (H)" onClick={commands.hint}>
        <Lightbulb size={17} className="text-cyan" /> {open ? 'Hide hint' : 'Show hint'}
      </button>
      {open && (
        <ul className="mt-1.5 space-y-2 bg-void/90 px-3.5 py-3 leading-snug max-lg:hidden">
          {experiments[mode].hint.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
    </section>
  )
}

/** Flashes the reason for every integrity loss, right where the player is looking. */
function Warning() {
  const warning = useGame((s) => s.warning)
  return (
    <div className="mt-3 h-8" role="status">
      <AnimatePresence>
        {warning && (
          <motion.p key={warning.key} className="whitespace-nowrap bg-warn px-3 py-1 text-center font-semibold text-void"
            initial={{ opacity: 1, scale: 1.08 }} animate={{ opacity: [1, 1, 0], scale: 1 }} transition={{ opacity: { duration: 1.8, times: [0, 0.75, 1] }, scale: { duration: 0.2 } }}>
            {warning.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

function Telemetry() {
  const held = useGame((s) => (s.heldId ? s.bodies.find((b) => b.id === s.heldId) : undefined))
  const count = useGame((s) => s.bodies.length)
  const status = useGame((s) =>
    s.outcome === 'success' ? 'Complete' : s.outcome === 'failed' ? 'Failed' : s.simPaused ? 'Paused' : 'Running')
  const objectives = useGame((s) => s.objectives)
  const mode = useGame((s) => s.mode)
  const done = objectives.filter((o) => o.done).length
  const rows: [string, React.ReactNode][] = [
    ['Simulation', status],
    ['Objects', <>{count} <span className="text-mute">(<Live read={() => String(runtime.moving)} /> moving)</span></>],
    ['Experiment', mode === 'sandbox' ? 'Free run' : objectives.length === 1 ? objectives[0]!.detail ?? 'Running' : `${done} of ${objectives.length} steps`],
  ]
  return (
    <section aria-label="Telemetry" className="w-56">
      <AnimatePresence>
        {held && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="glass mb-3 border-l-2 border-cyan px-3.5 py-2.5">
            <p className="font-semibold">{catalog[held.kind].label}</p>
            <p className="num text-mute"><Live read={() => `${(runtime.heldMass * 100).toFixed(0)} kg, ${runtime.heldSpeed.toFixed(1)} m/s`} /></p>
          </motion.div>
        )}
      </AnimatePresence>
      <dl className="num space-y-0.5 max-lg:hidden">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4"><dt className="label">{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>
    </section>
  )
}

/** Tells the player when an object is simply too heavy for the tether, which is the core idea of the missions. */
function TetherLoad() {
  const held = useGame((s) => s.heldId !== null)
  const bar = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLParagraphElement>(null)
  useLive(() => {
    if (!bar.current || !text.current) return
    const over = runtime.tetherLoad >= 0.99
    bar.current.style.transform = `scaleX(${runtime.tetherLoad})`
    bar.current.style.backgroundColor = over ? 'var(--color-warn)' : 'var(--color-cyan)'
    text.current.textContent = over ? 'Tether at its limit' : 'Tether load'
  })
  if (!held) return null
  return (
    <div className="glass mb-2 w-44 px-3 pb-2 pt-1 text-center">
      <p ref={text} className="font-label font-medium">Tether load</p>
      <div className="mt-1 h-[3px] bg-ice/15"><div ref={bar} className="h-full origin-left" /></div>
    </div>
  )
}

function SystemButtons() {
  const muted = useGame((s) => s.settings.muted)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const toggleFull = () => {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    change.catch(() => { /* The browser or an embedding page refused; the button state stays correct. */ })
  }
  return (
    <nav aria-label="System" className="pointer-events-auto flex gap-1.5">
      <button className="btn-tool glass" aria-label={muted ? 'Unmute' : 'Mute'} title="Sound (M)" onClick={commands.toggleMute}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
      {document.fullscreenEnabled && (
        <button className="btn-tool glass max-sm:hidden" aria-label={full ? 'Leave full screen' : 'Full screen'} title="Full screen" onClick={toggleFull}>{full ? <Minimize size={18} /> : <Maximize size={18} />}</button>
      )}
      <button className="btn-tool glass" title="Menu (Esc)" onClick={commands.toggleMenu}><Menu size={18} /> <span className="max-sm:sr-only">Menu</span></button>
    </nav>
  )
}

export function Hud() {
  const sandbox = useGame((s) => s.mode === 'sandbox')
  return (
    <motion.main className="pointer-events-none fixed inset-0 isolate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <header className="absolute inset-x-0 top-0 grid grid-cols-[1fr_auto] items-start gap-4 p-4 short:p-3! [text-shadow:0_0_12px_#03060b] sm:grid-cols-[1fr_auto_1fr] sm:p-6">
        <div><Objectives /><Hint /></div>
        <div className="flex flex-col items-center max-sm:col-span-2 max-sm:row-start-2"><Clock /><GuideLine /><Warning /></div>
        <div className="flex justify-end max-sm:col-start-2 max-sm:row-start-1"><SystemButtons /></div>
      </header>
      <footer className="absolute inset-x-0 bottom-0 flex flex-col items-center pb-[env(safe-area-inset-bottom)]">
        <TetherLoad />
        {sandbox && <div className="mb-1.5 max-w-full px-3 lg:absolute lg:bottom-6 lg:left-6 lg:mb-0 lg:px-0 short:absolute short:bottom-24 short:left-3 short:mb-0 short:px-0"><SpawnTray /></div>}
        <div className="absolute bottom-6 right-6 max-lg:hidden"><Telemetry /></div>
        <div className="flex w-full justify-center sm:px-4 lg:max-w-[calc(100vw-40.5rem)]"><GravityConsole /></div>
      </footer>
    </motion.main>
  )
}

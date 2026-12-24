import { create } from 'zustand'
import { UP, DOWN, clamp, wrapAngle } from '@/lib/math'
import type { Tier } from '@/lib/device'
import { experiments, gravityRules, sandboxBodies } from './missions'
import {
  failsOf, loadProgress, readJson, recordAttempt, recordCompletion, recordFailure, saveProgress, writeJson, type Progress,
} from './progress'
import { runtime } from './runtime'
import { rate, scoreRun } from './scoring'
import type { BodyKind, BodySpec, ExperimentId, Guide, ModeId, RunResult, Signal } from './types'

export type Phase = 'gate' | 'intro' | 'title' | 'menu' | 'briefing' | 'play' | 'results'
export type Quality = 'auto' | Tier

export interface Settings {
  volume: number
  muted: boolean
  quality: Quality
  cameraShake: boolean
}

export interface ObjectiveState {
  label: string
  done: boolean
  detail?: string
}

const SETTINGS_KEY = 'gravity-protocol.settings.v1'
const defaultSettings: Settings = { volume: 0.7, muted: false, quality: 'auto', cameraShake: true }

export const MAX_OBJECTS = 36
/** Time between the winning step and the results screen, so the completion sequence can play. */
export const OUTRO_MS = 2100
/** Giving up on a run this old counts as a failed try. Sooner is just a quick restart. */
const GIVE_UP_SECONDS = 8

interface GameState {
  phase: Phase
  mode: ModeId
  /** Bumped to rebuild every body and the experiment logic from scratch. */
  run: number
  menuOpen: boolean
  settingsOpen: boolean
  simPaused: boolean
  strength: number
  angle: number
  /** Strength restored when leaving zero g. */
  resumeStrength: number
  bodies: BodySpec[]
  heldId: string | null
  signals: Record<string, Signal>
  objectives: ObjectiveState[]
  integrity: number
  warning: { text: string; key: number } | null
  guide: Pick<Guide, 'text' | 'cue'> | null
  hintOpen: boolean
  outcome: 'running' | 'success' | 'failed'
  result: RunResult | null
  progress: Progress
  settings: Settings
  /** Tier in effect. Follows the setting, or the governor when the setting is Auto. */
  tier: Tier

  setPhase(phase: Phase): void
  enterMode(mode: ModeId): void
  start(): void
  reset(): void
  exitToMenu(): void
  setMenuOpen(open: boolean): void
  setSettingsOpen(open: boolean): void
  toggleSim(): void
  setStrength(g: number): void
  nudgeStrength(delta: number): void
  setAngle(angle: number): void
  invert(): void
  toggleZero(): void
  spawn(kind: BodyKind): boolean
  setHeld(id: string | null): void
  setSignal(id: string, value: Signal): void
  setObjective(index: number, done: boolean, detail?: string): void
  setGuide(guide: Guide): void
  toggleHint(): void
  damage(amount: number, text: string): number
  finish(success: boolean, reason: string | null, time: number, accuracy: number): void
  updateSettings(patch: Partial<Settings>): void
  clearProgress(): void
  setTier(tier: Tier): void
}

const layout = (mode: ModeId) => {
  const rules = gravityRules(mode)
  return {
    strength: rules.strength,
    angle: rules.angle,
    resumeStrength: rules.strength || 1,
    bodies: mode === 'sandbox' ? sandboxBodies : experiments[mode].bodies,
    objectives: mode === 'sandbox' ? [] : experiments[mode].objectives.map((label) => ({ label, done: false })),
    signals: {},
    heldId: null,
    integrity: 100,
    warning: null,
    guide: null,
    outcome: 'running' as const,
    result: null,
    simPaused: false,
    menuOpen: false,
  }
}

/** Restarting or leaving a run that was well under way is a failed try as much as losing it is. */
const abandon = (s: GameState): Progress =>
  s.mode !== 'sandbox' && s.phase === 'play' && s.outcome === 'running' && runtime.time >= GIVE_UP_SECONDS
    ? recordFailure(s.progress, s.mode)
    : s.progress

let spawnCount = 0

export const useGame = create<GameState>((set, get) => ({
  phase: 'gate',
  mode: 'sandbox',
  run: 0,
  settingsOpen: false,
  hintOpen: true,
  progress: loadProgress(),
  settings: readJson(SETTINGS_KEY, defaultSettings),
  tier: 'medium',
  ...layout('sandbox'),
  strength: 0,

  setPhase: (phase) => set({ phase }),

  enterMode: (mode) =>
    set((s) => ({ ...layout(mode), mode, run: s.run + 1, phase: mode === 'sandbox' ? 'play' : 'briefing' })),

  start: () => {
    const { mode, phase } = get()
    if (phase !== 'briefing' || mode === 'sandbox') return
    const progress = recordAttempt(get().progress, mode)
    saveProgress(progress)
    set({ phase: 'play', progress })
  },

  reset: () => {
    const { mode, phase } = get()
    if (phase !== 'play' && phase !== 'results') return
    let progress = abandon(get())
    if (mode !== 'sandbox') {
      progress = recordAttempt(progress, mode)
      saveProgress(progress)
    }
    set((s) => ({ ...layout(mode), run: s.run + 1, phase: 'play', progress }))
  },

  exitToMenu: () => {
    const progress = abandon(get())
    if (progress !== get().progress) saveProgress(progress)
    set((s) => ({ ...layout('sandbox'), mode: 'sandbox', run: s.run + 1, phase: 'menu', strength: 0, progress }))
  },

  setMenuOpen: (menuOpen) => set(menuOpen ? { menuOpen, heldId: null } : { menuOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  toggleSim: () => set((s) => (s.outcome === 'running' ? { simPaused: !s.simPaused } : {})),

  setStrength: (g) => {
    const { min, max } = gravityRules(get().mode)
    const strength = Math.round(clamp(g, min, max) * 20) / 20
    if (strength !== get().strength) set(strength > 0 ? { strength, resumeStrength: strength } : { strength })
  },
  nudgeStrength: (delta) => get().setStrength(get().strength + delta),

  setAngle: (angle) => {
    if (gravityRules(get().mode).vector) set({ angle: wrapAngle(angle) })
  },
  invert: () => {
    const { mode, angle } = get()
    const rules = gravityRules(mode)
    if (!rules.invert) return
    // Snapping keeps two-way experiments exactly vertical after any number of flips.
    set({ angle: rules.vector ? wrapAngle(angle + Math.PI) : angle < 0 ? UP : DOWN })
  },
  toggleZero: () => {
    const { mode, strength, resumeStrength } = get()
    if (!gravityRules(mode).zero) return
    set({ strength: strength === 0 ? resumeStrength : 0 })
  },

  spawn: (kind) => {
    const { mode, bodies } = get()
    if (mode !== 'sandbox' || bodies.length >= MAX_OBJECTS) return false
    const n = ++spawnCount
    // Walk a small grid so rapid spawns do not start inside each other.
    const position: [number, number, number] = [((n * 1.9) % 7.6) - 3.8, 6.4 - (n % 2) * 1.3, ((n * 1.3) % 2.6) - 1.3]
    set({ bodies: [...bodies, { id: `x${n}`, kind, position }] })
    return true
  },

  setHeld: (heldId) => {
    if (get().heldId !== heldId) set({ heldId })
  },
  setSignal: (id, value) => {
    if (get().signals[id] !== value) set((s) => ({ signals: { ...s.signals, [id]: value } }))
  },
  setObjective: (index, done, detail) => {
    const current = get().objectives[index]
    if (!current || (current.done === done && current.detail === detail)) return
    set((s) => ({ objectives: s.objectives.map((o, i) => (i === index ? { ...o, done, detail } : o)) }))
  },
  setGuide: ({ text, cue }) => {
    const current = get().guide
    if (current?.text !== text || current.cue !== cue) set({ guide: { text, cue } })
  },
  toggleHint: () => set((s) => ({ hintOpen: !s.hintOpen })),
  damage: (amount, text) => {
    const integrity = Math.max(0, get().integrity - amount)
    set((s) => ({ integrity, warning: { text, key: (s.warning?.key ?? 0) + 1 } }))
    return integrity
  },

  finish: (success, reason, time, accuracy) => {
    const { mode, outcome, run, progress } = get()
    if (mode === 'sandbox' || outcome !== 'running') return
    const def = experiments[mode]
    const score = success ? scoreRun(time, def.par, def.limit, accuracy) : 0
    const rating = success ? rate(score) : null
    let next = progress
    let newBest = false
    if (success) {
      ;({ progress: next, newBest } = recordCompletion(progress, { id: mode, score, time, accuracy, rating }))
    } else next = recordFailure(progress, mode)
    saveProgress(next)
    const result: RunResult = {
      id: mode, success, reason, time, accuracy, score, rating, newBest,
      attempts: next[mode]?.attempts ?? 1,
      fails: failsOf(next, mode),
    }
    set({ outcome: success ? 'success' : 'failed', result, progress: next, heldId: null })
    setTimeout(() => {
      const s = get()
      if (s.run === run && s.phase === 'play') set({ phase: 'results', menuOpen: false })
    }, OUTRO_MS)
  },

  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch }
    writeJson(SETTINGS_KEY, settings)
    set({ settings })
  },
  clearProgress: () => {
    saveProgress({})
    set({ progress: {} })
  },
  setTier: (tier) => set({ tier }),
}))

export const completedCount = (progress: Progress, ids: ExperimentId[]) =>
  ids.filter((id) => (progress[id]?.completions ?? 0) > 0).length

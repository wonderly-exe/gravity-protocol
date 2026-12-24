import { DOWN } from '@/lib/math'
import type { BodySpec, ExperimentDef, ExperimentId, GravityRules, ModeId, TetherRules } from '../types'
import { challenge } from './challenge'
import { inversion } from './inversion'
import { orbital } from './orbital'
import { zeroPoint } from './zeroPoint'

export const experiments: Record<ExperimentId, ExperimentDef> = {
  'zero-point': zeroPoint,
  inversion,
  orbital,
  challenge,
}

export const missionOrder: ExperimentId[] = ['zero-point', 'inversion', 'orbital']
export const experimentOrder: ExperimentId[] = [...missionOrder, 'challenge']

export const nextExperiment = (id: ExperimentId): ExperimentId | null =>
  experimentOrder[experimentOrder.indexOf(id) + 1] ?? null

export const sandboxGravity: GravityRules = {
  strength: 1, angle: DOWN, min: 0, max: 2, vector: true, zero: true, invert: true,
}
export const sandboxTether: TetherRules = { maxAccel: 160 }

export const sandboxBodies: BodySpec[] = [
  { id: 's1', kind: 'cube', position: [-4.6, 2.4, 0.4] },
  { id: 's2', kind: 'cube', position: [-3.2, 5.4, -1] },
  { id: 's3', kind: 'sphere', position: [-1.7, 3.3, 0.9] },
  { id: 's4', kind: 'crystal', position: [0.2, 5, -0.4] },
  { id: 's5', kind: 'canister', position: [1.9, 2.5, 0.6] },
  { id: 's6', kind: 'mass', position: [3.5, 4.4, -0.8] },
  { id: 's7', kind: 'sphere', position: [5.2, 2.9, 0.3] },
  { id: 's8', kind: 'polymer', position: [4.7, 6.2, 0.9] },
  { id: 's9', kind: 'cube', position: [0.9, 1.4, -1.2] },
  { id: 's10', kind: 'canister', position: [-5.6, 5, 0.2] },
]

export const gravityRules = (mode: ModeId) => (mode === 'sandbox' ? sandboxGravity : experiments[mode].gravity)
export const tetherRules = (mode: ModeId) => (mode === 'sandbox' ? sandboxTether : experiments[mode].tether)

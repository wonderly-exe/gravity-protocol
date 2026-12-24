import type { RapierRigidBody } from '@react-three/rapier'

export type Vec3 = [number, number, number]

export type BodyKind =
  | 'cube' | 'sphere' | 'canister' | 'crystal' | 'mass' | 'polymer'
  | 'core' | 'crate' | 'orbA' | 'orbB' | 'slug'

export interface BodySpec {
  id: string
  kind: BodyKind
  position: Vec3
  /** Mission payloads ride a containment rail: they cannot leave the z = 0 plane. */
  planar?: boolean
}

export type ExperimentId = 'zero-point' | 'inversion' | 'orbital' | 'challenge'
export type ModeId = 'sandbox' | ExperimentId

export interface GravityRules {
  strength: number
  angle: number
  min: number
  max: number
  /** Player may steer the direction freely, not just up or down. */
  vector: boolean
  zero: boolean
  invert: boolean
}

export interface TetherRules {
  /** Largest acceleration the tether can impart, in m/s². This is what makes gravity matter. */
  maxAccel: number
  /** The tether lets go when the object is carried past this x coordinate. */
  releaseX?: number
}

/** 0 idle, 1 active, 2 done. Read by stage visuals. */
export type Signal = 0 | 1 | 2

export type Point = [x: number, y: number]

/** The one thing to do right now, worked out from the live state of the experiment. */
export interface Guide {
  text: string
  /** Control to highlight in the HUD. */
  cue?: 'zero' | 'invert' | 'strength' | 'dial'
  /** Marked in the chamber. */
  target?: Point
  /** Route drawn in the chamber once the hint is unlocked. */
  path?: Point[]
}

export interface StepApi {
  dt: number
  time: number
  heldId: string | null
  /** Field the player has asked for: strength in g, direction in radians. */
  strength: number
  angle: number
  /** Magnitude of the field actually applied this step, in g. */
  fieldG: number
  body(id: string): RapierRigidBody | undefined
  signal(id: string, value: Signal): void
  objective(index: number, done: boolean, detail?: string): void
  damage(amount: number, bodyId: string, warning: string): void
  burst(x: number, y: number, tone: 'good' | 'bad'): void
  recall(id: string, x: number, y: number): void
  setAccuracy(value: number): void
  succeed(): void
  fail(reason: string): void
}

export interface Impact {
  id: string
  /** Velocity change over one physics step that gravity and the tether do not explain, in m/s. */
  speed: number
  /** Hazard surface the body is touching, if any. */
  hazard: string | null
}

export interface ExperimentLogic {
  step(api: StepApi): void
  impact?(api: StepApi, impact: Impact): void
  guide(api: StepApi): Guide
}

export interface ExperimentDef {
  id: ExperimentId
  code: string
  title: string
  sector: string
  summary: string
  instructions: string[]
  failure: string
  /** Shown after repeated failures: the technique, not just the goal. */
  hint: string[]
  objectives: string[]
  /** Seconds for a perfect time score, and the hard limit. */
  par: number
  limit: number
  integrityLabel: string | null
  gravity: GravityRules
  tether: TetherRules | null
  bodies: BodySpec[]
  create(): ExperimentLogic
}

export type Rating = 'S' | 'A' | 'B' | 'C' | 'D'

export interface RunResult {
  id: ExperimentId
  success: boolean
  reason: string | null
  time: number
  accuracy: number
  score: number
  rating: Rating | null
  attempts: number
  /** Failed tries in a row, including this one. */
  fails: number
  newBest: boolean
}

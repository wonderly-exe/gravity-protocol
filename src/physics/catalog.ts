import type { BodyKind } from '@/game/types'

export type Shape =
  | { type: 'box'; size: number }
  | { type: 'ball'; radius: number }
  | { type: 'cylinder'; radius: number; height: number }
  | { type: 'crystal'; radius: number }

export type SoundMaterial = 'metal' | 'heavy' | 'glass' | 'soft'

export interface BodyProfile {
  label: string
  shape: Shape
  density: number
  friction: number
  restitution: number
  linearDamping: number
  sound: SoundMaterial
}

const base = { friction: 0.5, restitution: 0.25, linearDamping: 0.05, sound: 'metal' as const }

export const catalog: Record<BodyKind, BodyProfile> = {
  cube: { ...base, label: 'Alloy cube', shape: { type: 'box', size: 0.9 }, density: 2.7 },
  sphere: { ...base, label: 'Chrome sphere', shape: { type: 'ball', radius: 0.5 }, density: 4, restitution: 0.45 },
  canister: { ...base, label: 'Canister', shape: { type: 'cylinder', radius: 0.36, height: 1.15 }, density: 1.6 },
  crystal: { ...base, label: 'Crystal', shape: { type: 'crystal', radius: 0.6 }, density: 2.2, restitution: 0.35, sound: 'glass' },
  mass: { ...base, label: 'Tungsten mass', shape: { type: 'box', size: 0.8 }, density: 19, restitution: 0.05, sound: 'heavy' },
  polymer: { ...base, label: 'Polymer ball', shape: { type: 'ball', radius: 0.44 }, density: 0.9, restitution: 0.92, sound: 'soft' },
  core: { ...base, label: 'Reactor core', shape: { type: 'ball', radius: 0.55 }, density: 8, linearDamping: 0.25, sound: 'heavy' },
  crate: { ...base, label: 'Sealed crate', shape: { type: 'box', size: 0.95 }, density: 1.8, friction: 0.12, restitution: 0.08 },
  orbA: { ...base, label: 'Orb alpha', shape: { type: 'ball', radius: 0.4 }, density: 4, friction: 0.2, restitution: 0.2, linearDamping: 1.6 },
  orbB: { ...base, label: 'Orb beta', shape: { type: 'ball', radius: 0.4 }, density: 4, friction: 0.2, restitution: 0.2, linearDamping: 1.6 },
  slug: { ...base, label: 'Slug', shape: { type: 'ball', radius: 0.36 }, density: 5, restitution: 0.5, linearDamping: 0 },
}

export const spawnable: BodyKind[] = ['cube', 'sphere', 'canister', 'crystal', 'mass', 'polymer']

/** Interior of the test chamber, in metres. The floor is y = 0. */
export const CHAMBER = { halfX: 7, height: 8, halfZ: 2.6 }

/** One-way channel from the simulation to things that only present it: sparks, bursts, sound, camera. */
export type GameEvent =
  | { type: 'impact'; x: number; y: number; z: number; speed: number; kind: import('@/game/types').BodyKind }
  | { type: 'burst'; x: number; y: number; tone: 'good' | 'bad' }
  /** A silent confirmation ring, used by the completion sequence. */
  | { type: 'flare'; x: number; y: number }
  | { type: 'warning' }
  | { type: 'success' }
  | { type: 'failure' }

const listeners = new Set<(event: GameEvent) => void>()

export const emit = (event: GameEvent) => {
  for (const listener of listeners) listener(event)
}
export const subscribe = (listener: (event: GameEvent) => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

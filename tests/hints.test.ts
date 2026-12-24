import { describe, expect, it } from 'vitest'
import { experimentOrder, experiments } from '@/game/missions'
import { HINT_AFTER, failsOf, hintUnlocked, recordCompletion, recordFailure, type Progress } from '@/game/progress'
import type { StepApi } from '@/game/types'

const fail = (progress: Progress, times: number) =>
  Array.from({ length: times }).reduce<Progress>((p) => recordFailure(p, 'orbital'), progress)

describe('hints', () => {
  it('unlock on the third failure, for that experiment only', () => {
    expect(hintUnlocked(fail({}, HINT_AFTER - 1), 'orbital')).toBe(false)
    const third = fail({}, HINT_AFTER)
    expect(hintUnlocked(third, 'orbital')).toBe(true)
    expect(hintUnlocked(third, 'inversion')).toBe(false)
  })

  it('start over after a success', () => {
    const won = recordCompletion(fail({}, 4), { id: 'orbital', score: 6000, time: 40, accuracy: 0.7, rating: 'C' })
    expect(failsOf(won.progress, 'orbital')).toBe(0)
  })

  it('accept progress saved before failures were counted', () => {
    const old: Progress = { orbital: { attempts: 5, completions: 0, bestScore: 0, bestTime: null, bestAccuracy: 0, bestRating: null } }
    expect(failsOf(old, 'orbital')).toBe(0)
    expect(failsOf(fail(old, 1), 'orbital')).toBe(1)
  })

  it.each(experimentOrder)('%s has a hint and a first instruction before anything has moved', (id) => {
    const def = experiments[id]
    expect(def.hint.length).toBeGreaterThan(0)
    const body = (bodyId: string) => {
      const spec = def.bodies.find((b) => b.id === bodyId)
      return spec && { translation: () => ({ x: spec.position[0], y: spec.position[1], z: 0 }), linvel: () => ({ x: 0, y: 0, z: 0 }) }
    }
    const api = { heldId: null, time: 0, strength: def.gravity.strength, angle: def.gravity.angle, body } as unknown as StepApi
    const guide = def.create().guide(api)
    expect(guide.text).not.toBe('')
    expect(guide.cue ?? guide.target).toBeDefined()
  })
})

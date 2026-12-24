import { describe, expect, it } from 'vitest'
import { experimentOrder, experiments, nextExperiment } from '@/game/missions'
import { CHALLENGE } from '@/game/missions/challenge'
import { INVERSION } from '@/game/missions/inversion'
import { ORBITAL } from '@/game/missions/orbital'
import { angleDistance, wrapAngle } from '@/lib/math'
import { directionLabel, formatTime } from '@/lib/format'
import { CHAMBER } from '@/physics/catalog'

const G = 9.81

describe('experiment definitions', () => {
  it.each(experimentOrder)('%s starts inside the chamber and inside its own limits', (id) => {
    const def = experiments[id]
    expect(def.par).toBeLessThan(def.limit)
    expect(def.gravity.strength).toBeGreaterThanOrEqual(def.gravity.min)
    expect(def.gravity.strength).toBeLessThanOrEqual(def.gravity.max)
    for (const { position: [x, y] } of def.bodies) {
      expect(Math.abs(x)).toBeLessThan(CHAMBER.halfX)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(CHAMBER.height)
    }
  })

  it('makes gravity necessary: a tether alone cannot lift the mission payloads', () => {
    expect(experiments['zero-point'].tether!.maxAccel).toBeLessThan(G)
    // Even at the weakest field Inversion allows.
    expect(experiments.inversion.tether!.maxAccel).toBeLessThan(experiments.inversion.gravity.min * G)
    expect(experiments.orbital.tether).toBeNull()
  })

  it('leaves room for the pads, the ring and the targets', () => {
    for (const pad of INVERSION.pads)
      expect(INVERSION.shelves.some((s) => Math.abs(pad.x - s.x) + INVERSION.padHalf <= s.width / 2 + 0.01)).toBe(true)
    expect(ORBITAL.center.y + ORBITAL.outer).toBeLessThan(CHAMBER.height)
    for (const t of CHALLENGE.targets) expect(t.x).toBeGreaterThan(CHALLENGE.line)
  })

  it('chains every experiment to the next', () => {
    expect(nextExperiment('zero-point')).toBe('inversion')
    expect(nextExperiment('challenge')).toBeNull()
  })
})

describe('angles and labels', () => {
  it('wraps and measures across the seam', () => {
    expect(wrapAngle(Math.PI * 3)).toBeCloseTo(Math.PI)
    expect(angleDistance(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2)
  })
  it('formats readouts', () => {
    expect(directionLabel(-Math.PI / 2, 1)).toBe('Down')
    expect(directionLabel(Math.PI / 2, 1)).toBe('Up')
    expect(directionLabel(0, 0)).toBe('None')
    expect(formatTime(75.25)).toBe('01:15.2')
  })
})

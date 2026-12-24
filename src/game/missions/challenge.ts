import { DOWN } from '@/lib/math'
import type { ExperimentDef, Point } from '../types'

export const CHALLENGE = {
  line: -1.6,
  rack: [-6.2, -5.2, -4.2, -3.2],
  targetRadius: 0.72,
  slug: 0.36,
  plate: { x: 0.7, y: 4, height: 2.6 },
  targets: [
    [2.6, 6.8], [6.1, 6.4], [3.4, 4], [6.2, 3], [2.2, 1.1], [4.8, 1],
  ].map(([x, y], i) => ({ id: `target-${i + 1}`, x: x!, y: y! })),
}

const RECALL_AFTER = 2.2

/** A straight zero-g shot that reaches each target past the plate, easiest first. */
const shots: { target: number; path: [Point, Point] }[] = [
  { target: 0, path: [[-4.6, 6.8], [2.6, 6.8]] },
  { target: 1, path: [[-4.6, 6.4], [6.1, 6.4]] },
  { target: 4, path: [[-4.6, 1.1], [2.2, 1.1]] },
  { target: 5, path: [[-4.6, 1], [4.8, 1]] },
  { target: 3, path: [[-4.6, 1.93], [6.2, 2.4]] },
  { target: 2, path: [[-4.6, 7.4], [3.4, 4.9]] },
]

export const challenge: ExperimentDef = {
  id: 'challenge',
  code: 'T',
  title: 'Containment Breach',
  sector: 'Firing range, timed',
  summary: 'Six rogue emitters, seventy-five seconds. Throw metal balls, and bend their path with the field.',
  instructions: [
    'Press and hold one of the four metal balls on the left, swing it to the right, and let go to throw it.',
    'Hit all six lit targets. With Zero g (Z) on, your throws fly in a straight line.',
    'The balls come back on their own, so keep throwing. Fewer misses means a better score.',
  ],
  failure: 'The breach goes critical when the clock runs out.',
  hint: [
    'Press Zero g (Z) first. Gravity bends every throw, and without it the ball goes exactly where you swing it.',
    'Bring the ball to the start of the arrows, then swing along them in one fast, straight move.',
    'For the target behind the plate, start near the ceiling and throw slightly downward.',
  ],
  objectives: ['Neutralize every emitter'],
  par: 30,
  limit: 75,
  integrityLabel: null,
  gravity: { strength: 0.6, angle: DOWN, min: 0, max: 2, vector: true, zero: true, invert: true },
  tether: { maxAccel: 140, releaseX: CHALLENGE.line },
  bodies: CHALLENGE.rack.map((x, i) => ({ id: `slug-${i + 1}`, kind: 'slug', position: [x, 0.4, 0], planar: true })),
  create() {
    const remaining = new Set(CHALLENGE.targets.map((t) => t.id))
    const airborne = new Map<string, number>()
    let launches = 0
    let started = false
    return {
      step(api) {
        if (!started) {
          started = true
          for (const t of CHALLENGE.targets) api.signal(t.id, 1)
          api.objective(0, false, `0 / ${CHALLENGE.targets.length}`)
        }
        CHALLENGE.rack.forEach((rackX, i) => {
          const id = `slug-${i + 1}`
          const slug = api.body(id)
          if (!slug) return
          const p = slug.translation()
          const launched = airborne.get(id)
          if (launched === undefined) {
            if (p.x > CHALLENGE.line && api.heldId !== id) {
              airborne.set(id, api.time)
              launches++
            } else return
          } else if (api.time - launched > RECALL_AFTER) {
            airborne.delete(id)
            api.recall(id, rackX, 4)
            return
          }
          for (const t of CHALLENGE.targets) {
            if (!remaining.has(t.id) || Math.hypot(p.x - t.x, p.y - t.y) > CHALLENGE.targetRadius + CHALLENGE.slug) continue
            remaining.delete(t.id)
            api.signal(t.id, 2)
            api.burst(t.x, t.y, 'good')
          }
        })
        const hits = CHALLENGE.targets.length - remaining.size
        if (launches > 0) api.setAccuracy(Math.min(1, hits / launches))
        api.objective(0, remaining.size === 0, `${hits} / ${CHALLENGE.targets.length}`)
        if (remaining.size === 0) api.succeed()
      },
      guide(api) {
        const shot = shots.find((s) => remaining.has(CHALLENGE.targets[s.target]!.id))
        if (!shot) return { text: 'All targets down' }
        const { x, y } = CHALLENGE.targets[shot.target]!
        const { path } = shot
        if (api.heldId) return { text: 'Swing it fast toward the marked target, and let go', target: [x, y], path }
        if (api.strength > 0 && launches >= 2)
          return { text: 'Press Zero g (Z), so your throws fly straight', cue: 'zero', path }
        const ready = CHALLENGE.rack
          .map((_, i) => `slug-${i + 1}`)
          .find((id) => !airborne.has(id) && api.body(id))
        const p = ready ? api.body(ready)!.translation() : undefined
        if (!p) return { text: 'Wait. The balls are coming back', path }
        return { text: 'Press and hold a metal ball, swing it to the right, and let go', target: [p.x, p.y], path }
      },
    }
  },
}

import { DOWN } from '@/lib/math'
import type { ExperimentDef } from '../types'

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

export const challenge: ExperimentDef = {
  id: 'challenge',
  code: 'T',
  title: 'Containment Breach',
  sector: 'Firing range, timed',
  summary: 'Six rogue emitters, seventy-five seconds. Throw slugs, and bend their path with the field.',
  instructions: [
    'Grab a slug, swing it and let go. The tether cuts out at the launch line.',
    'You have full control of the field, so arc a shot over the plate or fly it straight in zero g.',
    'Slugs return to the rack by themselves. Accuracy is emitters hit per launch.',
  ],
  failure: 'The breach goes critical when the clock runs out.',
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
    }
  },
}

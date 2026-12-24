import { DOWN, angleDistance } from '@/lib/math'
import type { ExperimentDef } from '../types'

const rad = (deg: number) => (deg * Math.PI) / 180

export const ORBITAL = {
  center: { x: 0, y: 4 },
  outer: 3.72,
  core: 1.2,
  orb: 0.4,
  gateHalfAngle: rad(22),
  /** Order matters: the last three make the player reverse direction. */
  gates: [0, 90, 200, 110, -40].map((deg, i) => ({ id: `node-${i + 1}`, angle: rad(deg) })),
}

const HOLD = 0.35

export const orbital: ExperimentDef = {
  id: 'orbital',
  code: '03',
  title: 'Orbital Control',
  sector: 'Sector C, accelerator ring',
  summary: 'No tether. Two orbs circle a live reactor, and the only thing you can move is gravity.',
  instructions: [
    'Turn the gravity vector with the dial or the left and right arrow keys. The orbs fall toward it.',
    'Bring both orbs into the lit node together to lock it, then sweep to the next.',
    'Swing the vector straight across and the orbs fall through the reactor. Go around it.',
  ],
  failure: 'Each reactor strike costs containment. At zero, the ring shuts down.',
  objectives: ['Lock five nodes in sequence with both orbs'],
  par: 18,
  limit: 90,
  integrityLabel: 'Containment',
  gravity: { strength: 1.2, angle: DOWN, min: 0.2, max: 2, vector: true, zero: false, invert: true },
  tether: null,
  bodies: [
    { id: 'orb-a', kind: 'orbA', position: [-0.45, 0.85, 0], planar: true },
    { id: 'orb-b', kind: 'orbB', position: [0.45, 0.85, 0], planar: true },
  ],
  create() {
    let next = 0
    let hold = 0
    let started = false
    const lastStrike: Record<string, number> = {}
    const { center, gates, gateHalfAngle } = ORBITAL
    return {
      step(api) {
        if (!started) {
          started = true
          api.signal(gates[0]!.id, 1)
          api.objective(0, false, `0 / ${gates.length}`)
        }
        const gate = gates[next]
        if (!gate) return
        const inside = ['orb-a', 'orb-b'].every((id) => {
          const p = api.body(id)?.translation()
          if (!p) return false
          const dx = p.x - center.x
          const dy = p.y - center.y
          return Math.hypot(dx, dy) > 2.3 && angleDistance(Math.atan2(dy, dx), gate.angle) < gateHalfAngle
        })
        hold = inside ? hold + api.dt : 0
        if (hold < HOLD) return
        hold = 0
        next++
        api.signal(gate.id, 2)
        api.objective(0, next === gates.length, `${next} / ${gates.length}`)
        api.burst(center.x + Math.cos(gate.angle) * 3.2, center.y + Math.sin(gate.angle) * 3.2, 'good')
        const following = gates[next]
        if (following) api.signal(following.id, 1)
        else api.succeed()
      },
      impact(api, { id, hazard }) {
        if (!hazard || api.time - (lastStrike[id] ?? -1) < 0.8) return
        lastStrike[id] = api.time
        api.damage(10, id, 'Reactor strike')
      },
    }
  },
}

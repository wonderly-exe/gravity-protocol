import { DOWN } from '@/lib/math'
import type { ExperimentDef } from '../types'

export const ZERO_POINT = {
  start: [-5.4, 0.55, 0] as [number, number, number],
  barriers: [
    { id: 'barrier-a', x: -2.6, y: 2.2, height: 4.4, tip: 'top' as const },
    { id: 'barrier-b', x: 1.2, y: 5.8, height: 4.4, tip: 'bottom' as const },
  ],
  gates: [
    { id: 'gate-a', x: -2.6, y: 6.2, r: 1.45 },
    { id: 'gate-b', x: 1.2, y: 1.8, r: 1.45 },
  ],
  dock: { id: 'dock', x: 5, y: 5.5, r: 1.05 },
}

const HOLD = 2

export const zeroPoint: ExperimentDef = {
  id: 'zero-point',
  code: '01',
  title: 'Zero Point',
  sector: 'Sector A, core transfer',
  summary: 'The reactor core is too heavy to lift. Take away its weight, then carry it to the dock.',
  instructions: [
    'The tether pulls with 60% of the core’s weight, so it cannot lift the core at 1 g.',
    'Set the field to zero, then drag the core through both gates.',
    'Stop it inside the dock and let go. It has to float there on its own for two seconds.',
  ],
  failure: 'Every touch on an energized barrier costs integrity. At zero, the core is lost.',
  objectives: ['Set the field to zero g', 'Pass gate A', 'Pass gate B', 'Release the core inside the dock'],
  par: 18,
  limit: 90,
  integrityLabel: 'Core integrity',
  gravity: { strength: 1, angle: DOWN, min: 0, max: 2, vector: false, zero: true, invert: true },
  tether: { maxAccel: 5.9 },
  bodies: [{ id: 'core', kind: 'core', position: ZERO_POINT.start, planar: true }],
  create() {
    const { gates, dock } = ZERO_POINT
    let next = 0
    let hold = 0
    let weightless = false
    let lastShock = -1
    return {
      step(api) {
        const core = api.body('core')
        if (!core) return
        if (!weightless && api.fieldG < 0.02) {
          weightless = true
          api.objective(0, true)
          api.signal('gate-a', 1)
        }
        const p = core.translation()
        const gate = gates[next]
        if (gate) {
          if (weightless && Math.abs(p.x - gate.x) < 0.35 && Math.abs(p.y - gate.y) < gate.r) {
            next++
            api.objective(next, true)
            api.signal(gate.id, 2)
            api.signal(gates[next]?.id ?? dock.id, 1)
            api.burst(gate.x, gate.y, 'good')
          }
          return
        }
        const v = core.linvel()
        const settled =
          api.heldId !== 'core' &&
          Math.hypot(p.x - dock.x, p.y - dock.y) < dock.r * 0.8 &&
          Math.hypot(v.x, v.y) < 0.4
        const before = Math.ceil(HOLD - hold)
        hold = settled ? hold + api.dt : 0
        const now = Math.ceil(HOLD - hold)
        if (before !== now) api.objective(3, false, settled ? `${now} s` : undefined)
        if (hold >= HOLD) {
          api.objective(3, true)
          api.signal(dock.id, 2)
          api.succeed()
        }
      },
      impact(api, { id, hazard }) {
        if (!hazard || api.time - lastShock < 0.7) return
        lastShock = api.time
        api.damage(20, id, 'Barrier contact')
      },
    }
  },
}

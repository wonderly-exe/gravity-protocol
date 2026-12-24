import { DOWN } from '@/lib/math'
import type { ExperimentDef, Point } from '../types'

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

/** Safe way round each barrier, one leg per gate and then the dock. */
const route: Point[][] = [
  [[-5, 0.6], [-5, 6.2], [-1.2, 6.2]],
  [[-0.8, 6.2], [-0.8, 1.8], [2.8, 1.8]],
  [[3, 1.8], [5, 5.5]],
]

export const zeroPoint: ExperimentDef = {
  id: 'zero-point',
  code: '01',
  title: 'Zero Point',
  sector: 'Sector A, core transfer',
  summary: 'The reactor core is too heavy to lift. Take away its weight, then carry it to the dock.',
  instructions: [
    'Press Zero g (or the Z key). The core is too heavy to move until you do.',
    'Press and hold the core, then drag it through the lit ring, and then through the second one.',
    'Drag it into the round dock on the right, stop, and let go. It must float there for two seconds.',
  ],
  failure: 'Every touch on an energized barrier costs integrity. At zero, the core is lost.',
  hint: [
    'Go over the first barrier and under the second. Follow the arrows.',
    'Drag slowly and straight. The core keeps drifting after you stop, so leave room before each barrier.',
    'In the dock, hold the core still for a moment before you let go.',
  ],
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
      guide(api) {
        const p = api.body('core')?.translation()
        const held = api.heldId === 'core'
        const here: Point | undefined = p && [p.x, p.y]
        const path = route[next]
        if (api.strength > 0)
          return { text: weightless ? 'Gravity is back on. Press Zero g (Z) again' : 'Press Zero g (Z) to make the core weightless', cue: 'zero', path }
        const gate = gates[next]
        if (gate) {
          if (!held) return { text: 'Press and hold the glowing core, then drag it', target: here, path }
          return {
            text: next === 0 ? 'Drag the core up, over the barrier, through the lit ring' : 'Now go down, under the second barrier, through the lit ring',
            target: [gate.x, gate.y], path,
          }
        }
        const inside = p !== undefined && Math.hypot(p.x - dock.x, p.y - dock.y) < dock.r * 0.8
        if (held) return { text: inside ? 'Hold it still, then let go' : 'Drag the core into the round dock on the right', target: [dock.x, dock.y], path }
        if (inside) return { text: hold > 0 ? 'Hands off. Let it float' : 'It is drifting. Catch it and stop it in the dock', target: [dock.x, dock.y] }
        return { text: 'Press and hold the core again, and bring it to the dock', target: here, path }
      },
      impact(api, { id, hazard }) {
        if (!hazard || api.time - lastShock < 0.7) return
        lastShock = api.time
        api.damage(20, id, 'Barrier contact')
      },
    }
  },
}

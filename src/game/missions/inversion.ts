import { DOWN } from '@/lib/math'
import type { ExperimentDef } from '../types'

export const INVERSION = {
  /** Shelf tops sit at `top`; pads are painted on them. */
  shelves: [
    { x: -4.6, width: 4.4, top: 3.2 },
    { x: 4.6, width: 4.4, top: 3.2 },
  ],
  pads: [
    { id: 'pad-1', x: -4.4, y: 3.2 },
    { id: 'pad-2', x: 3.5, y: 3.2 },
    { id: 'pad-3', x: 5.7, y: 3.2 },
  ],
  padHalf: 0.85,
  crate: 0.95,
  crates: [-1.35, 0, 1.35],
}

const SAFE_SPEED = 8
const HOLD = 1.2

export const inversion: ExperimentDef = {
  id: 'inversion',
  code: '02',
  title: 'Inversion',
  sector: 'Sector B, cargo deck',
  summary: 'Three sealed crates belong on the upper deck. Nothing here can lift them, except falling upward.',
  instructions: [
    'The tether can slide a crate sideways but never lift one. Zero g is locked out.',
    'Invert the field to drop the crates onto the ceiling, slide them above the pads, then invert again.',
    'A hit above 8 m/s cracks the seal. Lower the field strength before you let them fall.',
  ],
  failure: 'Hard impacts drain seal integrity. At zero, the cargo is lost.',
  objectives: ['Invert the field', 'Land a crate on each pad', 'Hold steady under normal gravity'],
  par: 32,
  limit: 150,
  integrityLabel: 'Seal integrity',
  gravity: { strength: 1, angle: DOWN, min: 0.3, max: 1.5, vector: false, zero: false, invert: true },
  tether: { maxAccel: 2.4 },
  bodies: INVERSION.crates.map((x, i) => ({ id: `crate-${i + 1}`, kind: 'crate', position: [x, 0.5, 0], planar: true })),
  create() {
    let hold = 0
    let inverted = false
    let filled = 0
    return {
      step(api) {
        const first = api.body('crate-1')
        if (!first) return
        let count = 0
        let calm = true
        for (let i = 1; i <= 3; i++) {
          const crate = api.body(`crate-${i}`)
          if (!crate) return
          const p = crate.translation()
          const v = crate.linvel()
          if (!inverted && p.y > 5) {
            inverted = true
            api.objective(0, true)
            for (const pad of INVERSION.pads) api.signal(pad.id, 1)
          }
          if (Math.hypot(v.x, v.y) > 0.25 || api.heldId === `crate-${i}`) calm = false
        }
        for (const pad of INVERSION.pads) {
          let occupied = false
          for (let i = 1; i <= 3; i++) {
            const p = api.body(`crate-${i}`)!.translation()
            if (Math.abs(p.x - pad.x) < INVERSION.padHalf && Math.abs(p.y - pad.y - INVERSION.crate / 2) < 0.3) occupied = true
          }
          if (occupied) count++
          if (inverted) api.signal(pad.id, occupied ? 2 : 1)
        }
        if (count !== filled) {
          filled = count
          api.objective(1, count === 3, `${count} / 3`)
        }
        hold = count === 3 && calm ? hold + api.dt : 0
        if (hold >= HOLD) {
          api.objective(2, true)
          api.succeed()
        }
      },
      impact(api, { id, speed }) {
        if (speed > SAFE_SPEED) api.damage(Math.round((speed - SAFE_SPEED) * 8) + 2, id, `Impact ${speed.toFixed(1)} m/s`)
      },
    }
  },
}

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
/** Strongest field at which a full-height fall, or the shorter one onto a shelf, stays under SAFE_SPEED. */
const SOFT = 0.36
const SOFT_DROP = 0.8
/** Outside crates first, so none has to pass another. */
const order = [0, 2, 1]

export const inversion: ExperimentDef = {
  id: 'inversion',
  code: '02',
  title: 'Inversion',
  sector: 'Sector B, cargo deck',
  summary: 'Three sealed crates belong on the upper deck. Nothing here can lift them, except falling upward.',
  instructions: [
    'Drag the strength slider all the way down, so the crates land softly.',
    'Press Invert (or the F key). The crates fall up and rest on the ceiling.',
    'Drag each crate sideways until it is above a lit pad, then press Invert again to drop them.',
  ],
  failure: 'Hard impacts drain seal integrity. At zero, the cargo is lost.',
  hint: [
    'Set the strength to its lowest before the first flip, and leave it there. At full strength every landing does damage.',
    'Do the outside crates first: left crate to the left pad, right crate to the far right pad. Then the middle one.',
    'If a crate misses its pad, just invert again and correct it. There is no limit on flips.',
  ],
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
      guide(api) {
        const crates = [1, 2, 3]
          .map((i) => ({ id: `crate-${i}`, p: api.body(`crate-${i}`)?.translation() }))
          .flatMap(({ id, p }) => (p ? [{ id, x: p.x, y: p.y }] : []))
          .sort((a, b) => a.x - b.x)
        const above = order.flatMap((i) => {
          const crate = crates[i]
          const pad = INVERSION.pads[i]!
          return crate && Math.abs(crate.x - pad.x) > INVERSION.padHalf * 0.7 ? [{ crate, pad }] : []
        })
        if (api.angle > 0) {
          if (crates.some((c) => c.y < 7)) return { text: 'Wait for the crates to reach the ceiling' }
          const job = above.find((a) => a.crate.id === api.heldId) ?? above[0]
          if (job) {
            const { crate, pad } = job
            const held = api.heldId === crate.id
            return {
              text: held ? `Slide it ${pad.x < crate.x ? 'left' : 'right'}, until it is above the lit pad` : 'Press and hold this crate, then drag it sideways',
              target: held ? [pad.x, crate.y] : [crate.x, crate.y],
              path: [[crate.x, crate.y - 0.75], [pad.x, crate.y - 0.75], [pad.x, pad.y + 0.6]],
            }
          }
          if (api.strength > SOFT_DROP) return { text: 'Drag the strength slider all the way down first', cue: 'strength' }
          return { text: 'All three are lined up. Press Invert (F) to drop them', cue: 'invert' }
        }
        if (filled === 3) return { text: 'Hands off. Let them settle' }
        if (inverted && crates.some((c) => c.y > 4.2)) return { text: 'Wait for the crates to land' }
        if (api.strength > SOFT) return { text: 'Drag the strength slider all the way down, for soft landings', cue: 'strength' }
        return { text: inverted ? 'A crate missed its pad. Press Invert (F) and line it up again' : 'Press Invert (F). The crates will fall up to the ceiling', cue: 'invert' }
      },
      impact(api, { id, speed }) {
        if (speed > SAFE_SPEED) api.damage(Math.round((speed - SAFE_SPEED) * 8) + 2, id, `Impact ${speed.toFixed(1)} m/s`)
      },
    }
  },
}

import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { AdditiveBlending, DoubleSide, MeshBasicMaterial, TorusGeometry, type Color } from 'three'
import { runtime, stageLight } from '@/game/runtime'
import { smoothing } from '@/lib/math'
import { CHAMBER } from '@/physics/catalog'
import { G } from '@/physics/Director'
import { Boxes, type BoxSpec } from './Boxes'
import { hdr, materials, palette } from './materials'

const { halfX: X, height: H, halfZ: Z } = CHAMBER

const side = () => new MeshBasicMaterial({ color: '#0a1a24' })
const dim = hdr(palette.cyan, 0.07)

/** Coil stacks on the four corners. Each strip belongs to one wall of the chamber. */
const coil = new TorusGeometry(0.62, 0.1, 8, 32)

export function Chamber() {
  const m = materials()
  /** One emitter per wall: it glows in proportion to how strongly the field pulls toward it. */
  const emitters = useMemo(() => ({ down: side(), up: side(), left: side(), right: side() }), [])
  const glass = useMemo(() => new MeshBasicMaterial({
    color: '#5fb8dc', transparent: true, opacity: 0.018, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
  }), [])

  const parts = useMemo(() => {
    const frame: BoxSpec[] = []
    const posts: BoxSpec[] = []
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) posts.push({ p: [sx * (X + 0.2), H / 2, sz * (Z + 0.2)], s: [0.36, H + 0.8, 0.36] })
      frame.push({ p: [sx * (X + 0.2), H + 0.3, 0], s: [0.4, 0.5, Z * 2 + 0.8] })
      frame.push({ p: [sx * (X + 1.1), -0.6, 0], s: [1.9, 1.1, Z * 2 + 1.4] })
      frame.push({ p: [sx * (X + 0.95), H + 0.5, 0], s: [1.6, 0.7, 2.6] })
    }
    for (const sz of [-1, 1]) frame.push({ p: [0, H + 0.3, sz * (Z + 0.2)], s: [X * 2 + 0.8, 0.5, 0.4] })
    // Ceiling truss leaves gaps for the overhead light.
    for (let i = 0; i < 7; i++) frame.push({ p: [-X + 1 + i * 2, H + 0.32, 0], s: [0.22, 0.42, Z * 2] })
    const lip: BoxSpec[] = [
      { p: [0, -0.18, Z + 0.42], s: [X * 2 + 0.6, 0.22, 0.05] },
    ]
    const y = 0.06
    const strips = {
      down: [
        { p: [0, y, -Z + 0.08], s: [X * 2 - 0.4, 0.05, 0.08] }, { p: [0, y - 0.05, Z + 0.36], s: [X * 2, 0.05, 0.1] },
      ],
      up: [
        { p: [0, H - y, -Z + 0.08], s: [X * 2 - 0.4, 0.05, 0.08] }, { p: [0, H + 0.06, Z + 0.42], s: [X * 2, 0.05, 0.06] },
      ],
      left: [
        { p: [-X + 0.05, H / 2, -Z + 0.08], s: [0.05, H - 0.4, 0.08] }, { p: [-X - 0.2, H / 2, Z + 0.4], s: [0.06, H - 0.6, 0.05] },
      ],
      right: [
        { p: [X - 0.05, H / 2, -Z + 0.08], s: [0.05, H - 0.4, 0.08] }, { p: [X + 0.2, H / 2, Z + 0.4], s: [0.06, H - 0.6, 0.05] },
      ],
    } satisfies Record<string, BoxSpec[]>
    return { frame, posts, lip, strips }
  }, [])

  useFrame((_, dt) => {
    const { x, y } = runtime.field
    const k = smoothing(dt, 0.06)
    const drive = (material: MeshBasicMaterial, pull: number) => {
      const level = (0.05 + Math.max(0, pull / G) * 1.9 + stageLight.surge * 0.5) * stageLight.power
      const c: Color = material.color
      c.r += (dim.r + palette.cyan.r * level - c.r) * k
      c.g += (dim.g + palette.cyan.g * level - c.g) * k
      c.b += (dim.b + palette.cyan.b * level - c.b) * k
    }
    drive(emitters.down, -y)
    drive(emitters.up, y)
    drive(emitters.left, -x)
    drive(emitters.right, x)
  })

  return (
    <group>
      <mesh position={[0, -0.3, 0]} receiveShadow material={m.deck}><boxGeometry args={[X * 2 + 0.8, 0.6, Z * 2 + 0.8]} /></mesh>
      <mesh position={[0, -0.92, 0]} material={m.dark}><boxGeometry args={[X * 2 + 2, 0.66, Z * 2 + 2]} /></mesh>
      <Boxes items={parts.lip} material={m.hazard} />
      <Boxes items={parts.frame} material={m.hull} />
      <Boxes items={parts.posts} material={m.frame} />
      {(Object.keys(parts.strips) as (keyof typeof parts.strips)[]).map((key) => (
        <Boxes key={key} items={parts.strips[key]} material={emitters[key]} />
      ))}
      {[-1, 1].map((sx) =>
        [0, 1].map((top) => (
          <group key={`${sx}${top}`} position={[sx * (X + 1.1), top ? H - 0.75 : 0.35, 0]}>
            <mesh material={m.dark} position={[0, 0.2, 0]}><cylinderGeometry args={[0.42, 0.42, 1.3, 20]} /></mesh>
            {[0, 1, 2].map((i) => (
              <mesh key={i} geometry={coil} material={i === 1 ? (top ? emitters.up : emitters.down) : m.pipe}
                rotation={[Math.PI / 2, 0, 0]} position={[0, -0.15 + i * 0.34, 0]} />
            ))}
          </group>
        )),
      )}
      {/* Back pane only. A front pane would sit between the player and every object. */}
      <mesh position={[0, H / 2, -Z]} material={glass} raycast={() => null}><planeGeometry args={[X * 2, H]} /></mesh>
    </group>
  )
}

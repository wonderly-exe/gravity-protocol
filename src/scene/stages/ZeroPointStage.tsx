import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { ZERO_POINT } from '@/game/missions/zeroPoint'
import { geo } from '../geometries'
import { materials } from '../materials'
import { useSignalMaterial } from './useSignalMaterial'

const DEPTH = 1.7
const THICK = 0.42

function Barrier({ id, x, y, height, tip }: (typeof ZERO_POINT.barriers)[number]) {
  const m = materials()
  const end = (tip === 'top' ? 1 : -1) * (height / 2)
  return (
    <RigidBody type="fixed" colliders={false} position={[x, y, 0]} userData={{ hazard: id }} restitution={0.5}>
      <CuboidCollider args={[THICK / 2, height / 2, DEPTH]} />
      <mesh geometry={geo.unitBox} material={m.hull} scale={[THICK, height, DEPTH * 2]} castShadow receiveShadow />
      <mesh geometry={geo.unitBox} material={m.hazard} scale={[THICK + 0.06, 0.34, DEPTH * 2 + 0.06]} position={[0, end * 0.86, 0]} />
      {/* Energized conductors: the glowing lines are what you must not touch. */}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={geo.unitBox} material={m.lampOrange} scale={[0.05, height - 0.1, 0.05]} position={[s * (THICK / 2 + 0.02), 0, DEPTH + 0.02]} />
      ))}
      <mesh geometry={geo.unitBox} material={m.lampOrange} scale={[THICK + 0.08, 0.06, DEPTH * 2 + 0.1]} position={[0, end, 0]} />
    </RigidBody>
  )
}

function Gate({ id, x, y, r }: (typeof ZERO_POINT.gates)[number]) {
  const m = materials()
  const light = useSignalMaterial(id)
  // Turned part-way toward the camera so the opening reads as a ring, not a line.
  return (
    <group position={[x, y, 0]} rotation={[0, 1.05, 0]} scale={r}>
      <mesh material={m.frame} castShadow><torusGeometry args={[1, 0.06, 10, 56]} /></mesh>
      <mesh material={light}><torusGeometry args={[0.93, 0.022, 8, 56]} /></mesh>
    </group>
  )
}

function Dock() {
  const { x, y, r, id } = ZERO_POINT.dock
  const m = materials()
  const light = useSignalMaterial(id)
  const field = useSignalMaterial(id, 'goal', 0.1)
  const ticks = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), [])
  return (
    <group position={[x, y, 0]}>
      <mesh material={field} position={[0, 0, -0.7]}><circleGeometry args={[r, 48]} /></mesh>
      <mesh material={light} position={[0, 0, -0.7]}><torusGeometry args={[r, 0.035, 8, 64]} /></mesh>
      <mesh material={m.frame} position={[0, 0, -0.85]} castShadow><torusGeometry args={[r + 0.2, 0.13, 10, 48]} /></mesh>
      {ticks.map((a) => (
        <mesh key={a} geometry={geo.unitBox} material={light} position={[Math.cos(a) * (r + 0.2), Math.sin(a) * (r + 0.2), -0.7]}
          rotation={[0, 0, a]} scale={[0.16, 0.03, 0.03]} />
      ))}
      <mesh geometry={geo.unitBox} material={m.hull} position={[1.55, 0, -0.85]} scale={[0.95, 0.5, 0.5]} />
    </group>
  )
}

export function ZeroPointStage() {
  const m = materials()
  const [x] = ZERO_POINT.start
  return (
    <>
      {ZERO_POINT.barriers.map((b) => <Barrier key={b.id} {...b} />)}
      {ZERO_POINT.gates.map((g) => <Gate key={g.id} {...g} />)}
      <Dock />
      <mesh geometry={geo.cylinder} material={m.frame} position={[x, 0.02, 0]} scale={[0.95, 0.05, 0.95]} receiveShadow />
      <mesh material={m.lampCyan} position={[x, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.82, 0.018, 6, 48]} /></mesh>
    </>
  )
}

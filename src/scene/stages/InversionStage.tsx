import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { INVERSION } from '@/game/missions/inversion'
import { CHAMBER } from '@/physics/catalog'
import { geo } from '../geometries'
import { materials } from '../materials'
import { useSignalMaterial } from './useSignalMaterial'

const THICK = 0.34
const DEPTH = 1.35

function Shelf({ x, width, top }: (typeof INVERSION.shelves)[number]) {
  const m = materials()
  const inner = -Math.sign(x) * (width / 2)
  return (
    <RigidBody type="fixed" colliders={false} position={[x, top - THICK / 2, 0]} friction={0.4}>
      <CuboidCollider args={[width / 2, THICK / 2, DEPTH]} />
      <mesh geometry={geo.unitBox} material={m.deck} scale={[width, THICK, DEPTH * 2]} castShadow receiveShadow />
      <mesh geometry={geo.unitBox} material={m.hazard} scale={[0.05, THICK, DEPTH * 2]} position={[inner, 0, 0]} />
      <mesh geometry={geo.unitBox} material={m.frame} scale={[width, 0.1, 0.1]} position={[0, -THICK / 2 - 0.05, DEPTH - 0.1]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={geo.unitBox} material={m.frame} scale={[0.16, top - THICK, 0.16]}
          position={[s * (width / 2 - 0.2), -top / 2, -DEPTH + 0.15]} />
      ))}
    </RigidBody>
  )
}

function Pad({ id, x, y }: (typeof INVERSION.pads)[number]) {
  const light = useSignalMaterial(id)
  const column = useSignalMaterial(id, 'goal', 0.05)
  const w = INVERSION.padHalf * 2
  const rise = CHAMBER.height - y
  return (
    <group position={[x, y + 0.012, 0]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={geo.unitBox} material={light} scale={[w, 0.02, 0.05]} position={[0, 0, s * 0.8]} />
          <mesh geometry={geo.unitBox} material={light} scale={[0.05, 0.02, 1.6]} position={[s * (w / 2), 0, 0]} />
          {/* Matching marks on the ceiling show where to line a crate up before dropping it. */}
          <mesh geometry={geo.unitBox} material={light} scale={[0.05, 0.03, 1.2]} position={[s * (w / 2), rise - 0.04, 0]} />
        </group>
      ))}
      <mesh geometry={geo.unitBox} material={column} scale={[w, rise, 0.01]} position={[0, rise / 2, -0.85]} />
    </group>
  )
}

export function InversionStage() {
  return (
    <>
      {INVERSION.shelves.map((s) => <Shelf key={s.x} {...s} />)}
      {INVERSION.pads.map((p) => <Pad key={p.id} {...p} />)}
    </>
  )
}

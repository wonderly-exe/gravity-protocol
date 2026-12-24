import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { CHAMBER } from './catalog'

const T = 1
const { halfX, height, halfZ } = CHAMBER
const mid = height / 2

/** Thick static walls, so nothing tunnels out even at the highest throw speed. */
export function ChamberColliders() {
  return (
    <RigidBody type="fixed" colliders={false} friction={0.5} restitution={0.2}>
      <CuboidCollider args={[halfX + T, T, halfZ + T]} position={[0, -T, 0]} />
      <CuboidCollider args={[halfX + T, T, halfZ + T]} position={[0, height + T, 0]} />
      <CuboidCollider args={[T, mid + T, halfZ + T]} position={[-halfX - T, mid, 0]} />
      <CuboidCollider args={[T, mid + T, halfZ + T]} position={[halfX + T, mid, 0]} />
      <CuboidCollider args={[halfX + T, mid + T, T]} position={[0, mid, -halfZ - T]} />
      <CuboidCollider args={[halfX + T, mid + T, T]} position={[0, mid, halfZ + T]} />
    </RigidBody>
  )
}

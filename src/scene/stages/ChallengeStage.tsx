import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import type { Group } from 'three'
import { CHALLENGE } from '@/game/missions/challenge'
import { useGame } from '@/game/store'
import { smoothing } from '@/lib/math'
import { CHAMBER } from '@/physics/catalog'
import { geo } from '../geometries'
import { materials } from '../materials'
import { useSignalMaterial } from './useSignalMaterial'

const R = CHALLENGE.targetRadius

function Emitter({ id, x, y }: (typeof CHALLENGE.targets)[number]) {
  const m = materials()
  const light = useSignalMaterial(id, 'hostile')
  const rotor = useRef<Group>(null)
  const scale = useRef(1)
  useFrame((_, dt) => {
    if (!rotor.current) return
    const alive = useGame.getState().signals[id] !== 2
    scale.current += ((alive ? 1 : 0.45) - scale.current) * smoothing(dt, 0.1)
    rotor.current.scale.setScalar(scale.current)
    if (alive) rotor.current.rotation.z += dt * 1.1
  })
  return (
    <group position={[x, y, 0]}>
      <mesh geometry={geo.unitBox} material={m.frame} scale={[0.12, 0.12, CHAMBER.halfZ]} position={[0, 0, -CHAMBER.halfZ / 2 - 0.1]} />
      <group ref={rotor}>
        <mesh material={m.dark} castShadow><torusGeometry args={[R * 0.86, 0.1, 8, 40]} /></mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} material={light} rotation={[0, 0, (i / 3) * Math.PI * 2]}><torusGeometry args={[R, 0.045, 8, 20, 1.5]} /></mesh>
        ))}
        <mesh geometry={geo.crystal} material={light} scale={0.42} />
      </group>
    </group>
  )
}

export function ChallengeStage() {
  const m = materials()
  const { plate, line, rack } = CHALLENGE
  return (
    <>
      {CHALLENGE.targets.map((t) => <Emitter key={t.id} {...t} />)}
      <RigidBody type="fixed" colliders={false} position={[plate.x, plate.y, 0]} restitution={0.5}>
        <CuboidCollider args={[0.18, plate.height / 2, 1.2]} />
        <mesh geometry={geo.unitBox} material={m.hull} scale={[0.36, plate.height, 2.4]} castShadow receiveShadow />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={geo.unitBox} material={m.hazard} scale={[0.4, 0.2, 2.44]} position={[0, s * (plate.height / 2 - 0.1), 0]} />
        ))}
      </RigidBody>
      {/* Launch line: the tether cannot reach past this. */}
      {Array.from({ length: 20 }, (_, i) => (
        <mesh key={i} geometry={geo.unitBox} material={m.lampIce} scale={[0.03, 0.16, 0.03]} position={[line, 0.2 + i * 0.4, -0.6]} />
      ))}
      {rack.map((x) => (
        <mesh key={x} geometry={geo.cylinder} material={m.frame} scale={[0.4, 0.04, 0.4]} position={[x, 0.02, 0]} receiveShadow />
      ))}
    </>
  )
}

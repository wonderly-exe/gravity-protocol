import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, type Group, type PointLight } from 'three'
import { MeshBasicMaterial } from 'three'
import { ORBITAL } from '@/game/missions/orbital'
import { geo } from '../geometries'
import { hdr, materials, palette } from '../materials'
import { glowMap } from '../textures'
import { useSignalMaterial } from './useSignalMaterial'

const SEGMENTS = 48
const WALL = 0.3
const { outer, core, center, gateHalfAngle } = ORBITAL

function Node({ id, angle }: (typeof ORBITAL.gates)[number]) {
  const light = useSignalMaterial(id)
  const zone = useSignalMaterial(id, 'goal', 0.24)
  const arc = gateHalfAngle * 2
  return (
    <group rotation={[0, 0, angle - gateHalfAngle]}>
      <mesh material={light} position={[0, 0, 0.62]}><torusGeometry args={[outer + 0.12, 0.09, 8, 24, arc]} /></mesh>
      <mesh material={zone} position={[0, 0, -0.62]}><ringGeometry args={[2.3, outer, 24, 1, 0, arc]} /></mesh>
      {[0, arc].map((a) => (
        <mesh key={a} geometry={geo.unitBox} material={light} rotation={[0, 0, a]} scale={[0.5, 0.04, 0.04]}
          position={[Math.cos(a) * (outer - 0.2), Math.sin(a) * (outer - 0.2), -0.6]} />
      ))}
    </group>
  )
}

export function OrbitalStage() {
  const m = materials()
  const cage = useRef<Group>(null)
  const light = useRef<PointLight>(null)
  const walls = useMemo(() => {
    const half = Math.tan(Math.PI / SEGMENTS) * (outer + WALL) + 0.02
    return Array.from({ length: SEGMENTS }, (_, i) => {
      const a = (i / SEGMENTS) * Math.PI * 2
      return { a, x: Math.cos(a) * (outer + WALL), y: Math.sin(a) * (outer + WALL), half }
    })
  }, [])
  const glow = useMemo(() => new MeshBasicMaterial({
    map: glowMap(), color: hdr(palette.orange, 0.75), transparent: true, depthWrite: false, blending: AdditiveBlending,
  }), [])

  useFrame(({ clock }, dt) => {
    if (cage.current) cage.current.rotation.z += dt * 0.5
    if (light.current) light.current.intensity = 34 + Math.sin(clock.elapsedTime * 9) * 5
  })

  return (
    <group position={[center.x, center.y, 0]}>
      <RigidBody type="fixed" colliders={false} friction={0.2} restitution={0.15}>
        {walls.map(({ a, x, y, half }) => (
          <CuboidCollider key={a} args={[WALL, half, 0.8]} position={[x, y, 0]} rotation={[0, 0, a]} />
        ))}
        <mesh material={m.frame} castShadow receiveShadow position={[0, 0, -0.62]}><torusGeometry args={[outer + 0.17, 0.17, 10, 96]} /></mesh>
        <mesh material={m.frame} position={[0, 0, 0.62]}><torusGeometry args={[outer + 0.12, 0.09, 8, 96]} /></mesh>
        <mesh material={m.dark} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[outer + 0.02, outer + 0.02, 1.24, 96, 1, true]} /></mesh>
      </RigidBody>
      {ORBITAL.gates.map((g) => <Node key={g.id} {...g} />)}

      <RigidBody type="fixed" colliders={false} userData={{ hazard: 'reactor' }} restitution={0.6}>
        <CylinderCollider args={[0.8, core]} rotation={[Math.PI / 2, 0, 0]} />
      </RigidBody>
      <mesh geometry={geo.ball} material={m.dark} scale={[core * 0.72, core * 0.72, core * 0.5]} />
      <mesh material={glow} position={[0, 0, 0.1]} raycast={() => null}><planeGeometry args={[4.6, 4.6]} /></mesh>
      <mesh material={m.lampOrange}><torusGeometry args={[core, 0.045, 8, 64]} /></mesh>
      <group ref={cage}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          return (
            <mesh key={i} geometry={geo.unitBox} material={m.lampOrange} rotation={[0, 0, a]} scale={[0.34, 0.06, 0.06]}
              position={[Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.35]} />
          )
        })}
        <mesh material={m.pipe}><torusGeometry args={[core * 0.8, 0.09, 8, 48]} /></mesh>
      </group>
      <pointLight ref={light} color={palette.orange} distance={7} decay={2} position={[0, 0, 1]} />
    </group>
  )
}

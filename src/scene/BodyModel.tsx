import type { ThreeEvent } from '@react-three/fiber'
import { memo } from 'react'
import type { BodyKind } from '@/game/types'
import { catalog } from '@/physics/catalog'
import { tether } from '@/physics/tether'
import { geo } from './geometries'
import { materials } from './materials'
import { MeshBasicMaterial } from 'three'

const hitMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })

const reach = (kind: BodyKind) => {
  const s = catalog[kind].shape
  return s.type === 'box' ? s.size * 0.78 : s.type === 'cylinder' ? 0.68 : s.radius * 1.3
}

function Model({ kind }: { kind: BodyKind }) {
  const m = materials()
  switch (kind) {
    case 'cube': return <mesh geometry={geo.cube} material={m.cube} castShadow receiveShadow />
    case 'mass': return <mesh geometry={geo.mass} material={m.mass} castShadow receiveShadow />
    case 'crate': return <mesh geometry={geo.crate} material={m.crate} castShadow receiveShadow />
    case 'crystal': return <mesh geometry={geo.crystal} material={m.crystal} castShadow />
    case 'sphere': return <mesh geometry={geo.ball} material={m.chrome} scale={0.5} castShadow />
    case 'polymer':
      return (
        <group scale={0.44}>
          <mesh geometry={geo.ball} material={m.polymer} castShadow receiveShadow />
          <mesh geometry={geo.band} material={m.dark} scale={0.975} />
        </group>
      )
    case 'canister':
      return (
        <>
          <mesh geometry={geo.canister} material={m.canister} castShadow receiveShadow />
          <mesh geometry={geo.canisterCap} material={m.cap} position={[0, 0.49, 0]} castShadow />
          <mesh geometry={geo.canisterCap} material={m.dark} position={[0, -0.49, 0]} castShadow />
        </>
      )
    case 'core':
      return (
        <>
          <mesh geometry={geo.ball} material={m.coreShell} scale={0.5} castShadow />
          <mesh geometry={geo.band} material={m.lampCyan} scale={0.5} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geo.band} material={m.lampCyan} scale={[0.36, 0.36, 0.5]} position={[0, 0, 0.35]} />
          <mesh geometry={geo.coreRing} material={m.pipe} scale={0.84} castShadow />
        </>
      )
    case 'slug':
      return (
        <group scale={0.36}>
          <mesh geometry={geo.ball} material={m.slug} castShadow />
          <mesh geometry={geo.band} material={m.lampIce} scale={0.975} rotation={[Math.PI / 2, 0, 0]} />
        </group>
      )
    case 'orbA':
    case 'orbB':
      return (
        <group scale={0.4}>
          <mesh geometry={geo.ball} material={kind === 'orbA' ? m.orbA : m.orbB} castShadow />
          <mesh geometry={geo.band} material={kind === 'orbA' ? m.lampCyan : m.lampIce} scale={0.975} />
        </group>
      )
  }
}

/** Visible model plus a slightly larger invisible grab target, which makes touch dragging forgiving. */
export const BodyModel = memo(function BodyModel({ id, kind }: { id: string; kind: BodyKind }) {
  const grab = (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.button !== 0) return
    if (tether.grab(id, e.point)) e.stopPropagation()
  }
  return (
    <>
      <Model kind={kind} />
      <mesh
        geometry={geo.ball}
        material={hitMaterial}
        scale={reach(kind)}
        onPointerDown={grab}
        onPointerOver={() => document.body.classList.add('can-grab')}
        onPointerOut={() => document.body.classList.remove('can-grab')}
      />
    </>
  )
})

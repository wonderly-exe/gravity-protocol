import { useLayoutEffect, useRef } from 'react'
import { Euler, Matrix4, Quaternion, Vector3, type BufferGeometry, type InstancedMesh, type Material } from 'three'
import type { Vec3 } from '@/game/types'
import { geo } from './geometries'

export interface BoxSpec {
  p: Vec3
  s: Vec3
  r?: Vec3
}

const m = new Matrix4()
const q = new Quaternion()
const e = new Euler()
const p = new Vector3()
const s = new Vector3()

/** Static architecture as one draw call per material. */
export function Boxes({
  items, material, geometry = geo.unitBox, cast = false, receive = false,
}: {
  items: BoxSpec[]
  material: Material
  geometry?: BufferGeometry
  cast?: boolean
  receive?: boolean
}) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    items.forEach((item, i) => {
      q.setFromEuler(e.set(...(item.r ?? [0, 0, 0])))
      mesh.setMatrixAt(i, m.compose(p.set(...item.p), q, s.set(...item.s)))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={cast} receiveShadow={receive} raycast={() => null} />
}

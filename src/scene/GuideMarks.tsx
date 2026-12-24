import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type InstancedMesh, type Mesh, MeshBasicMaterial, Object3D, Shape, ShapeGeometry } from 'three'
import { hintUnlocked } from '@/game/progress'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import type { Point } from '@/game/types'
import { hdr, palette } from './materials'

const MAX_ARROWS = 64
const SPACING = 0.42
const DEPTH = 0.75
const ignore = () => null
const slot = new Object3D()

const arrowGeometry = () =>
  new ShapeGeometry(new Shape().moveTo(0.14, 0).lineTo(-0.1, 0.13).lineTo(-0.03, 0).lineTo(-0.1, -0.13).closePath())

/** Lays arrows along the route at `offset`, returning how many were placed. */
const layArrows = (mesh: InstancedMesh, path: Point[], offset: number) => {
  let count = 0
  let along = offset
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]!
    const [bx, by] = path[i]!
    const length = Math.hypot(bx - ax, by - ay)
    for (; along < length && count < MAX_ARROWS; along += SPACING) {
      const t = along / length
      slot.position.set(ax + (bx - ax) * t, ay + (by - ay) * t, DEPTH)
      slot.rotation.set(0, 0, Math.atan2(by - ay, bx - ax))
      slot.updateMatrix()
      mesh.setMatrixAt(count++, slot.matrix)
    }
    along -= length
  }
  return count
}

/** Marks the object or place the current step is about, and the route once the hint is unlocked. */
export function GuideMarks() {
  const ring = useRef<Mesh>(null)
  const arrows = useRef<InstancedMesh>(null)
  const arrow = useMemo(arrowGeometry, [])
  const material = useMemo(() => new MeshBasicMaterial({
    color: hdr(palette.cyan, 1.4), transparent: true, opacity: 0.9, depthTest: false, depthWrite: false,
  }), [])

  useFrame(({ clock }) => {
    if (!ring.current || !arrows.current) return
    const s = useGame.getState()
    const guide = s.phase === 'play' && s.outcome === 'running' && s.mode !== 'sandbox' ? runtime.guide : null
    const time = clock.elapsedTime

    ring.current.visible = guide?.target !== undefined
    if (guide?.target) {
      ring.current.position.set(guide.target[0], guide.target[1], DEPTH)
      ring.current.scale.setScalar(0.85 + Math.sin(time * 5) * 0.08)
      ring.current.rotation.z = time * 0.8
    }

    const path = guide?.path && s.hintOpen && s.mode !== 'sandbox' && hintUnlocked(s.progress, s.mode) ? guide.path : null
    arrows.current.visible = path !== null
    if (path) {
      arrows.current.count = layArrows(arrows.current, path, (time * 0.9) % SPACING)
      arrows.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <mesh ref={ring} material={material} raycast={ignore} renderOrder={5} visible={false}>
        <ringGeometry args={[0.92, 1, 4, 1]} />
      </mesh>
      <instancedMesh ref={arrows} args={[arrow, material, MAX_ARROWS]} raycast={ignore} renderOrder={5} frustumCulled={false} visible={false} />
    </>
  )
}

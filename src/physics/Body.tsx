import {
  BallCollider, ConvexHullCollider, CuboidCollider, CylinderCollider, RigidBody, type RapierRigidBody,
} from '@react-three/rapier'
import { memo, useEffect, useMemo, useRef } from 'react'
import { Vector3 } from 'three'
import type { BodySpec } from '@/game/types'
import { BodyModel } from '@/scene/BodyModel'
import { crystalPoints } from '@/scene/geometries'
import { catalog, type Shape } from './catalog'
import { tracked } from './registry'
import { tether } from './tether'

function ShapeCollider({ shape }: { shape: Shape }) {
  switch (shape.type) {
    case 'box': {
      const h = shape.size / 2
      return <CuboidCollider args={[h, h, h]} />
    }
    case 'ball':
      return <BallCollider args={[shape.radius]} />
    case 'cylinder':
      return <CylinderCollider args={[shape.height / 2, shape.radius]} />
    case 'crystal':
      return <ConvexHullCollider args={[crystalPoints(shape.radius)]} />
  }
}

export const Body = memo(function Body({ spec }: { spec: BodySpec }) {
  const ref = useRef<RapierRigidBody>(null)
  const profile = catalog[spec.kind]
  const rotation = useMemo<[number, number, number]>(
    () => (spec.planar ? [0, 0, 0] : [spec.position[0] * 0.7, spec.position[1], spec.position[2]]),
    [spec],
  )

  useEffect(() => {
    const body = ref.current
    if (!body) return
    tracked.set(spec.id, { id: spec.id, kind: spec.kind, body, expected: new Vector3() })
    return () => {
      tracked.delete(spec.id)
      if (tether.id === spec.id) tether.release()
    }
  }, [spec])

  return (
    <RigidBody
      ref={ref}
      colliders={false}
      position={spec.position}
      rotation={rotation}
      density={profile.density}
      friction={profile.friction}
      restitution={profile.restitution}
      linearDamping={profile.linearDamping}
      angularDamping={0.15}
      enabledTranslations={spec.planar ? [true, true, false] : [true, true, true]}
      enabledRotations={spec.planar ? [false, false, true] : [true, true, true]}
      ccd
    >
      <ShapeCollider shape={profile.shape} />
      <BodyModel id={spec.id} kind={spec.kind} />
    </RigidBody>
  )
})

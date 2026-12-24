import type { RapierRigidBody } from '@react-three/rapier'
import { Vector3 } from 'three'
import type { BodyKind } from '@/game/types'

export interface TrackedBody {
  id: string
  kind: BodyKind
  body: RapierRigidBody
  /** Velocity before the step, plus what gravity and the tether will add during it. */
  expected: Vector3
}

export const tracked = new Map<string, TrackedBody>()

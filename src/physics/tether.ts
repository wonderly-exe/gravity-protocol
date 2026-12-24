import { Plane, Raycaster, Vector2, Vector3, type Camera } from 'three'
import { useGame } from '@/game/store'
import { runtime } from '@/game/runtime'
import { tetherRules } from '@/game/missions'
import { clamp } from '@/lib/math'
import { CHAMBER } from './catalog'
import { tracked } from './registry'

/** Approach speed per metre of distance, before braking limits apply (1/s). */
const APPROACH = 11
/** How quickly velocity errors are corrected (1/s). */
const RESPONSE = 24
/** Share of the force limit reserved for braking, so a weak tether still arrives without overshoot. */
const BRAKING = 0.7
const RELEASE_SPEED = 17

const raycaster = new Raycaster()
const plane = new Plane(new Vector3(0, 0, 1), 0)
const pointer = new Vector2()
const hit = new Vector3()
const pull = new Vector3()

/**
 * The drag tool. It accelerates the held body toward the pointer with a capped force, so mass, gravity and collisions all still apply to whatever is being held.
 */
export const tether = {
  id: null as string | null,
  target: new Vector3(),
  offset: new Vector3(),
  depth: 0,

  grab(id: string, point: Vector3) {
    const { mode, phase, outcome, menuOpen, setHeld } = useGame.getState()
    const entry = tracked.get(id)
    if (!entry || phase !== 'play' || outcome !== 'running' || menuOpen || !tetherRules(mode)) return false
    const p = entry.body.translation()
    this.id = id
    this.depth = p.z
    this.target.set(p.x, p.y, p.z)
    // Keep the grab point under the pointer. The plane passes through the body, not its surface.
    this.offset.set(p.x - point.x, p.y - point.y, 0)
    entry.body.wakeUp()
    setHeld(id)
    return true
  },

  aim(clientX: number, clientY: number, camera: Camera, element: HTMLElement) {
    if (!this.id) return
    const r = element.getBoundingClientRect()
    pointer.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2)
    raycaster.setFromCamera(pointer, camera)
    plane.constant = -this.depth
    if (!raycaster.ray.intersectPlane(plane, hit)) return
    this.target.set(
      clamp(hit.x + this.offset.x, -CHAMBER.halfX + 0.3, CHAMBER.halfX - 0.3),
      clamp(hit.y + this.offset.y, 0.3, CHAMBER.height - 0.3),
      this.depth,
    )
  },

  push(delta: number) {
    if (this.id && !useGame.getState().bodies.find((b) => b.id === this.id)?.planar) {
      this.depth = clamp(this.depth + delta, -CHAMBER.halfZ + 0.5, CHAMBER.halfZ - 0.5)
      this.target.z = this.depth
    }
  },

  release() {
    if (!this.id) return
    this.id = null
    runtime.tetherLoad = 0
    useGame.getState().setHeld(null)
  },

  /** Applies one step of tether force. Returns the velocity change it causes. */
  step(dt: number, out: Vector3) {
    out.set(0, 0, 0)
    const entry = this.id ? tracked.get(this.id) : undefined
    if (!entry) {
      if (this.id) this.release()
      return out
    }
    const rules = tetherRules(useGame.getState().mode)
    const p = entry.body.translation()
    const v = entry.body.linvel()
    if (!rules || (rules.releaseX !== undefined && p.x > rules.releaseX)) {
      this.release()
      const exit = Math.hypot(v.x, v.y, v.z)
      if (exit > RELEASE_SPEED) {
        const k = RELEASE_SPEED / exit
        entry.body.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, true)
        entry.expected.multiplyScalar(k)
      }
      return out
    }
    pull.set(this.target.x - p.x, this.target.y - p.y, this.target.z - p.z)
    const distance = pull.length()
    // Never move faster than the tether can stop within the remaining distance.
    const speed = Math.min(distance * APPROACH, Math.sqrt(2 * rules.maxAccel * BRAKING * distance))
    if (distance > 1e-4) pull.multiplyScalar(speed / distance)
    pull.set((pull.x - v.x) * RESPONSE, (pull.y - v.y) * RESPONSE, (pull.z - v.z) * RESPONSE)
    // Cancel gravity as far as the force limit allows, so held objects do not sag.
    pull.sub(runtime.field)
    const wanted = pull.length()
    if (wanted > rules.maxAccel) pull.setLength(rules.maxAccel)
    runtime.tetherLoad = Math.min(1, wanted / rules.maxAccel)
    const mass = entry.body.mass()
    runtime.heldMass = mass
    runtime.heldSpeed = Math.hypot(v.x, v.y, v.z)
    out.copy(pull).multiplyScalar(dt)
    entry.body.applyImpulse({ x: out.x * mass, y: out.y * mass, z: out.z * mass }, true)
    const w = entry.body.angvel()
    entry.body.setAngvel({ x: w.x * 0.94, y: w.y * 0.94, z: w.z * 0.94 }, true)
    return out
  },
}

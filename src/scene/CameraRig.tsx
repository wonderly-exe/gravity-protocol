import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import { useGame, type Phase } from '@/game/store'
import { clamp, smoothing } from '@/lib/math'
import { prefersReducedMotion } from '@/lib/device'
import { subscribe } from '@/physics/effects'
import { tether } from '@/physics/tether'
import { introLook, introPath, rig } from './rig'

const goal = new Vector3()
const lookGoal = new Vector3()

/** Frames the whole chamber inside the space the HUD leaves free, for any aspect ratio. */
const framing = (camera: PerspectiveCamera, w: number, h: number, phase: Phase) => {
  const aspect = w / h
  const portrait = aspect < 0.9
  camera.fov = portrait ? 56 : 38
  const tan = Math.tan((camera.fov * Math.PI) / 360)
  if (phase === 'play' || phase === 'results') {
    const short = h < 520
    const top = short ? 34 : portrait ? 150 : 64
    const bottom = short ? 92 : portrait ? 205 : 148
    const free = clamp(1 - (top + bottom) / h, 0.45, 1)
    const distance = Math.max(9.2 / (2 * tan * free), (portrait ? 14.8 : 16) / (2 * tan * aspect)) + 2.6
    const shift = (((bottom - top) / 2 / h) * 2 * tan * distance)
    goal.set(0, 4.3 - shift * 0.4, distance)
    lookGoal.set(0, 4 - shift, 0)
  } else if (phase === 'menu' || phase === 'briefing') {
    // Text sits on the left, so the chamber is composed to the right (or above it in portrait).
    const d = portrait ? 34 : Math.max(19, 30 / aspect)
    goal.set(portrait ? 3 : -6.4, 3.2, d)
    lookGoal.set(portrait ? 0 : -5.2, portrait ? -4 : 3.9, 0)
  } else {
    goal.copy(introPath.getPoint(1))
    if (portrait) goal.z = 36
    lookGoal.copy(introLook.getPoint(1))
  }
}

export function CameraRig() {
  const { camera, gl } = useThree()
  const look = useRef(new Vector3(0, 3.6, -4))
  const position = useRef(introPath.getPoint(0))
  const parallax = useRef({ x: 0, y: 0, tx: 0, ty: 0 })

  useEffect(() => {
    const el = gl.domElement
    const calm = prefersReducedMotion()
    const pointers = new Map<number, { x: number; y: number }>()
    let pinch = 0

    const spread = () => {
      const [a, b] = [...pointers.values()]
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    const down = (e: PointerEvent) => {
      rig.hold()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointers.size === 2) {
        tether.release()
        pinch = spread()
      }
    }
    const move = (e: PointerEvent) => {
      if (!calm && e.pointerType === 'mouse') {
        parallax.current.tx = e.clientX / window.innerWidth - 0.5
        parallax.current.ty = e.clientY / window.innerHeight - 0.5
      }
      if (tether.id) {
        tether.aim(e.clientX, e.clientY, camera, el)
        return
      }
      const last = pointers.get(e.pointerId)
      if (!last) return
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (useGame.getState().phase !== 'play') return
      if (pointers.size === 2) {
        const now = spread()
        if (pinch > 0) rig.zoom = clamp((rig.zoom * pinch) / now, 0.6, 1.25)
        pinch = now
        return
      }
      rig.yaw = clamp(rig.yaw - dx * 0.0032, -0.75, 0.75)
      rig.pitch = clamp(rig.pitch + dy * 0.0024, -0.16, 0.6)
    }
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      pinch = 0
      tether.release()
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (tether.id) tether.push(-e.deltaY * 0.003)
      else if (useGame.getState().phase === 'play') rig.zoom = clamp(rig.zoom * (1 + e.deltaY * 0.0008), 0.6, 1.25)
    }
    const blur = () => { pointers.clear(); tether.release() }

    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', blur)
    el.addEventListener('wheel', wheel, { passive: false })
    const off = subscribe((e) => {
      if (calm || !useGame.getState().settings.cameraShake) return
      if (e.type === 'impact') rig.shake = Math.max(rig.shake, clamp((e.speed - 7) * 0.02, 0, 0.12))
      if (e.type === 'warning') rig.shake = Math.max(rig.shake, 0.16)
    })
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', blur)
      el.removeEventListener('wheel', wheel)
      off()
    }
  }, [camera, gl])

  useFrame(({ size, clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const cam = camera as PerspectiveCamera
    const { phase } = useGame.getState()
    framing(cam, size.width, size.height, phase)

    if (rig.cinematic) {
      const portrait = size.width < size.height * 0.9
      introPath.getPoint(clamp(rig.intro, 0, 1), goal)
      if (portrait) goal.z += rig.intro * 15
      introLook.getPoint(clamp(rig.intro, 0, 1), lookGoal)
      position.current.copy(goal)
      look.current.copy(lookGoal)
    } else {
      // Orbit offsets are applied around the look target.
      const r = goal.distanceTo(lookGoal) * rig.zoom * (1 - rig.push * 0.16)
      const base = Math.atan2(goal.x - lookGoal.x, goal.z - lookGoal.z)
      const tilt = Math.asin((goal.y - lookGoal.y) / goal.distanceTo(lookGoal))
      const yaw = base + rig.yaw
      const pitch = clamp(tilt + rig.pitch, -0.1, 1)
      goal.set(
        lookGoal.x + Math.sin(yaw) * Math.cos(pitch) * r,
        Math.max(lookGoal.y + Math.sin(pitch) * r, 0.1),
        lookGoal.z + Math.cos(yaw) * Math.cos(pitch) * r,
      )
      const k = smoothing(dt, phase === 'play' ? 0.28 : 0.55)
      position.current.lerp(goal, k)
      look.current.lerp(lookGoal, k)
    }

    const p = parallax.current
    p.x += (p.tx - p.x) * smoothing(dt, 0.5)
    p.y += (p.ty - p.y) * smoothing(dt, 0.5)
    // Parallax fades while dragging so the pointer-to-world mapping stays steady.
    const amount = phase === 'play' ? 0.25 : 1
    rig.shake *= Math.exp(-dt * 7)
    const t = clock.elapsedTime * 40
    cam.position.set(
      position.current.x + p.x * amount * 1.5 + Math.sin(t) * rig.shake,
      position.current.y - p.y * amount * 0.8 + Math.sin(t * 1.3 + 1) * rig.shake,
      position.current.z,
    )
    cam.lookAt(look.current)
    cam.updateProjectionMatrix()
  })
  return null
}

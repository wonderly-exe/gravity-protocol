import { useAfterPhysicsStep, useBeforePhysicsStep } from '@react-three/rapier'
import { useMemo, useRef } from 'react'
import { Vector3 } from 'three'
import { experiments } from '@/game/missions'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import type { StepApi } from '@/game/types'
import { smoothing } from '@/lib/math'
import { emit } from './effects'
import { tracked } from './registry'
import { tether } from './tether'

export const G = 9.81
export const STEP = 1 / 60
/** The generators need a moment to spool, which also makes flips readable. */
const FIELD_TAU = 0.11
const IMPACT_MIN = 0.7
const GUIDE_EVERY = 8

const wanted = new Vector3()
const tetherDelta = new Vector3()
/** Which way things last fell, so loosened objects drift away from the surface they rested on. */
const lastPull = new Vector3(0, -1, 0)

/**
 * Runs the simulation rules on every fixed physics step: applies the field and the tether
 * before it, then measures impacts and advances the active experiment after it.
 */
export function Director() {
  const mode = useGame((s) => s.mode)
  const run = useGame((s) => s.run)
  // `run` is part of the key because every attempt needs fresh logic.
  const logic = useMemo(() => {
    runtime.time = 0
    runtime.started = false
    runtime.guide = null
    runtime.accuracy = 1
    tether.release()
    return { run, active: mode === 'sandbox' ? null : experiments[mode].create() }
  }, [mode, run])
  const lastField = useRef(new Vector3(NaN))
  const settled = useRef(false)
  const guideIn = useRef(0)

  const api = useMemo<StepApi>(() => {
    const game = useGame.getState
    return {
      dt: STEP,
      time: 0,
      heldId: null,
      strength: 0,
      angle: 0,
      fieldG: 0,
      body: (id) => tracked.get(id)?.body,
      signal: (id, value) => game().setSignal(id, value),
      objective: (i, done, detail) => game().setObjective(i, done, detail),
      setAccuracy: (value) => { runtime.accuracy = value },
      burst: (x, y, tone) => emit({ type: 'burst', x, y, tone }),
      recall: (id, x, y) => {
        const entry = tracked.get(id)
        if (!entry) return
        entry.body.setTranslation({ x, y, z: 0 }, true)
        entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        entry.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
        entry.expected.set(0, 0, 0)
      },
      damage: (amount, bodyId, warning) => {
        if (game().outcome !== 'running') return
        const left = game().damage(amount, warning)
        runtime.accuracy = left / 100
        const p = tracked.get(bodyId)?.body.translation()
        if (p) emit({ type: 'burst', x: p.x, y: p.y, tone: 'bad' })
        emit({ type: 'warning' })
        if (left <= 0) api.fail(warning)
      },
      succeed: () => {
        if (game().outcome !== 'running') return
        tether.release()
        game().finish(true, null, runtime.time, runtime.accuracy)
        emit({ type: 'success' })
      },
      fail: (reason) => {
        if (game().outcome !== 'running') return
        tether.release()
        game().finish(false, reason, runtime.time, runtime.accuracy)
        emit({ type: 'failure' })
      },
    }
  }, [])

  useBeforePhysicsStep((world) => {
    const { strength, angle } = useGame.getState()
    wanted.set(Math.cos(angle) * strength * G, Math.sin(angle) * strength * G, 0)
    const field = runtime.field
    field.lerp(wanted, smoothing(STEP, FIELD_TAU))
    if (field.distanceToSquared(wanted) < 1e-2) field.copy(wanted)
    world.gravity = { x: field.x, y: field.y, z: 0 }

    if (field.lengthSq() > 1) lastPull.copy(field).normalize()
    const changed = lastField.current.distanceToSquared(field) > 1e-6 || Number.isNaN(lastField.current.x)
    lastField.current.copy(field)
    // A little residual turbulence, so weightless objects visibly come loose instead of just sitting there.
    const loosen = strength === 0 && field.lengthSq() < 0.5 && !settled.current
    settled.current = strength === 0 && (settled.current || loosen)

    for (const entry of tracked.values()) {
      const { body } = entry
      if (changed) body.wakeUp()
      if (loosen && useGame.getState().mode === 'sandbox') {
        const m = body.mass()
        const r = () => Math.random() - 0.5
        const lift = -(0.35 + Math.random() * 0.6)
        body.applyImpulse({ x: (r() * 0.5 + lastPull.x * lift) * m, y: (r() * 0.5 + lastPull.y * lift) * m, z: r() * m * 0.3 }, true)
        body.applyTorqueImpulse({ x: r() * m * 0.12, y: r() * m * 0.12, z: r() * m * 0.12 }, true)
      }
      const v = body.linvel()
      entry.expected.set(v.x, v.y, v.z)
      if (!body.isSleeping()) entry.expected.addScaledVector(field, STEP)
    }
    tether.step(STEP, tetherDelta)
    if (tether.id) tracked.get(tether.id)?.expected.add(tetherDelta)
  })

  useAfterPhysicsStep((world) => {
    const state = useGame.getState()
    const playing = state.phase === 'play' && state.outcome === 'running'
    if (playing && !runtime.started && state.mode !== 'sandbox') {
      const { strength, angle } = experiments[state.mode].gravity
      runtime.started = tether.id !== null || state.strength !== strength || state.angle !== angle
    }
    if (playing && runtime.started) runtime.time += STEP
    api.time = runtime.time
    api.heldId = tether.id
    api.strength = state.strength
    api.angle = state.angle
    api.fieldG = runtime.field.length() / G

    let moving = 0
    for (const { id, kind, body, expected } of tracked.values()) {
      const v = body.linvel()
      if (v.x * v.x + v.y * v.y + v.z * v.z > 0.04) moving++
      const speed = Math.hypot(v.x - expected.x, v.y - expected.y, v.z - expected.z)
      let hazard: string | null = null
      const collider = body.collider(0)
      if (logic.active?.impact) {
        world.contactPairsWith(collider, (other) => {
          const name = (other.parent()?.userData as { hazard?: string } | undefined)?.hazard
          if (!name) return
          world.contactPair(collider, other, (manifold) => {
            if (manifold.numContacts() > 0) hazard = name
          })
        })
      }
      const hard = speed >= IMPACT_MIN
      if (!hard && !hazard) continue
      const p = body.translation()
      if (hard) emit({ type: 'impact', x: p.x, y: p.y, z: p.z, speed, kind })
      if (playing) logic.active?.impact?.(api, { id, speed, hazard })
    }
    runtime.moving = moving

    if (playing && logic.active && state.mode !== 'sandbox') {
      logic.active.step(api)
      if (!runtime.guide || --guideIn.current <= 0) {
        guideIn.current = GUIDE_EVERY
        runtime.guide = logic.active.guide(api)
        state.setGuide(runtime.guide)
      }
      if (runtime.time >= experiments[state.mode].limit) api.fail('Time limit reached')
    }
  })

  return null
}

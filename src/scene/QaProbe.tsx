import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3 } from 'three'
import { runtime, stageLight } from '@/game/runtime'
import { useGame } from '@/game/store'
import { tracked } from '@/physics/registry'
import { tether } from '@/physics/tether'
import { rig } from './rig'

/**
 * Read-only window for the browser tests: where things are on screen, so tests can play
 * with real pointer and keyboard input. Compiled out of normal production builds.
 */
export default function QaProbe() {
  const { camera, gl } = useThree()
  useEffect(() => {
    const v = new Vector3()
    const screen = (x: number, y: number, z = 0) => {
      const r = gl.domElement.getBoundingClientRect()
      v.set(x, y, z).project(camera)
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }
    }
    Object.assign(window, {
      __gp: {
        game: useGame, runtime, rig, stageLight, tether, screen, gl,
        bodies: () => [...tracked.values()].map(({ id, kind, body }) => ({ id, kind, p: body.translation(), v: body.linvel(), mass: body.mass() })),
        body: (id: string) => {
          const b = tracked.get(id)?.body
          return b ? { p: b.translation(), v: b.linvel(), s: screen(b.translation().x, b.translation().y, b.translation().z) } : null
        },
      },
    })
  }, [camera, gl])
  return null
}

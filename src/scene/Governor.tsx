import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import type { Tier } from '@/lib/device'

const order: Tier[] = ['low', 'medium', 'high']
const maxDpr: Record<Tier, number> = { low: 1, medium: 1.25, high: 1.75 }
const WINDOW = 2.5

/**
 * Measures real frame rate and moves the quality tier when the setting is Auto.
 * It may step down any number of times but climbs only once per tier it has not failed,
 * so it settles instead of oscillating.
 */
export function Governor({ startTier }: { startTier: Tier }) {
  const setDpr = useThree((s) => s.setDpr)
  const quality = useGame((s) => s.settings.quality)
  const tier = useGame((s) => s.tier)
  const acc = useRef({ time: 0, frames: 0, calm: 0, ceiling: order.length - 1 })

  useEffect(() => {
    useGame.getState().setTier(quality === 'auto' ? startTier : quality)
    acc.current.ceiling = order.length - 1
  }, [quality, startTier])

  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio, maxDpr[tier]))
    // Give the new tier a moment to compile shaders before judging it.
    acc.current.time = -1.5
    acc.current.frames = 0
    acc.current.calm = 0
  }, [tier, setDpr])

  useFrame((_, dt) => {
    const a = acc.current
    if (document.hidden || dt > 1) return
    a.time += dt
    if (a.time < 0) return
    a.frames++
    if (a.time < WINDOW) return
    const fps = a.frames / a.time
    a.time = 0
    a.frames = 0
    runtime.fps = fps
    const s = useGame.getState()
    if (s.settings.quality !== 'auto') return
    const i = order.indexOf(s.tier)
    if (fps < 42 && i > 0) {
      a.ceiling = i - 1
      s.setTier(order[i - 1]!)
    } else if (fps > 57 && i < a.ceiling) {
      if (++a.calm >= 3) s.setTier(order[i + 1]!)
    } else a.calm = 0
  })
  return null
}

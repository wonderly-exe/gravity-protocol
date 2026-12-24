import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MeshBasicMaterial, type Color } from 'three'
import { useGame } from '@/game/store'
import { smoothing } from '@/lib/math'
import { hdr, palette } from '../materials'

const tones = {
  goal: { idle: hdr(palette.white, 0.12), active: hdr(palette.cyan, 1.5), done: hdr(palette.ice, 0.55) },
  hostile: { idle: hdr(palette.orange, 0.3), active: hdr(palette.orange, 1.8), done: hdr(palette.white, 0.06) },
}

/** Emissive material that follows a mission signal: idle, active (pulsing) or done. */
export function useSignalMaterial(id: string, tone: keyof typeof tones = 'goal', opacity = 1) {
  const material = useMemo(
    () => new MeshBasicMaterial({ transparent: opacity < 1, opacity, depthWrite: opacity === 1 }),
    [opacity],
  )
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }, dt) => {
    const signal = useGame.getState().signals[id] ?? 0
    const set = tones[tone]
    const target: Color = signal === 2 ? set.done : signal === 1 ? set.active : set.idle
    const pulse = signal === 1 ? 0.78 + 0.22 * Math.sin(clock.elapsedTime * 4.2) : 1
    const k = smoothing(dt, 0.12)
    material.color.r += (target.r * pulse - material.color.r) * k
    material.color.g += (target.g * pulse - material.color.g) * k
    material.color.b += (target.b * pulse - material.color.b) * k
  })
  return material
}

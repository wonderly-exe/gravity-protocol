import gsap from 'gsap'
import { useEffect } from 'react'
import { stageLight } from '@/game/runtime'
import { useGame } from '@/game/store'
import { emit, subscribe } from '@/physics/effects'
import { tracked } from '@/physics/registry'
import { rig } from './rig'

/** Light and camera response when an experiment is won or lost. Undone when the next run starts. */
export function Finale() {
  useEffect(() => {
    let timeline: gsap.core.Timeline | undefined
    const off = subscribe((e) => {
      if (e.type === 'success') {
        const spots = [...tracked.values()].map(({ body }) => body.translation())
        timeline = gsap.timeline()
          .fromTo(stageLight, { surge: 2.2 }, { surge: 0, duration: 2.6, ease: 'power2.out' }, 0)
          .to(stageLight, { alarm: 0, duration: 0.6 }, 0)
          .to(rig, { push: 1, yaw: 0, pitch: 0.04, zoom: 1, duration: 2.4, ease: 'power2.inOut' }, 0)
        for (let i = 0; i < 3; i++)
          timeline.call(() => spots.forEach((p) => emit({ type: 'flare', x: p.x, y: p.y })), [], i * 0.32)
      }
      if (e.type === 'failure') {
        timeline = gsap.timeline()
          .to(stageLight, { power: 0.15, duration: 0.08 })
          .to(stageLight, { power: 0.7, duration: 0.05 }, 0.2)
          .to(stageLight, { power: 0.08, duration: 0.5, ease: 'power2.out' }, 0.34)
          .to(rig, { push: 0.5, duration: 2, ease: 'power2.out' }, 0)
      }
    })
    const offRun = useGame.subscribe((s, prev) => {
      if (s.run === prev.run) return
      timeline?.kill()
      timeline = undefined
      gsap.to(rig, { push: 0, duration: 0.8, ease: 'power2.out' })
      gsap.to(stageLight, { power: 1, alarm: 1, surge: 0, duration: 0.6 })
    })
    return () => {
      off()
      offRun()
      timeline?.kill()
    }
  }, [])
  return null
}

import gsap from 'gsap'
import { audio } from '@/audio/engine'
import { stageLight } from '@/game/runtime'
import { useGame } from '@/game/store'
import { prefersReducedMotion } from '@/lib/device'
import { rig } from '@/scene/rig'

const surge = () => gsap.fromTo(stageLight, { surge: 1.4 }, { surge: 0, duration: 1.4, ease: 'power2.out' })
const setStrength = (strength: number) => useGame.setState({ strength })

const settle = () => {
  gsap.killTweensOf(stageLight)
  gsap.killTweensOf(rig)
  Object.assign(stageLight, { power: 1, alarm: 1, surge: 0 })
  rig.intro = 1
}

let loose: gsap.core.Tween | undefined

/** Lands on the title. Gravity slams on, the debris really falls, then the field fails again. */
const showTitle = () => {
  settle()
  setStrength(1)
  surge()
  audio.titleHit()
  useGame.getState().setPhase('title')
  loose?.kill()
  loose = gsap.delayedCall(2.6, () => {
    const { phase } = useGame.getState()
    if (phase === 'title' || phase === 'menu') setStrength(0)
  })
}

/**
 * The opening sequence. One GSAP timeline drives the power grid, the camera path, the captions
 * and the sound cues. The objects are live Rapier bodies throughout.
 */
export function playOpening(onCaption: (index: number) => void) {
  Object.assign(stageLight, { power: 0, alarm: 0, surge: 0 })
  Object.assign(rig, { intro: 0, cinematic: true, yaw: 0, pitch: 0, zoom: 1, push: 0 })
  setStrength(0)
  if (prefersReducedMotion()) {
    const id = setTimeout(showTitle, 50)
    return { skip: showTitle, stop: () => clearTimeout(id) }
  }

  const tl = gsap.timeline()
  tl.call(() => audio.clunk(0.45), [], 0.7)
    .call(onCaption, [0], 1.1)
    .call(() => audio.clunk(0.8), [], 2.1)
    .call(() => audio.lampOn(), [], 2.9)
    .to(stageLight, { power: 0.2, duration: 0.06 }, 2.9)
    .to(stageLight, { power: 0.03, duration: 0.1 }, 3)
    .to(stageLight, { power: 0.32, duration: 0.05 }, 3.3)
    .to(stageLight, { power: 0.12, duration: 0.16 }, 3.4)
    .to(stageLight, { power: 0.55, duration: 2.4, ease: 'power2.inOut' }, 3.7)
    .to(rig, { intro: 1, duration: 8.6, ease: 'power2.inOut' }, 2.6)
    .call(() => audio.lampOn(), [], 4.7)
    .to(stageLight, { alarm: 1, duration: 1.4 }, 4.8)
    .call(onCaption, [1], 4.8)
    .call(onCaption, [2], 8)
    .call(() => audio.riser(2), [], 9)
    .to(stageLight, { power: 0.25, duration: 1.7, ease: 'power1.in' }, 9.4)
    .call(showTitle, [], 11.3)
  return {
    skip: () => { tl.kill(); showTitle() },
    stop: () => { tl.kill() },
  }
}

/** Leaves the cinematic camera and hands control to the free rig. */
export const releaseCamera = () => {
  settle()
  rig.cinematic = false
}

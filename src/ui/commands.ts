import gsap from 'gsap'
import { audio } from '@/audio/engine'
import { gravityRules, tetherRules } from '@/game/missions'
import { hintUnlocked } from '@/game/progress'
import { stageLight } from '@/game/runtime'
import { useGame } from '@/game/store'
import type { BodyKind } from '@/game/types'
import { rig } from '@/scene/rig'

const surge = (peak: number) =>
  gsap.fromTo(stageLight, { surge: peak }, { surge: 0, duration: 0.9, ease: 'power2.out', overwrite: 'auto' })

const live = () => {
  const s = useGame.getState()
  return s.phase === 'play' && s.outcome === 'running' && !s.menuOpen
}

/** Player actions, shared by the HUD, the keyboard and the 3D consoles so all three behave the same. */
export const commands = {
  invert() {
    const s = useGame.getState()
    if (!live()) return
    if (!gravityRules(s.mode).invert) return audio.uiDenied()
    s.invert()
    surge(1)
    if (s.strength > 0) audio.gravityShift(Math.sin(useGame.getState().angle) > 0)
    else audio.uiSelect()
  },
  zero() {
    const s = useGame.getState()
    if (!live()) return
    if (!gravityRules(s.mode).zero) return audio.uiDenied()
    s.toggleZero()
    surge(0.6)
    if (s.strength > 0) audio.gravityOff()
    else audio.gravityShift(false)
  },
  strength(delta: number) {
    if (!live()) return
    useGame.getState().nudgeStrength(delta)
    audio.uiTick()
  },
  rotate(delta: number) {
    const s = useGame.getState()
    if (live() && gravityRules(s.mode).vector) s.setAngle(s.angle + delta)
  },
  toggleSim() {
    if (!live()) return
    useGame.getState().toggleSim()
    audio.uiSelect()
  },
  reset() {
    const s = useGame.getState()
    if (s.phase !== 'play' && s.phase !== 'results') return
    s.reset()
    rig.recenter()
    audio.clunk(0.6)
  },
  hint() {
    const s = useGame.getState()
    if (!live() || s.mode === 'sandbox' || !hintUnlocked(s.progress, s.mode)) return
    s.toggleHint()
    audio.uiSelect()
  },
  spawn(kind: BodyKind) {
    if (!live() || useGame.getState().mode !== 'sandbox') return
    if (useGame.getState().spawn(kind)) audio.spawn()
    else audio.uiDenied()
  },
  toggleMenu() {
    const s = useGame.getState()
    if (s.phase !== 'play') return
    s.setMenuOpen(!s.menuOpen)
    audio.uiSelect()
  },
  toggleMute() {
    const s = useGame.getState()
    s.updateSettings({ muted: !s.settings.muted })
  },
  hasTether: () => tetherRules(useGame.getState().mode) !== null,
}

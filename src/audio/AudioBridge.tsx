import { useEffect } from 'react'
import { experiments } from '@/game/missions'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import { catalog } from '@/physics/catalog'
import { subscribe } from '@/physics/effects'
import { audio } from './engine'

/** Connects game events and settings to the audio engine. Renders nothing. */
export function AudioBridge() {
  const volume = useGame((s) => s.settings.volume)
  const muted = useGame((s) => s.settings.muted)
  useEffect(() => audio.setLevel(volume, muted), [volume, muted])

  useEffect(() => {
    const offEvents = subscribe((e) => {
      switch (e.type) {
        case 'impact': return audio.impact(catalog[e.kind].sound, e.speed)
        case 'burst': return e.tone === 'good' ? audio.confirm() : undefined
        case 'warning': return audio.warning()
        case 'success': return audio.success()
        case 'failure': return audio.failure()
      }
    })
    const offStore = useGame.subscribe((s, prev) => {
      if (s.heldId && !prev.heldId) audio.tetherOn()
      if (!s.heldId && prev.heldId && s.phase === 'play') audio.tetherOff()
    })
    let lastSecond = -1
    const timer = setInterval(() => {
      const s = useGame.getState()
      const live = !(s.simPaused || s.menuOpen || s.phase === 'briefing')
      audio.setField(runtime.field.length() / 9.81, live)
      if (s.phase === 'play' && s.mode !== 'sandbox' && s.outcome === 'running' && live) {
        const left = Math.ceil(experiments[s.mode].limit - runtime.time)
        if (left <= 10 && left > 0 && left !== lastSecond) audio.countdown()
        lastSecond = left
      }
    }, 120)
    const visibility = () => audio.setSuspended(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      offEvents()
      offStore()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  return null
}

import { useEffect } from 'react'
import { spawnable } from '@/physics/catalog'
import { useGame } from '@/game/store'
import { commands } from './commands'

const TURN_RATE = 1.9

/** In-play shortcuts. Menus keep native focus, Tab, Enter and Space behaviour. */
export function useKeyboard() {
  useEffect(() => {
    let turning = 0
    let frame = 0
    let last = 0

    const spin = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!turning) return
      commands.rotate(turning * TURN_RATE * dt)
      frame = requestAnimationFrame(spin)
    }
    const turn = (dir: number) => {
      const idle = turning === 0
      turning = dir
      if (dir && idle) {
        last = performance.now()
        frame = requestAnimationFrame(spin)
      }
    }

    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const s = useGame.getState()
      if (e.code === 'KeyM' && s.phase !== 'gate') return commands.toggleMute()
      if (s.phase !== 'play' || s.settingsOpen) return
      if (e.code === 'Escape') {
        // Otherwise the same key press would also cancel the dialog it just opened.
        e.preventDefault()
        return e.repeat ? undefined : commands.toggleMenu()
      }
      if (s.menuOpen) return
      const onSlider = e.target instanceof HTMLInputElement
      const onButton = e.target instanceof HTMLButtonElement
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA':
          if (onSlider && e.code === 'ArrowLeft') return
          e.preventDefault()
          return turn(-1)
        case 'ArrowRight': case 'KeyD':
          if (onSlider && e.code === 'ArrowRight') return
          e.preventDefault()
          return turn(1)
        case 'ArrowUp': case 'KeyW':
          if (onSlider && e.code === 'ArrowUp') return
          e.preventDefault()
          return commands.strength(0.05)
        case 'ArrowDown': case 'KeyS':
          if (onSlider && e.code === 'ArrowDown') return
          e.preventDefault()
          return commands.strength(-0.05)
      }
      if (e.repeat) return
      switch (e.code) {
        case 'Space':
          if (onButton) return
          e.preventDefault()
          return commands.toggleSim()
        case 'KeyF': return commands.invert()
        case 'KeyZ': return commands.zero()
        case 'KeyR': return commands.reset()
        case 'KeyH': return commands.hint()
      }
      const digit = /^Digit([1-6])$/.exec(e.code)
      if (digit) commands.spawn(spawnable[Number(digit[1]) - 1]!)
    }
    const up = (e: KeyboardEvent) => {
      if ((['ArrowLeft', 'KeyA'].includes(e.code) && turning < 0) || (['ArrowRight', 'KeyD'].includes(e.code) && turning > 0)) turn(0)
    }
    const blur = () => turn(0)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
}

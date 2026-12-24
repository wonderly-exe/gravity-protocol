import { audio } from '@/audio/engine'
import { experiments } from '@/game/missions'
import { useGame } from '@/game/store'
import { commands } from './commands'
import { HintCard } from './HintCard'
import { Modal } from './Modal'

const keys: [string, string][] = [
  ['Drag', 'Move and throw objects'],
  ['Drag empty space', 'Look around'],
  ['Wheel', 'Zoom, or push a held object'],
  ['↑ ↓', 'Field strength'],
  ['← →', 'Turn the field, where allowed'],
  ['F', 'Invert'],
  ['Z', 'Zero g'],
  ['Space', 'Pause the simulation'],
  ['R', 'Reset'],
  ['H', 'Show or hide an unlocked hint'],
  ['1 to 6', 'Add objects in the laboratory'],
  ['M', 'Mute'],
]

export function PauseMenu() {
  const mode = useGame((s) => s.mode)
  const { setMenuOpen, setSettingsOpen, exitToMenu } = useGame.getState()
  const items: [string, () => void][] = [
    ['Resume', () => setMenuOpen(false)],
    [mode === 'sandbox' ? 'Reset laboratory' : 'Restart experiment', commands.reset],
    ['Settings', () => setSettingsOpen(true)],
    ['Leave to main menu', exitToMenu],
  ]
  return (
    <Modal label="Menu" onClose={() => setMenuOpen(false)}>
      <div className="mx-auto grid w-full max-w-5xl gap-12 md:grid-cols-2">
        <div>
          <p className="label text-base">On hold</p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl">{mode === 'sandbox' ? 'Free Laboratory' : experiments[mode].title}</h2>
          <ul className="mt-7 border-t border-line">
            {items.map(([label, act], i) => (
              <li key={label} className="border-b border-line">
                <button autoFocus={i === 0} className="min-h-14 w-full text-left text-xl font-medium text-ink/85 transition-[color,padding] duration-200 hover:pl-2 hover:text-cyan"
                  onClick={() => { audio.uiSelect(); act() }}>{label}</button>
              </li>
            ))}
          </ul>
          <HintCard className="mt-7" />
        </div>
        <dl className="self-end max-md:hidden">
          {keys.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[9rem_1fr] py-1.5"><dt className="font-label text-lg font-semibold text-ice">{k}</dt><dd className="text-mute">{v}</dd></div>
          ))}
        </dl>
      </div>
    </Modal>
  )
}

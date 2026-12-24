import { X } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { audio } from '@/audio/engine'
import { runtime } from '@/game/runtime'
import { useGame, type Quality } from '@/game/store'
import { Live } from './Live'
import { Modal } from './Modal'

const qualities: Quality[] = ['auto', 'high', 'medium', 'low']
const name = (q: string) => q[0]!.toUpperCase() + q.slice(1)

function Row({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-center gap-x-10 gap-y-2 border-b border-line py-5 sm:grid-cols-[1fr_20rem]">
      <div><h3 className="text-lg font-medium">{title}</h3><p className="text-mute">{note}</p></div>
      {children}
    </div>
  )
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => { audio.uiTick(); onChange(!on) }}
      className="flex min-h-11 items-center gap-3 font-medium sm:justify-self-end">
      <span className={`relative h-6 w-12 transition-colors ${on ? 'bg-ice' : 'bg-ice/15'}`}>
        <span className={`absolute left-1 top-1 h-4 w-4 transition-transform duration-200 ${on ? 'translate-x-6 bg-void' : 'bg-mute'}`} />
      </span>
      <span className="w-6">{on ? 'On' : 'Off'}</span>
    </button>
  )
}

export function SettingsPanel() {
  const settings = useGame((s) => s.settings)
  const tier = useGame((s) => s.tier)
  const hasProgress = useGame((s) => Object.keys(s.progress).length > 0)
  const { updateSettings, setSettingsOpen, clearProgress } = useGame.getState()
  const [confirming, setConfirming] = useState(false)
  const close = () => setSettingsOpen(false)
  return (
    <Modal label="Settings" onClose={close}>
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="font-display text-2xl sm:text-3xl">Settings</h2>
          <button className="btn-tool" autoFocus onClick={close}><X size={18} /> Close</button>
        </div>
        <Row title="Volume" note={`${Math.round(settings.volume * 100)}%`}>
          <input type="range" className="scale" min={0} max={1} step={0.05} value={settings.volume} aria-label="Volume"
            style={{ '--fill': `${settings.volume * 100}%` } as CSSProperties}
            onChange={(e) => { updateSettings({ volume: Number(e.target.value) }); audio.uiTick() }} />
        </Row>
        <Row title="Sound" note="Ambience, impacts and alerts">
          <Switch on={!settings.muted} label="Sound" onChange={(on) => updateSettings({ muted: !on })} />
        </Row>
        <Row title="Graphics" note={<>Rendering at {tier}, <Live className="num" read={() => runtime.fps.toFixed(0)} /> frames per second</>}>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Graphics quality">
            {qualities.map((q) => (
              <button key={q} className="btn-tool px-1!" aria-pressed={settings.quality === q} onClick={() => { audio.uiTick(); updateSettings({ quality: q }) }}>{name(q)}</button>
            ))}
          </div>
        </Row>
        <Row title="Camera shake" note="Small kicks on heavy impacts">
          <Switch on={settings.cameraShake} label="Camera shake" onChange={(cameraShake) => updateSettings({ cameraShake })} />
        </Row>
        <Row title="Saved progress" note={hasProgress ? 'Scores and times are stored in this browser' : 'Nothing saved yet'}>
          <div className="flex gap-1.5 sm:justify-end">
            {confirming ? (
              <>
                <button className="btn-tool text-warn!" onClick={() => { clearProgress(); setConfirming(false) }}>Erase everything</button>
                <button className="btn-tool" onClick={() => setConfirming(false)}>Keep it</button>
              </>
            ) : (
              <button className="btn-tool" disabled={!hasProgress} onClick={() => setConfirming(true)}>Erase progress</button>
            )}
          </div>
        </Row>
      </div>
    </Modal>
  )
}

import { AnimatePresence, MotionConfig } from 'framer-motion'
import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { AudioBridge } from './audio/AudioBridge'
import { useGame } from './game/store'
import { detectDevice } from './lib/device'
import { Briefing } from './ui/Briefing'
import { EntryGate } from './ui/EntryGate'
import { Hud } from './ui/Hud'
import { Intro } from './ui/Intro'
import { MainMenu } from './ui/MainMenu'
import { PauseMenu } from './ui/PauseMenu'
import { Results } from './ui/Results'
import { SettingsPanel } from './ui/SettingsPanel'
import { Title } from './ui/Title'
import { useKeyboard } from './ui/useKeyboard'

const Experience = lazy(async () => {
  // Signage is drawn to canvas textures, which need the real fonts to be available first.
  await Promise.allSettled([
    document.fonts.load('400 40px "Michroma"'),
    document.fonts.load('600 40px "Barlow Condensed"'),
    document.fonts.load('500 40px "Barlow Condensed"'),
  ])
  return import('./scene/Experience')
})

function Fault({ title, detail }: { title: string; detail: string }) {
  return (
    <main className="grid h-full place-items-center p-8">
      <div className="max-w-md">
        <h1 className="font-display text-2xl">{title}</h1>
        <p className="mt-4 text-lg text-mute">{detail}</p>
        <button className="btn-primary mt-8" onClick={() => location.reload()}>Reload</button>
      </div>
    </main>
  )
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  override render() {
    if (!this.state.error) return this.props.children
    return <Fault title="The simulation stopped" detail={`Something failed while running the laboratory: ${this.state.error.message}. Your saved progress is safe.`} />
  }
}

export function App() {
  const [device] = useState(detectDevice)
  const [ready, setReady] = useState(false)
  const phase = useGame((s) => s.phase)
  const tier = useGame((s) => s.tier)
  const holding = useGame((s) => s.heldId !== null)
  const settingsOpen = useGame((s) => s.settingsOpen)
  const menuOpen = useGame((s) => s.menuOpen)
  const onReady = useCallback(() => setReady(true), [])
  useKeyboard()

  useEffect(() => {
    document.body.classList.toggle('is-holding', holding)
  }, [holding])

  if (!device.webgl)
    return <Fault title="WebGL 2 is not available" detail="This experience renders in real time and needs WebGL 2. Turn on hardware acceleration in your browser settings, or open it in another browser." />

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div data-tier={tier} className="h-full">
          <Suspense fallback={null}>
            <Experience device={device} onReady={onReady} />
          </Suspense>
          <div className="vignette" />
          <AudioBridge />
          <AnimatePresence>
            {phase === 'gate' && <EntryGate key="gate" ready={ready} />}
            {phase === 'intro' && <Intro key="intro" />}
            {phase === 'title' && <Title key="title" />}
            {phase === 'menu' && <MainMenu key="menu" />}
            {phase === 'briefing' && <Briefing key="briefing" />}
            {phase === 'play' && <Hud key="hud" />}
            {phase === 'results' && <Results key="results" />}
          </AnimatePresence>
          {menuOpen && !settingsOpen && phase === 'play' && <PauseMenu />}
          {settingsOpen && <SettingsPanel />}
        </div>
      </MotionConfig>
    </ErrorBoundary>
  )
}

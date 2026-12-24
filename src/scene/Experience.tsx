import { Canvas } from '@react-three/fiber'
import { lazy, Suspense, useEffect } from 'react'
import { ACESFilmicToneMapping, PCFShadowMap } from 'three'
import { useGame } from '@/game/store'
import type { DeviceProfile } from '@/lib/device'
import { Simulation } from '@/physics/Simulation'
import { CameraRig } from './CameraRig'
import { Chamber } from './Chamber'
import { Consoles } from './Consoles'
import { Effects } from './Effects'
import { Facility } from './Facility'
import { Feedback } from './Feedback'
import { Finale } from './Finale'
import { FieldDust } from './FieldDust'
import { Governor } from './Governor'
import { GuideMarks } from './GuideMarks'
import { Lighting } from './Lighting'
import { RingEngine } from './RingEngine'

const QaProbe = import.meta.env.DEV || import.meta.env.VITE_QA ? lazy(() => import('./QaProbe')) : null

/** Mounts only once everything that suspends above it (Rapier's WebAssembly) has resolved. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

export default function Experience({ device, onReady }: { device: DeviceProfile; onReady: () => void }) {
  const tier = useGame((s) => s.tier)
  return (
    <Canvas
      className="stage"
      shadows={{ type: PCFShadowMap }}
      dpr={1}
      camera={{ fov: 38, near: 0.3, far: 90 }}
      gl={{ antialias: device.startTier !== 'high', powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      aria-label="3D view of the gravity laboratory"
    >
      <Suspense fallback={null}>
        <Lighting />
        <Facility />
        <RingEngine />
        <Chamber />
        <Consoles />
        <FieldDust />
        <Feedback />
        <Simulation />
        <GuideMarks />
        <Finale />
        <CameraRig />
        <Governor startTier={device.startTier} />
        {tier !== 'low' && <Effects samples={tier === 'high' ? 4 : 2} />}
        {QaProbe && <QaProbe />}
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}

import { Physics } from '@react-three/rapier'
import { useGame } from '@/game/store'
import { Stage } from '@/scene/stages/Stage'
import { Body } from './Body'
import { ChamberColliders } from './ChamberColliders'
import { Director, STEP } from './Director'

export function Simulation() {
  const run = useGame((s) => s.run)
  const mode = useGame((s) => s.mode)
  const bodies = useGame((s) => s.bodies)
  const paused = useGame((s) => s.simPaused || s.menuOpen || s.phase === 'briefing' || s.phase === 'gate')
  return (
    <Physics paused={paused} timeStep={STEP} gravity={[0, 0, 0]} colliders={false}>
      <Director />
      <ChamberColliders />
      <Stage key={`${mode}-${run}`} mode={mode} />
      {bodies.map((spec) => (
        <Body key={`${run}-${spec.id}`} spec={spec} />
      ))}
    </Physics>
  )
}

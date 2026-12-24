import type { ModeId } from '@/game/types'
import { ChallengeStage } from './ChallengeStage'
import { InversionStage } from './InversionStage'
import { OrbitalStage } from './OrbitalStage'
import { ZeroPointStage } from './ZeroPointStage'

export function Stage({ mode }: { mode: ModeId }) {
  switch (mode) {
    case 'zero-point': return <ZeroPointStage />
    case 'inversion': return <InversionStage />
    case 'orbital': return <OrbitalStage />
    case 'challenge': return <ChallengeStage />
    case 'sandbox': return null
  }
}

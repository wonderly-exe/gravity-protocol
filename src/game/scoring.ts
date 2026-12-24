import { clamp } from '@/lib/math'
import type { Rating } from './types'

const TIME_WEIGHT = 0.55
const ACCURACY_WEIGHT = 0.45

export const scoreRun = (time: number, par: number, limit: number, accuracy: number) => {
  const timeScore = clamp(1 - (time - par) / (limit - par), 0, 1)
  return Math.round(10000 * (TIME_WEIGHT * timeScore + ACCURACY_WEIGHT * clamp(accuracy, 0, 1)))
}

export const rate = (score: number): Rating =>
  score >= 9200 ? 'S' : score >= 8000 ? 'A' : score >= 6500 ? 'B' : score >= 5000 ? 'C' : 'D'

export const ratingLabel: Record<Rating, string> = {
  S: 'Exceptional control',
  A: 'Precise control',
  B: 'Stable control',
  C: 'Marginal control',
  D: 'Barely contained',
}

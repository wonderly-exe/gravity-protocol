import { describe, expect, it } from 'vitest'
import { recordAttempt, recordCompletion } from '@/game/progress'
import { rate, scoreRun } from '@/game/scoring'

describe('scoreRun', () => {
  it('gives full marks at or under par with perfect accuracy', () => {
    expect(scoreRun(18, 18, 90, 1)).toBe(10000)
    expect(scoreRun(5, 18, 90, 1)).toBe(10000)
  })
  it('keeps only the accuracy share at the time limit', () => {
    expect(scoreRun(90, 18, 90, 1)).toBe(4500)
    expect(scoreRun(90, 18, 90, 0)).toBe(0)
  })
  it('maps scores to ratings at the documented boundaries', () => {
    expect([9200, 9199, 8000, 6500, 5000, 4999].map(rate)).toEqual(['S', 'A', 'A', 'B', 'C', 'D'])
  })
})

describe('progress', () => {
  it('counts attempts and keeps the best of each statistic', () => {
    let p = recordAttempt(recordAttempt({}, 'orbital'), 'orbital')
    p = recordCompletion(p, { id: 'orbital', score: 9000, time: 30, accuracy: 0.8, rating: 'A' }).progress
    const second = recordCompletion(p, { id: 'orbital', score: 7000, time: 20, accuracy: 0.9, rating: 'B' })
    expect(second.newBest).toBe(false)
    expect(second.progress.orbital).toEqual({
      attempts: 2, completions: 2, fails: 0, bestScore: 9000, bestTime: 20, bestAccuracy: 0.9, bestRating: 'A',
    })
  })
})

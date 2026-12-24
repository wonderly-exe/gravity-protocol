import type { ExperimentId, Rating, RunResult } from './types'

export interface ExperimentRecord {
  attempts: number
  completions: number
  /** Failed tries since the last success. Missing in saves from older builds. */
  fails?: number
  bestScore: number
  bestTime: number | null
  bestAccuracy: number
  bestRating: Rating | null
}

export type Progress = Partial<Record<ExperimentId, ExperimentRecord>>

const KEY = 'gravity-protocol.progress.v1'

export const emptyRecord = (): ExperimentRecord => ({
  attempts: 0, completions: 0, bestScore: 0, bestTime: null, bestAccuracy: 0, bestRating: null,
})

/** Storage can be blocked or hold junk from an older build. Neither should stop the game. */
export const readJson = <T extends object>(key: string, fallback: T): T => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return value && typeof value === 'object' && !Array.isArray(value) ? { ...fallback, ...value } : fallback
  } catch {
    return fallback
  }
}

export const writeJson = (key: string, value: object) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private browsing or a full quota: progress lasts for this visit only.
  }
}

export const loadProgress = (): Progress => readJson<Progress>(KEY, {})
export const saveProgress = (progress: Progress) => writeJson(KEY, progress)

export const recordAttempt = (progress: Progress, id: ExperimentId): Progress => {
  const record = progress[id] ?? emptyRecord()
  return { ...progress, [id]: { ...record, attempts: record.attempts + 1 } }
}

export const HINT_AFTER = 3

export const recordFailure = (progress: Progress, id: ExperimentId): Progress => {
  const record = progress[id] ?? emptyRecord()
  return { ...progress, [id]: { ...record, fails: (record.fails ?? 0) + 1 } }
}

export const failsOf = (progress: Progress, id: ExperimentId) => progress[id]?.fails ?? 0
export const hintUnlocked = (progress: Progress, id: ExperimentId) => failsOf(progress, id) >= HINT_AFTER

export const recordCompletion = (
  progress: Progress,
  run: Pick<RunResult, 'id' | 'score' | 'time' | 'accuracy' | 'rating'>,
): { progress: Progress; newBest: boolean } => {
  const r = progress[run.id] ?? emptyRecord()
  const newBest = run.score > r.bestScore
  return {
    newBest,
    progress: {
      ...progress,
      [run.id]: {
        attempts: r.attempts,
        completions: r.completions + 1,
        fails: 0,
        bestScore: Math.max(r.bestScore, run.score),
        bestTime: r.bestTime === null ? run.time : Math.min(r.bestTime, run.time),
        bestAccuracy: Math.max(r.bestAccuracy, run.accuracy),
        bestRating: newBest ? run.rating : r.bestRating,
      },
    },
  }
}

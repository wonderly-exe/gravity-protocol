export const TAU = Math.PI * 2
export const DOWN = -Math.PI / 2
export const UP = Math.PI / 2

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Frame-rate independent smoothing factor for a given time constant (seconds). */
export const smoothing = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)

/** Wraps an angle to (-PI, PI]. */
export const wrapAngle = (a: number) => {
  const w = ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI
  return w === -Math.PI ? Math.PI : w
}

export const angleDistance = (a: number, b: number) => Math.abs(wrapAngle(a - b))

/** Small deterministic PRNG so the facility dressing is identical on every load. */
export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

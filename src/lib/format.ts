export const formatTime = (seconds: number) => {
  const s = Math.max(0, seconds)
  const m = Math.floor(s / 60)
  const rest = s - m * 60
  return `${String(m).padStart(2, '0')}:${String(Math.floor(rest)).padStart(2, '0')}.${Math.floor((rest % 1) * 10)}`
}

/** Bearing with 0 at straight down, growing counter-clockwise: how the console labels direction. */
export const directionLabel = (angle: number, strength: number) => {
  if (strength === 0) return 'None'
  const deg = Math.round(((angle * 180) / Math.PI + 360) % 360) % 360
  if (deg === 270) return 'Down'
  if (deg === 90) return 'Up'
  if (deg === 0) return 'Right'
  if (deg === 180) return 'Left'
  return `${(deg + 90) % 360}°`
}

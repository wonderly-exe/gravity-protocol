export type Tier = 'low' | 'medium' | 'high'

export const isTouch = () => window.matchMedia('(pointer: coarse)').matches
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const rendererName = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return null
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch {
    return null
  }
}

export interface DeviceProfile {
  webgl: boolean
  /** Tier used when the quality setting is Auto, before any measurement. */
  startTier: Tier
}

/** Conservative first guess. The performance governor corrects it from measured frame rate. */
export const detectDevice = (): DeviceProfile => {
  const name = rendererName()
  if (!name) return { webgl: false, startTier: 'low' }
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return { webgl: true, startTier: 'low' }
  if (isTouch() || window.innerWidth < 720) return { webgl: true, startTier: 'low' }
  if (/nvidia|geforce|rtx|radeon (rx|pro)|apple m\d/i.test(name)) return { webgl: true, startTier: 'high' }
  return { webgl: true, startTier: 'medium' }
}

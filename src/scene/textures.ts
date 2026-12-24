import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { seeded } from '@/lib/math'

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

const make = (w: number, h: number, paint: Paint, color = true): CanvasTexture => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!, w, h)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace
  texture.anisotropy = 4
  return texture
}

const once = <T,>(build: () => T) => {
  let value: T | undefined
  return () => (value ??= build())
}

export const repeated = (texture: Texture, x: number, y: number) => {
  const t = texture.clone()
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(x, y)
  t.needsUpdate = true
  return t
}

/** Machined wall panels: seams, fasteners, wear. Shared as roughness and bump. */
export const panelMap = once(() =>
  make(512, 512, (c, w, h) => {
    const rnd = seeded(7)
    c.fillStyle = '#8c8c8c'
    c.fillRect(0, 0, w, h)
    const rects: [number, number, number, number][] = [
      [0, 0, 256, 192], [256, 0, 256, 96], [256, 96, 256, 96], [0, 192, 160, 320],
      [160, 192, 352, 128], [160, 320, 176, 192], [336, 320, 176, 192],
    ]
    for (const [x, y, rw, rh] of rects) {
      const v = 120 + rnd() * 44
      c.fillStyle = `rgb(${v},${v},${v})`
      c.fillRect(x + 3, y + 3, rw - 6, rh - 6)
      c.fillStyle = '#2a2a2a'
      for (const [bx, by] of [[14, 14], [rw - 14, 14], [14, rh - 14], [rw - 14, rh - 14]] as const) {
        c.beginPath()
        c.arc(x + bx, y + by, 3, 0, 7)
        c.fill()
      }
    }
    // Directional scuffing.
    for (let i = 0; i < 900; i++) {
      const v = rnd() > 0.5 ? 210 : 60
      c.strokeStyle = `rgba(${v},${v},${v},${rnd() * 0.1})`
      const x = rnd() * w
      const y = rnd() * h
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 10 + rnd() * 70, y + rnd() * 2)
      c.stroke()
    }
  }, false),
)

/** Grated deck plate for the chamber floor and the hall. */
export const deckMap = once(() =>
  make(512, 512, (c, w, h) => {
    const rnd = seeded(21)
    c.fillStyle = '#6e6e6e'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#9a9a9a'
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        c.save()
        c.translate(x * 32 + 16, y * 32 + 16)
        c.rotate((x + y) % 2 ? 0.78 : -0.78)
        c.fillRect(-9, -2, 18, 4)
        c.restore()
      }
    c.strokeStyle = '#1c1c1c'
    c.lineWidth = 5
    c.strokeRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const r = 20 + rnd() * 70
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, `rgba(30,30,30,${rnd() * 0.3})`)
      g.addColorStop(1, 'rgba(30,30,30,0)')
      c.save()
      c.translate(rnd() * w, rnd() * h)
      c.fillStyle = g
      c.fillRect(-r, -r, r * 2, r * 2)
      c.restore()
    }
  }, false),
)

export const hazardMap = once(() =>
  make(256, 64, (c, w, h) => {
    c.fillStyle = '#14100c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#d96a1c'
    for (let x = -64; x < w + 64; x += 64) {
      c.beginPath()
      c.moveTo(x, h)
      c.lineTo(x + 32, h)
      c.lineTo(x + 32 + h, 0)
      c.lineTo(x + h, 0)
      c.fill()
    }
    c.globalAlpha = 0.35
    const rnd = seeded(3)
    c.fillStyle = '#0a0806'
    for (let i = 0; i < 260; i++) c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 2)
  }),
)

export const alloyFace = once(() =>
  make(256, 256, (c, w, h) => {
    c.fillStyle = '#8e9aa6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#5c6772'
    c.fillRect(20, 20, w - 40, h - 40)
    c.fillStyle = '#7b8792'
    c.fillRect(28, 28, w - 56, h - 56)
    c.fillStyle = '#46505a'
    c.fillRect(28, h / 2 - 3, w - 56, 6)
    c.fillStyle = '#b9c6d1'
    c.font = '600 34px "Barlow Condensed"'
    c.fillText('AL-7', 42, 74)
    c.font = '500 17px "Barlow Condensed"'
    c.fillText('TEST MASS', 42, 98)
  }),
)

export const crateFace = once(() =>
  make(256, 256, (c, w, h) => {
    c.fillStyle = '#5a6672'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#39434d'
    c.fillRect(26, 26, w - 52, h - 52)
    c.strokeStyle = '#6f7c88'
    c.lineWidth = 18
    c.beginPath()
    c.moveTo(34, 34)
    c.lineTo(w - 34, h - 34)
    c.moveTo(w - 34, 34)
    c.lineTo(34, h - 34)
    c.stroke()
    c.fillStyle = '#d7e1ea'
    c.fillRect(70, 100, 116, 56)
    c.fillStyle = '#1a2128'
    c.font = '600 40px "Barlow Condensed"'
    c.textAlign = 'center'
    c.fillText('SEALED', 128, 142)
  }),
)

export const massFace = once(() =>
  make(256, 256, (c, w, h) => {
    c.fillStyle = '#2c3036'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c4601c'
    c.fillRect(0, 176, w, 26)
    c.fillStyle = '#aeb7c0'
    c.font = '600 78px "Barlow Condensed"'
    c.fillText('W', 26, 98)
    c.font = '500 24px "Barlow Condensed"'
    c.fillText('19.3 g/cm³', 26, 134)
  }),
)

/** Soft round falloff used by glows and dust. */
export const glowMap = once(() =>
  make(128, 128, (c, w) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(255,255,255,0.42)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.09)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, w, w)
  }),
)

/** Stencilled facility signage. */
export const signTexture = (lines: { text: string; size: number; display?: boolean }[], w = 512, h = 256) =>
  make(w, h, (c) => {
    c.fillStyle = '#ffffff'
    let y = 8
    for (const line of lines) {
      c.font = `${line.display ? 400 : 600} ${line.size}px "${line.display ? 'Michroma' : 'Barlow Condensed'}"`
      y += line.size
      c.fillText(line.text, 4, y)
      y += line.size * 0.22
    }
  })

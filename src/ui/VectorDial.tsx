import { Lock } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import { DOWN, UP, angleDistance } from '@/lib/math'
import { directionLabel } from '@/lib/format'

const R = 60
const SNAP = 0.1
const cardinals = [0, UP, Math.PI, DOWN]
const ticks = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2)
const G = 9.81

/** Shows the applied gravity vector live, and steers it when the experiment allows. */
export function VectorDial({ steerable }: { steerable: boolean }) {
  const angle = useGame((s) => s.angle)
  const strength = useGame((s) => s.strength)
  const arrow = useRef<SVGGElement>(null)
  const shaft = useRef<SVGLineElement>(null)
  const dragging = useRef(false)

  // The arrow follows the measured field each frame, so the spool-up of a flip is visible.
  useEffect(() => {
    let id = 0
    const draw = () => {
      const { x, y } = runtime.field
      const len = Math.min(1, Math.hypot(x, y) / (G * 2))
      if (arrow.current && shaft.current) {
        const show = len > 0.01
        arrow.current.style.opacity = show ? '1' : '0'
        if (show) {
          arrow.current.setAttribute('transform', `rotate(${(-Math.atan2(y, x) * 180) / Math.PI})`)
          const tip = 13 + len * 33
          shaft.current.setAttribute('x2', String(tip))
          ;(shaft.current.nextElementSibling as SVGPathElement).setAttribute('transform', `translate(${tip} 0)`)
        }
      }
      id = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(id)
  }, [])

  const steer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    let a = Math.atan2(r.top + r.height / 2 - e.clientY, e.clientX - r.left - r.width / 2)
    a = cardinals.find((c) => angleDistance(c, a) < SNAP) ?? a
    useGame.getState().setAngle(a)
  }
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (step && steerable) e.preventDefault()
  }

  return (
    <div className="relative h-full w-full">
      <svg
        viewBox="-74 -74 148 148"
        className={`h-full w-full touch-none ${steerable ? 'cursor-grab active:cursor-grabbing' : ''}`}
        role={steerable ? 'slider' : 'img'}
        tabIndex={steerable ? 0 : undefined}
        aria-label="Gravity direction"
        aria-valuemin={steerable ? 0 : undefined}
        aria-valuemax={steerable ? 360 : undefined}
        aria-valuenow={steerable ? Math.round(((angle - DOWN) * 180) / Math.PI + 360) % 360 : undefined}
        aria-valuetext={steerable ? directionLabel(angle, strength || 1) : undefined}
        onKeyDown={key}
        onPointerDown={(e) => {
          if (!steerable) return
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          steer(e)
        }}
        onPointerMove={(e) => { if (dragging.current) steer(e) }}
        onPointerUp={() => { dragging.current = false }}
        onPointerCancel={() => { dragging.current = false }}
      >
        <circle r="72" fill="#050b13" fillOpacity="0.8" />
        {ticks.map((a, i) => {
          const major = i % 12 === 0
          const inner = major ? R - 8 : R - 3
          return (
            <line key={i} x1={Math.cos(a) * inner} y1={Math.sin(a) * inner} x2={Math.cos(a) * (R + 2)} y2={Math.sin(a) * (R + 2)}
              stroke={major ? '#dfe9f2' : '#6d8193'} strokeWidth={major ? 2 : 1} />
          )
        })}
        {/* Commanded direction */}
        <g transform={`rotate(${(-angle * 180) / Math.PI})`} opacity={strength === 0 ? 0.35 : 1}>
          <path d={`M${R - 9} 0 L${R + 9} -7.500 L${R + 9} 7.500 Z`} fill={steerable ? '#ffffff' : '#93a6b8'} />
        </g>
        {/* Applied field */}
        <g ref={arrow}>
          <line ref={shaft} x1="0" x2="30" y1="0" y2="0" stroke="#6fdcff" strokeWidth="4" />
          <path d="M-3 -9 L12 0 L-3 9 Z" fill="#6fdcff" />
        </g>
        <circle r="5.500" fill={strength === 0 ? 'none' : '#6fdcff'} stroke="#6fdcff" strokeWidth="2" />
        {strength === 0 && <circle r="13" fill="none" stroke="#6fdcff" strokeWidth="1.500" strokeDasharray="3 4" />}
      </svg>
      {!steerable && (
        <span className="absolute bottom-[21%] right-[21%] text-mute" title="Free steering is locked in this experiment"><Lock size={13} aria-label="Direction locked to vertical" /></span>
      )}
    </div>
  )
}

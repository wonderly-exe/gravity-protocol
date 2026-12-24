import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MeshBasicMaterial, type Group, type Mesh } from 'three'
import { gravityRules } from '@/game/missions'
import { runtime } from '@/game/runtime'
import { useGame } from '@/game/store'
import { smoothing } from '@/lib/math'
import { G } from '@/physics/Director'
import { commands } from '@/ui/commands'
import { geo } from './geometries'
import { hdr, materials, palette } from './materials'
import { signTexture } from './textures'

const lit = hdr(palette.cyan, 1.7)
const idle = hdr(palette.cyan, 0.28)
const hot = hdr(palette.orange, 1.7)
const off = hdr(palette.white, 0.04)

function Button({ label, y, active, enabled, onPress }: {
  label: string; y: number; active: boolean; enabled: boolean; onPress: () => void
}) {
  const m = materials()
  const cap = useRef<Mesh>(null)
  const [hover, setHover] = useState(false)
  const pressed = useRef(0)
  const text = useMemo(() => new MeshBasicMaterial({
    map: signTexture([{ text: label, size: 92 }], 512, 128), transparent: true, depthWrite: false, color: '#cfe0ee',
  }), [label])
  const glow = useMemo(() => new MeshBasicMaterial(), [])
  useEffect(() => () => { text.map?.dispose(); text.dispose(); glow.dispose() }, [text, glow])

  useFrame((_, dt) => {
    pressed.current = Math.max(0, pressed.current - dt * 4)
    if (cap.current) cap.current.position.z = 0.2 - pressed.current * 0.1
    glow.color.lerp(!enabled ? off : active ? hot : hover ? lit : idle, smoothing(dt, 0.08))
  })

  const press = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (!enabled) return
    pressed.current = 1
    onPress()
  }
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={geo.unitBox} material={m.dark} scale={[1.42, 0.62, 0.12]} position={[0, 0, 0.12]} />
      <mesh
        ref={cap} geometry={geo.unitBox} material={glow} scale={[0.3, 0.42, 0.14]} position={[-0.48, 0, 0.2]}
      />
      <mesh material={text} position={[0.24, -0.03, 0.2]} raycast={() => null}><planeGeometry args={[0.92, 0.23]} /></mesh>
      <mesh
        geometry={geo.unitBox} scale={[1.5, 0.7, 0.3]} position={[0, 0, 0.2]} visible={false}
        onPointerDown={press}
        onPointerOver={() => { setHover(true); if (enabled) document.body.classList.add('can-press') }}
        onPointerOut={() => { setHover(false); document.body.classList.remove('can-press') }}
      />
    </group>
  )
}

const SEGMENTS = 10

function Gauge({ read }: { read: () => number }) {
  const group = useRef<Group>(null)
  const mats = useMemo(() => Array.from({ length: SEGMENTS }, () => new MeshBasicMaterial({ color: off })), [])
  useEffect(() => () => mats.forEach((x) => x.dispose()), [mats])
  useFrame(() => {
    const level = read() * SEGMENTS
    mats.forEach((mat, i) => mat.color.copy(i < level - 0.05 ? lit : off))
  })
  return (
    <group ref={group} position={[-0.6, 1.72, 0.16]}>
      {mats.map((mat, i) => (
        <mesh key={i} geometry={geo.unitBox} material={mat} scale={[0.09, 0.2 + i * 0.022, 0.04]} position={[i * 0.133, i * 0.011, 0]} />
      ))}
    </group>
  )
}

/** Physical control panels beside the chamber. They run the same commands as the HUD. */
export function Consoles() {
  const m = materials()
  const mode = useGame((s) => s.mode)
  const live = useGame((s) => s.phase === 'play' && s.outcome === 'running' && !s.menuOpen)
  const inverted = useGame((s) => Math.sin(s.angle) > 0.5)
  const zero = useGame((s) => s.strength === 0)
  const paused = useGame((s) => s.simPaused)
  const rules = gravityRules(mode)
  return (
    <>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 9.7, 2.5, 1.6]} rotation={[-0.06, -sx * 0.3, 0]}>
          <mesh geometry={geo.unitBox} material={m.hull} scale={[1.8, 2.9, 0.22]} position={[0, 0.75, 0]} />
          <mesh geometry={geo.unitBox} material={m.frame} scale={[0.5, 3.2, 0.3]} position={[0, -2.1, -0.1]} />
          {sx < 0 ? (
            <>
              <Gauge read={() => runtime.field.length() / G / 2} />
              <Button label="INVERT" y={0.95} enabled={live && rules.invert} active={inverted} onPress={commands.invert} />
              <Button label="ZERO G" y={0.15} enabled={live && rules.zero} active={zero} onPress={commands.zero} />
            </>
          ) : (
            <>
              <Gauge read={() => useGame.getState().integrity / 100} />
              <Button label="PAUSE" y={0.95} enabled={live} active={paused} onPress={commands.toggleSim} />
              <Button label="RESET" y={0.15} enabled={live} active={false} onPress={commands.reset} />
            </>
          )}
        </group>
      ))}
    </>
  )
}

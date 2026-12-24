import { MeshReflectorMaterial } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { CatmullRomCurve3, DoubleSide, MeshBasicMaterial, TubeGeometry, Vector3 } from 'three'
import { useGame } from '@/game/store'
import { seeded } from '@/lib/math'
import { Boxes, type BoxSpec } from './Boxes'
import { geo } from './geometries'
import { materials } from './materials'
import { signTexture } from './textures'

const FLOOR = -1.2
const WALL_X = 19
const BACK = -17

/** Everything outside the chamber. Laid out once from a seeded generator, then drawn instanced. */
const layout = () => {
  const rnd = seeded(42)
  const columns: BoxSpec[] = []
  const lamps: BoxSpec[] = []
  const beams: BoxSpec[] = []
  const rails: BoxSpec[] = []
  const racks: BoxSpec[] = []
  const pips: BoxSpec[] = []
  const pipes: BoxSpec[] = []

  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 15 - i * 5.2
      columns.push({ p: [side * (WALL_X - 0.9), 6.5, z], s: [1.6, 16, 1.1] })
      columns.push({ p: [side * (WALL_X - 2.1), 0.2, z], s: [1.2, 3, 0.8], r: [0, 0, side * 0.28] })
      lamps.push({ p: [side * (WALL_X - 1.74), 5.6, z], s: [0.05, 5.2, 0.12] })
    }
    // Catwalk
    columns.push({ p: [side * (WALL_X - 3), 4.6, -1], s: [3, 0.22, 34] })
    for (const y of [5.4, 5.9]) rails.push({ p: [side * (WALL_X - 4.45), y, -1], s: [0.06, 0.06, 34] })
    for (let i = 0; i < 18; i++) rails.push({ p: [side * (WALL_X - 4.45), 5.3, 15.5 - i * 2], s: [0.06, 1.3, 0.06] })
    // Equipment racks beneath it
    for (let i = 0; i < 9; i++) {
      const z = 9 - i * 2.6
      const h = 2.4 + rnd() * 1.3
      const x = side * (WALL_X - 4.6)
      racks.push({ p: [x, FLOOR + h / 2, z], s: [1.5, h, 2.1] })
      for (let k = 0; k < 7; k++) {
        if (rnd() < 0.45) continue
        pips.push({ p: [x - side * 0.77, FLOOR + 0.5 + k * 0.32, z - 0.75 + rnd() * 1.4], s: [0.02, 0.045, 0.1 + rnd() * 0.35] })
      }
    }
    // Pipe runs
    for (let k = 0; k < 4; k++) {
      pipes.push({ p: [side * (WALL_X - 0.6 - k * 0.42), 9.4 + k * 0.42, -1], s: [0.17, 36, 0.17], r: [Math.PI / 2, 0, 0] })
    }
    // Conduits feeding the ring
    for (let k = 0; k < 3; k++) {
      pipes.push({ p: [side * (11.5 + k * 0.9), 4 + k * 1.6, -13.5], s: [0.24, 11, 0.24], r: [0, 0, Math.PI / 2 + side * 0.16] })
    }
  }
  for (let i = 0; i < 8; i++) {
    beams.push({ p: [0, 13.6, 15 - i * 4.4], s: [WALL_X * 2, 0.9, 0.7] })
    beams.push({ p: [0, 12.5, 15 - i * 4.4], s: [WALL_X * 2, 0.16, 1] })
  }
  for (const x of [-9, -3, 3, 9]) beams.push({ p: [x, 12.9, -1], s: [0.35, 0.5, 34] })
  return { columns, lamps, beams, rails, racks, pips, pipes }
}

const cables = () =>
  [-10.4, -8.8, 8.6, 10.6].map((x, i) => {
    const end = Math.sign(x) * 7.7
    return new TubeGeometry(
      new CatmullRomCurve3([
        new Vector3(x, 13, -2 - i), new Vector3(x * 1.02, 10.4 - (i % 2), -1.5),
        new Vector3(end * 1.08, 9.2, -1), new Vector3(end, 8.6, -0.6),
      ]), 20, 0.07 + (i % 2) * 0.04, 6,
    )
  })

function Sign({ text, position, width, opacity, size }: {
  text: string; position: [number, number, number]; width: number; opacity: number; size: number
}) {
  const material = useMemo(() => {
    const map = signTexture([{ text, size, display: true }], 1024, 256)
    return new MeshBasicMaterial({ map, color: '#9fb3c6', transparent: true, opacity, depthWrite: false, side: DoubleSide })
  }, [text, opacity, size])
  useEffect(() => () => { material.map?.dispose(); material.dispose() }, [material])
  return (
    <mesh position={position} material={material}>
      <planeGeometry args={[width, width / 4]} />
    </mesh>
  )
}

export function Facility() {
  const m = materials()
  const tier = useGame((s) => s.tier)
  const parts = useMemo(layout, [])
  const tubes = useMemo(cables, [])
  useEffect(() => () => tubes.forEach((t) => t.dispose()), [tubes])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR, 0]} receiveShadow material={tier === 'high' ? undefined : m.floor}>
        <planeGeometry args={[WALL_X * 2, 60]} />
        {tier === 'high' && (
          <MeshReflectorMaterial
            resolution={512} mirror={0.6} mixBlur={6} mixStrength={2.4} blur={[260, 90]} depthScale={0.6}
            minDepthThreshold={0.3} maxDepthThreshold={1.3} color="#0d141c" metalness={0.8} roughness={0.75}
            roughnessMap={m.floor.roughnessMap}
          />
        )}
      </mesh>
      <mesh position={[0, 6.5, BACK]} material={m.wall}><planeGeometry args={[WALL_X * 2, 18]} /></mesh>
      <mesh position={[-WALL_X, 6.5, 0]} rotation={[0, Math.PI / 2, 0]} material={m.wall}><planeGeometry args={[60, 18]} /></mesh>
      <mesh position={[WALL_X, 6.5, 0]} rotation={[0, -Math.PI / 2, 0]} material={m.wall}><planeGeometry args={[60, 18]} /></mesh>
      <Boxes items={parts.columns} material={m.hull} />
      <Boxes items={parts.beams} material={m.dark} />
      <Boxes items={parts.rails} material={m.pipe} />
      <Boxes items={parts.racks} material={m.hull} />
      <Boxes items={parts.pipes} material={m.pipe} geometry={geo.cylinder} />
      <Boxes items={parts.lamps} material={m.lampCyan} />
      <Boxes items={parts.pips} material={m.pip} />
      {tubes.map((g, i) => <mesh key={i} geometry={g} material={m.dark} />)}
      <Sign text="GRAVITY PROTOCOL" position={[-2.6, 7.98, 3.03]} width={4} opacity={0.8} size={58} />
      <Sign text="TEST CHAMBER 09" position={[3.8, 7.98, 3.03]} width={4} opacity={0.8} size={58} />
    </group>
  )
}

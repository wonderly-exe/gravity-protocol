import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, MeshBasicMaterial, RingGeometry, ShaderMaterial, Vector3, type Mesh,
} from 'three'
import { runtime } from '@/game/runtime'
import { subscribe } from '@/physics/effects'
import { hdr, palette } from './materials'

const SPARKS = 160
const RINGS = 9

/** Impact sparks (GPU ballistic, falling along the live field) and confirmation rings. Fixed pools, no allocation. */
export function Feedback() {
  const time = useRef(0)
  const cursor = useRef(0)
  const rings = useRef<(Mesh | null)[]>([])
  const ringAge = useRef<number[]>(Array(RINGS).fill(9))
  const ringCursor = useRef(0)

  const sparks = useMemo(() => {
    const g = new BufferGeometry()
    for (const [name, size] of [['position', 3], ['velocity', 3], ['birth', 1], ['warm', 1]] as const) {
      const a = new BufferAttribute(new Float32Array(SPARKS * size).fill(name === 'birth' ? -99 : 0), size)
      a.setUsage(DynamicDrawUsage)
      g.setAttribute(name, a)
    }
    const m = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uField: { value: new Vector3() }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 velocity; attribute float birth, warm; uniform float uTime, uScale; uniform vec3 uField;
        varying float vLife; varying float vWarm;
        void main() {
          float t = uTime - birth; vLife = clamp(1.0 - t / 0.7, 0.0, 1.0); vWarm = warm;
          vec3 p = position + velocity * t + 0.5 * uField * t * t;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = vLife > 0.0 ? uScale * 0.075 * vLife / -mv.z : 0.0;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vLife; varying float vWarm;
        void main() {
          if (vLife <= 0.0) discard;
          float d = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
          vec3 c = mix(vec3(0.55, 0.9, 1.2), vec3(1.8, 0.75, 0.25), vWarm);
          gl_FragColor = vec4(c * d * vLife * 1.8, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    })
    return { g, m }
  }, [])
  const ringAssets = useMemo(() => ({
    geometry: new RingGeometry(0.94, 1, 64),
    materials: Array.from({ length: RINGS }, () => new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending })),
    good: hdr(palette.cyan, 2),
    bad: hdr(palette.orange, 2),
  }), [])

  useEffect(() => {
    const spark = (x: number, y: number, z: number, count: number, speed: number, warm: number) => {
      const at = (name: string) => sparks.g.getAttribute(name) as BufferAttribute
      for (let i = 0; i < count; i++) {
        const n = (cursor.current = (cursor.current + 1) % SPARKS)
        const a = Math.random() * Math.PI * 2
        const s = speed * (0.3 + Math.random() * 0.7)
        at('position').setXYZ(n, x, y, z)
        at('velocity').setXYZ(n, Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.3) * s)
        at('birth').setX(n, time.current)
        at('warm').setX(n, warm)
      }
      for (const name of ['position', 'velocity', 'birth', 'warm']) at(name).needsUpdate = true
    }
    return subscribe((e) => {
      if (e.type === 'impact' && e.speed > 3.5) spark(e.x, e.y, e.z, Math.min(14, Math.round(e.speed)), 1 + e.speed * 0.28, 1)
      if (e.type === 'burst' || e.type === 'flare') {
        const bad = e.type === 'burst' && e.tone === 'bad'
        spark(e.x, e.y, 0.3, 18, 4, bad ? 1 : 0)
        const i = (ringCursor.current = (ringCursor.current + 1) % RINGS)
        const mesh = rings.current[i]
        if (!mesh) return
        ringAge.current[i] = 0
        mesh.position.set(e.x, e.y, 0.4)
        ringAssets.materials[i]!.color.copy(bad ? ringAssets.bad : ringAssets.good)
      }
    })
  }, [sparks, ringAssets])
  useEffect(() => () => {
    sparks.g.dispose()
    sparks.m.dispose()
    ringAssets.geometry.dispose()
    ringAssets.materials.forEach((m) => m.dispose())
  }, [sparks, ringAssets])

  useFrame(({ size, viewport }, dt) => {
    time.current += dt
    sparks.m.uniforms.uTime!.value = time.current
    ;(sparks.m.uniforms.uField!.value as Vector3).copy(runtime.field)
    sparks.m.uniforms.uScale!.value = size.height * viewport.dpr * 1.6
    rings.current.forEach((mesh, i) => {
      if (!mesh) return
      const t = (ringAge.current[i]! += dt) / 0.8
      mesh.visible = t < 1
      if (!mesh.visible) return
      mesh.scale.setScalar(0.4 + (1 - (1 - t) ** 3) * 1.9)
      ringAssets.materials[i]!.opacity = (1 - t) ** 2
    })
  })
  return (
    <>
      <points geometry={sparks.g} material={sparks.m} frustumCulled={false} raycast={() => null} />
      {ringAssets.materials.map((mat, i) => (
        <mesh key={i} ref={(r) => { rings.current[i] = r }} geometry={ringAssets.geometry} material={mat} visible={false} raycast={() => null} />
      ))}
    </>
  )
}

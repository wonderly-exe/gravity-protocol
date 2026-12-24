import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, ShaderMaterial, TorusGeometry, type Group } from 'three'
import { missionOrder } from '@/game/missions'
import { runtime, stageLight } from '@/game/runtime'
import { completedCount, useGame } from '@/game/store'
import { smoothing } from '@/lib/math'
import { Boxes, type BoxSpec } from './Boxes'
import { materials } from './materials'

const Z = -11
const RADIUS = 7

const around = (count: number, radius: number, size: BoxSpec['s'], z = 0): BoxSpec[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return { p: [Math.cos(a) * radius, Math.sin(a) * radius, z], s: size, r: [0, 0, a] }
  })

const irisVertex = /* glsl */ `
  varying vec2 vP;
  void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
/** Polar noise that spirals inward. Spin follows field strength. */
const irisFragment = /* glsl */ `
  uniform float uTime, uPower, uRadius, uSurge;
  uniform vec3 uStable, uUnstable;
  uniform float uRepaired;
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    float r = length(vP) / uRadius;
    if (r > 1.0) discard;
    float twist = uTime + 2.6 / (r + 0.25);
    mat2 rot = mat2(cos(twist), -sin(twist), sin(twist), cos(twist));
    vec2 q = rot * (vP / uRadius);
    float n = noise(q * 5.0) * 0.6 + noise(q * 13.0 + 4.0) * 0.3 + noise(q * 29.0) * 0.1;
    float arms = smoothstep(0.42, 0.85, n);
    float rim = smoothstep(0.72, 1.0, r) * 0.55;
    float well = smoothstep(0.02, 0.34, r);
    float core = exp(-pow((r - 0.2) * 9.0, 2.0)) * 0.9;
    float light = (arms * (0.16 + 0.5 * r * r) + rim * (0.4 + n) + core * 0.5) * well;
    // Repaired sectors calm the ring from the centre outward.
    float calm = smoothstep(-0.12, 0.12, uRepaired * 1.3 - 0.12 - r + (n - 0.5) * 0.25);
    vec3 color = mix(uUnstable, uStable, calm);
    gl_FragColor = vec4(color * light * uPower * (0.34 + uSurge * 0.9), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const stable = new Color('#1fa4e8')
const unstable = new Color('#ff6a22')

/** The failed experiment itself: the gravity ring behind the chamber. */
export function RingEngine() {
  const m = materials()
  const rotor = useRef<Group>(null)
  const parts = useMemo(() => ({
    outer: around(24, RADIUS + 0.35, [1.5, 0.8, 1.9]),
    ribs: around(48, RADIUS - 0.72, [0.5, 0.14, 1.2]),
    lamps: around(24, RADIUS - 0.35, [0.06, 0.62, 0.5], 0.62),
    vanes: around(12, RADIUS - 1.35, [0.75, 0.26, 0.42], 0.1),
    mounts: [
      { p: [-7.6, 0.4, 0], s: [2.6, 3.4, 2.6], r: [0, 0, 0.35] },
      { p: [7.6, 0.4, 0], s: [2.6, 3.4, 2.6], r: [0, 0, -0.35] },
      { p: [0, -4.4, 0], s: [9, 1.8, 3] },
    ] as BoxSpec[],
  }), [])
  const torus = useMemo(() => ({
    shell: new TorusGeometry(RADIUS, 0.42, 14, 96),
    inner: new TorusGeometry(RADIUS - 1.35, 0.13, 10, 96),
  }), [])
  const iris = useMemo(() => new ShaderMaterial({
    vertexShader: irisVertex,
    fragmentShader: irisFragment,
    uniforms: {
      uTime: { value: 0 }, uPower: { value: 0 }, uRadius: { value: RADIUS - 1.4 }, uSurge: { value: 0 },
      uStable: { value: stable }, uUnstable: { value: unstable }, uRepaired: { value: 0 },
    },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  }), [])

  useFrame((_, dt) => {
    const g = runtime.field.length() / 9.81
    const spin = (0.12 + g * 0.3 + stageLight.surge * 1.2) * dt
    iris.uniforms.uTime!.value += spin
    iris.uniforms.uPower!.value = stageLight.power
    iris.uniforms.uSurge!.value = stageLight.surge
    const repaired = completedCount(useGame.getState().progress, missionOrder) / missionOrder.length
    const shown = iris.uniforms.uRepaired!
    shown.value += (repaired - shown.value) * smoothing(dt, 1.2)
    if (rotor.current) rotor.current.rotation.z -= spin * 0.6
  })

  return (
    <group position={[0, 4, Z]}>
      <mesh geometry={torus.shell} material={m.frame} />
      <Boxes items={parts.outer} material={m.hull} />
      <Boxes items={parts.lamps} material={m.lampCyan} />
      <Boxes items={parts.mounts} material={m.hull} />
      <group ref={rotor}>
        <mesh geometry={torus.inner} material={m.pipe} />
        <Boxes items={parts.ribs} material={m.pipe} />
        <Boxes items={parts.vanes} material={m.frame} />
      </group>
      <mesh material={iris} position={[0, 0, -0.4]}><circleGeometry args={[RADIUS - 1.4, 64]} /></mesh>
    </group>
  )
}

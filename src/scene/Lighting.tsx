import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending, BackSide, CylinderGeometry, ShaderMaterial, type FogExp2, type PointLight, type SpotLight,
} from 'three'
import { missionOrder } from '@/game/missions'
import { stageLight } from '@/game/runtime'
import { completedCount, useGame } from '@/game/store'
import { materials, palette } from './materials'
import { geo } from './geometries'

/** Soft light shafts: an open cone that fades along its length and toward its silhouette. */
const shaftMaterial = () => new ShaderMaterial({
  uniforms: { uPower: { value: 0 }, uColor: { value: palette.ice } },
  vertexShader: /* glsl */ `
    varying float vY; varying float vFacing;
    void main() {
      vY = uv.y;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uPower; uniform vec3 uColor; varying float vY; varying float vFacing;
    void main() {
      float a = pow(vFacing, 2.4) * pow(vY, 1.7) * 0.07;
      gl_FragColor = vec4(uColor * a * uPower, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: AdditiveBlending, side: BackSide,
})

const shaft = new CylinderGeometry(0.5, 2.6, 9.5, 28, 1, true)

export function Lighting() {
  const m = materials()
  const tier = useGame((s) => s.tier)
  const scene = useThree((s) => s.scene)
  const key = useRef<SpotLight>(null)
  const ring = useRef<PointLight>(null)
  const beacons = [useRef<PointLight>(null), useRef<PointLight>(null)]
  const volume = useMemo(shaftMaterial, [])

  useFrame(({ clock, camera }) => {
    const { power, surge, alarm } = stageLight
    scene.environmentIntensity = 0.05 + 0.95 * power
    ;(scene.fog as FogExp2 | null) && ((scene.fog as FogExp2).density = 0.42 / Math.max(17, camera.position.length()))
    if (key.current) key.current.intensity = 1700 * power
    if (ring.current) ring.current.intensity = (130 + surge * 380) * power
    volume.uniforms.uPower!.value = power * power
    // Beacons calm down as sectors are repaired.
    const broken = 1 - completedCount(useGame.getState().progress, missionOrder) / missionOrder.length
    const t = clock.elapsedTime
    beacons.forEach((b, i) => {
      const pulse = Math.max(0, Math.sin(t * 2.1 + i * 2.4)) ** 3
      if (b.current) b.current.intensity = pulse * 60 * alarm * (0.25 + 0.75 * broken)
    })
  })

  return (
    <>
      <color attach="background" args={[palette.void]} />
      <fogExp2 attach="fog" args={[palette.fog, 0.022]} />
      <spotLight
        ref={key} position={[4, 15, 9]} angle={0.72} penumbra={0.8} distance={40} decay={2} color="#d3e8f7"
        castShadow={tier !== 'low'} shadow-mapSize={tier === 'high' ? 2048 : 1024} shadow-bias={-0.0006} shadow-normalBias={0.03}
        shadow-camera-near={5} shadow-camera-far={30}
      />
      <pointLight ref={ring} position={[0, 4.5, -7.5]} color={palette.cyan} distance={26} decay={2} />
      <pointLight ref={beacons[0]} position={[-9.7, 5.1, 2.4]} color={palette.orange} distance={20} decay={2} />
      <pointLight ref={beacons[1]} position={[9.7, 5.1, 2.4]} color={palette.orange} distance={20} decay={2} />
      {[-9.7, 9.7].map((x) => (
        <group key={x} position={[x, 5, 1.5]} rotation={[Math.PI, 0, 0]}>
          <mesh geometry={geo.cylinder} material={m.dark} scale={[0.34, 0.2, 0.34]} />
          <mesh geometry={geo.cylinder} material={m.lampOrange} scale={[0.2, 0.34, 0.2]} position={[0, -0.24, 0]} />
        </group>
      ))}
      {[-4.4, 0, 4.4].map((x) => (
        <group key={x} position={[x, 0, -0.5]}>
          <mesh geometry={shaft} material={volume} position={[0, 7.4, 0]} raycast={() => null} />
          <mesh geometry={geo.cylinder} material={m.dark} scale={[0.75, 0.5, 0.75]} position={[0, 12.3, 0]} />
          <mesh geometry={geo.cylinder} material={m.lampIce} scale={[0.52, 0.06, 0.52]} position={[0, 12.05, 0]} />
        </group>
      ))}
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#0d161f']} />
        <Lightformer form="rect" intensity={5} color="#cfe6f5" position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[14, 1.4, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#cfe6f5" position={[0, 8, -4]} rotation-x={Math.PI / 2} scale={[14, 0.8, 1]} />
        <Lightformer form="ring" intensity={3} color="#3fbfef" position={[0, 2, -9]} scale={7} />
        <Lightformer form="rect" intensity={2.4} color="#4fc6f2" position={[-9, 2, 1]} rotation-y={Math.PI / 2} scale={[1, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ff8a3c" position={[9, 3, 3]} rotation-y={-Math.PI / 2} scale={[1.2, 2, 1]} />
        <Lightformer form="rect" intensity={1.7} color="#b9d3e4" position={[0, 4, 10]} rotation-y={Math.PI} scale={[12, 3, 1]} />
      </Environment>
    </>
  )
}

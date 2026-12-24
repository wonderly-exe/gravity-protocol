import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial, Vector3 } from 'three'
import { runtime, stageLight } from '@/game/runtime'
import { useGame } from '@/game/store'
import { seeded } from '@/lib/math'
import { CHAMBER } from '@/physics/catalog'

const COUNT = { low: 160, medium: 380, high: 700 }

/**
 * Suspended particles that drift along the real gravity vector, so the field is visible
 * even when nothing is falling. The whole motion is one uniform; the GPU wraps the volume.
 */
export function FieldDust() {
  const tier = useGame((s) => s.tier)
  const geometry = useMemo(() => {
    const rnd = seeded(11)
    const n = COUNT[tier]
    const p = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      p.set([rnd(), rnd(), rnd()], i * 3)
      seed[i] = rnd()
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(p, 3))
    g.setAttribute('seed', new BufferAttribute(seed, 1))
    return g
  }, [tier])
  const material = useMemo(() => new ShaderMaterial({
    uniforms: {
      uOffset: { value: new Vector3() }, uTime: { value: 0 }, uPower: { value: 0 }, uScale: { value: 1 },
      uSize: { value: new Vector3(CHAMBER.halfX * 2, CHAMBER.height, CHAMBER.halfZ * 2) },
    },
    vertexShader: /* glsl */ `
      attribute float seed; uniform vec3 uOffset, uSize; uniform float uTime, uScale; varying float vA;
      void main() {
        vec3 f = fract(position + uOffset * (0.5 + seed) / uSize);
        vec3 edge = smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.92, f);
        vec3 p = (f - vec3(0.5, 0.0, 0.5)) * uSize;
        p.x += sin(uTime * 0.4 + seed * 40.0) * 0.14;
        p.z += cos(uTime * 0.33 + seed * 31.0) * 0.14;
        vA = edge.x * edge.y * edge.z * (0.25 + 0.75 * fract(seed * 7.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uScale * (0.03 + 0.05 * fract(seed * 13.0)) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPower; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(0.62, 0.86, 1.0) * smoothstep(0.5, 0.0, d) * vA * uPower * 0.3, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  }), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ size, viewport }, dt) => {
    const u = material.uniforms
    if (!useGame.getState().simPaused) {
      ;(u.uOffset!.value as Vector3).addScaledVector(runtime.field, dt * 0.09)
      u.uTime!.value += dt
    }
    u.uPower!.value = stageLight.power
    u.uScale!.value = size.height * viewport.dpr * 1.6
  })
  return <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />
}

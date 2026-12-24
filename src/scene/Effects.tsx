import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

/** Bloom only. It carries the lighting mood; everything else (vignette) is CSS and costs nothing. */
export function Effects({ samples }: { samples: number }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const { composer, bloom } = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples })
    const composer = new EffectComposer(gl, target)
    const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.32, 0.6, 1.25)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(bloom)
    composer.addPass(new OutputPass())
    return { composer, bloom }
  }, [gl, scene, camera, samples])

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr)
    composer.setSize(size.width, size.height)
  }, [composer, size, viewport.dpr])
  useEffect(() => () => {
    bloom.dispose()
    composer.passes.forEach((p) => p.dispose?.())
    composer.dispose()
  }, [composer, bloom])

  // A positive priority hands rendering over from React Three Fiber to the composer.
  useFrame((_, dt) => composer.render(dt), 1)
  return null
}

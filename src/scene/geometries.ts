import {
  BoxGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Every geometry that appears more than once is created here a single time and shared. */
export const geo = {
  unitBox: new BoxGeometry(1, 1, 1),
  cube: new RoundedBoxGeometry(0.9, 0.9, 0.9, 2, 0.06),
  mass: new RoundedBoxGeometry(0.8, 0.8, 0.8, 2, 0.04),
  crate: new RoundedBoxGeometry(0.95, 0.95, 0.95, 2, 0.05),
  ball: new SphereGeometry(1, 32, 20),
  canister: new CylinderGeometry(0.33, 0.33, 1.15, 24),
  canisterCap: new CylinderGeometry(0.36, 0.36, 0.16, 24),
  crystal: new IcosahedronGeometry(0.6, 0),
  coreRing: new TorusGeometry(0.62, 0.045, 8, 40),
  band: new TorusGeometry(1, 0.05, 8, 40),
  cylinder: new CylinderGeometry(1, 1, 1, 20),
}

export const crystalPoints = (radius: number) => {
  const source = new IcosahedronGeometry(radius, 0)
  const points = new Float32Array(source.getAttribute('position').array)
  source.dispose()
  return points
}

import gsap from 'gsap'
import { CatmullRomCurve3, Vector3 } from 'three'

/** Camera intent. GSAP and input write it, CameraRig reads it once per frame. */
export const rig = {
  /** 0 to 1 along the opening move; above 1 means the cinematic is over. */
  intro: 0,
  cinematic: true,
  yaw: 0,
  pitch: 0,
  zoom: 1,
  shake: 0,
  /** Short dolly toward the chamber when an experiment ends. */
  push: 0,
  /** The player took over: stop any automatic framing still in progress. */
  hold() {
    gsap.killTweensOf(rig, 'yaw,pitch,zoom')
  },
  recenter() {
    gsap.to(rig, { yaw: 0, pitch: 0, zoom: 1, duration: 0.9, ease: 'power3.out', overwrite: 'auto' })
  },
}

const path = (points: [number, number, number][]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal')

/** Starts low beside the drifting debris, slips past the chamber, then rises to the hero frame. */
export const introPath = path([[-6.4, 1.1, 5.6], [-3.4, 1.7, 6.6], [2.2, 2.7, 8.8], [4.2, 4.3, 14], [0, 3.4, 20.5]])
export const introLook = path([[-1, 3.4, -4], [0.6, 3.6, -5], [0, 4, -6], [-0.4, 4.2, -5], [0, 4.7, -5]])

import { Color, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { alloyFace, crateFace, deckMap, hazardMap, massFace, panelMap, repeated } from './textures'

export const palette = {
  void: '#03060b',
  fog: '#050b14',
  cyan: new Color('#4fd4ff'),
  ice: new Color('#bfeaff'),
  orange: new Color('#ff6414'),
  white: new Color('#dfe9f2'),
}

/** HDR colour: values above 1 survive tone mapping and feed the bloom pass. */
export const hdr = (color: Color, intensity: number) => color.clone().multiplyScalar(intensity)

const build = () => {
  const std = (p: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(p)
  const panels = panelMap()
  return {
    // Architecture
    hull: std({ color: '#2a3440', metalness: 0.75, roughness: 0.85, roughnessMap: repeated(panels, 1, 1), bumpMap: repeated(panels, 1, 1), bumpScale: 1.2 }),
    wall: std({ color: '#1c2530', metalness: 0.6, roughness: 1, roughnessMap: repeated(panels, 9, 3), bumpMap: repeated(panels, 9, 3), bumpScale: 1.5 }),
    frame: std({ color: '#39444f', metalness: 0.9, roughness: 0.42 }),
    dark: std({ color: '#0e141b', metalness: 0.7, roughness: 0.55 }),
    pipe: std({ color: '#4a5560', metalness: 0.95, roughness: 0.32 }),
    deck: std({ color: '#28323d', metalness: 0.85, roughness: 0.75, roughnessMap: repeated(deckMap(), 7, 3), bumpMap: repeated(deckMap(), 7, 3), bumpScale: 1 }),
    floor: std({ color: '#121a23', metalness: 0.85, roughness: 0.62, roughnessMap: repeated(panels, 14, 14), bumpMap: repeated(panels, 14, 14), bumpScale: 0.6 }),
    hazard: std({ map: repeated(hazardMap(), 14, 1), metalness: 0.3, roughness: 0.7 }),
    // Objects
    cube: std({ map: alloyFace(), metalness: 0.92, roughness: 0.34 }),
    chrome: std({ color: '#e6eef5', metalness: 1, roughness: 0.07 }),
    canister: std({ color: '#7d8b98', metalness: 0.9, roughness: 0.28 }),
    cap: std({ color: '#c4601c', metalness: 0.5, roughness: 0.45 }),
    crystal: std({ color: '#0d4d6b', metalness: 0.2, roughness: 0.05, emissive: '#1a93c4', emissiveIntensity: 0.55, flatShading: true }),
    mass: std({ map: massFace(), metalness: 0.95, roughness: 0.45 }),
    polymer: std({ color: '#dfe5ea', metalness: 0, roughness: 0.55 }),
    crate: std({ map: crateFace(), metalness: 0.75, roughness: 0.45 }),
    coreShell: std({ color: '#1b232c', metalness: 1, roughness: 0.25 }),
    slug: std({ color: '#aab6c2', metalness: 1, roughness: 0.2 }),
    orbA: std({ color: '#cfe9f5', metalness: 1, roughness: 0.12, emissive: '#1583b0', emissiveIntensity: 0.35 }),
    orbB: std({ color: '#5d6a78', metalness: 1, roughness: 0.18 }),
    // Emitters
    lampCyan: new MeshBasicMaterial({ color: hdr(palette.cyan, 2.2) }),
    lampIce: new MeshBasicMaterial({ color: hdr(palette.ice, 2.6) }),
    lampOrange: new MeshBasicMaterial({ color: hdr(palette.orange, 1.35) }),
    pip: new MeshBasicMaterial({ color: hdr(palette.cyan, 1.1) }),
  }
}

export type Materials = ReturnType<typeof build>
let cache: Materials | undefined
/** Built on first use, after the fonts used in the canvas textures have loaded. */
export const materials = () => (cache ??= build())

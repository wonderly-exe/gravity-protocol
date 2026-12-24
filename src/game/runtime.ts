import { Vector3 } from 'three'
import type { Guide } from './types'

/**
 * Values that change every physics step. They live outside React on purpose:
 * readers sample them from their own animation frame, so nothing re-renders at 60 Hz.
 */
export const runtime = {
  /** Simulated seconds in this run. */
  time: 0,
  /** The clock waits for the player's first move. */
  started: false,
  guide: null as Guide | null,
  /** Gravity applied right now, in m/s². */
  field: new Vector3(),
  accuracy: 1,
  /** Fraction of the tether's force limit in use, 0 to 1. */
  tetherLoad: 0,
  heldSpeed: 0,
  heldMass: 0,
  moving: 0,
  fps: 60,
}

/** Presentation values animated by GSAP and read by the scene each frame. */
export const stageLight = {
  /** Facility power: 0 is dark, 1 is fully lit. */
  power: 0,
  /** 0 to 1, spikes when the field flips and decays. */
  surge: 0,
  /** Warning beacons, 0 to 1. */
  alarm: 1,
}

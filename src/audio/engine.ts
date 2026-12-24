import { clamp } from '@/lib/math'
import type { SoundMaterial } from '@/physics/catalog'

type Partial_ = [ratio: number, gain: number, decay: number]

/** Modal recipes: a struck object rings at a few inharmonic partials above a noise transient. */
const materials: Record<SoundMaterial, { base: number; partials: Partial_[]; noise: number; cutoff: number }> = {
  metal: { base: 320, partials: [[1, 0.5, 0.5], [2.76, 0.3, 0.32], [5.4, 0.16, 0.18]], noise: 0.35, cutoff: 3200 },
  heavy: { base: 92, partials: [[1, 0.9, 0.55], [2.1, 0.35, 0.3], [4.3, 0.1, 0.16]], noise: 0.6, cutoff: 900 },
  glass: { base: 980, partials: [[1, 0.35, 0.7], [2.3, 0.22, 0.5], [4.1, 0.12, 0.3]], noise: 0.12, cutoff: 6000 },
  soft: { base: 150, partials: [[1, 0.8, 0.12]], noise: 0.2, cutoff: 700 },
}

/**
 * All sound is synthesised at runtime, so there are no audio files to load or license.
 * Nothing is created until `unlock`, which must be called from a user gesture.
 */
class AudioEngine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private wet!: GainNode
  private noise!: AudioBuffer
  private hum!: { a: OscillatorNode; b: OscillatorNode; gain: GainNode; filter: BiquadFilterNode }
  private bed!: GainNode
  private volume = 0.7
  private muted = false
  private lastImpact = 0
  private impacts = 0

  get ready() {
    return this.ctx !== null
  }

  unlock() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    try {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
    } catch {
      return
    }
    const ctx = this.ctx
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.ratio.value = 8
    limiter.connect(ctx.destination)
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(limiter)

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    // Large-hall reverb from a decaying noise impulse.
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 2.8, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = impulse.getChannelData(c)
      let low = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length
        low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * t)
        d[i] = low * (1 - t) ** 3
      }
    }
    const reverb = ctx.createConvolver()
    reverb.buffer = impulse
    this.wet = ctx.createGain()
    this.wet.gain.value = 0.55
    this.wet.connect(reverb).connect(this.master)

    this.startAmbience()
    this.applyVolume(1.5)
  }

  setLevel(volume: number, muted: boolean) {
    this.volume = volume
    this.muted = muted
    if (this.ctx) this.applyVolume(0.08)
  }

  /** Stops the audio clock while the tab is hidden. */
  setSuspended(suspended: boolean) {
    if (!this.ctx) return
    void (suspended ? this.ctx.suspend() : this.ctx.resume())
  }

  private applyVolume(ramp: number) {
    const target = this.muted ? 0 : this.volume ** 1.6
    this.master.gain.setTargetAtTime(target, this.ctx!.currentTime, ramp / 3)
  }

  private startAmbience() {
    const ctx = this.ctx!
    this.bed = ctx.createGain()
    this.bed.gain.value = 0.5
    this.bed.connect(this.master)

    // Air handling: brown-ish noise that slowly breathes.
    const air = ctx.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    air.playbackRate.value = 0.35
    const airFilter = ctx.createBiquadFilter()
    airFilter.type = 'lowpass'
    airFilter.frequency.value = 210
    const airGain = ctx.createGain()
    airGain.gain.value = 0.34
    const breath = ctx.createOscillator()
    breath.frequency.value = 0.07
    const breathDepth = ctx.createGain()
    breathDepth.gain.value = 70
    breath.connect(breathDepth).connect(airFilter.frequency)
    air.connect(airFilter).connect(airGain).connect(this.bed)
    air.start()
    breath.start()

    // Sub drone, two oscillators beating against each other.
    for (const [freq, level] of [[41.2, 0.2], [41.7, 0.2], [61.8, 0.07]] as const) {
      const osc = ctx.createOscillator()
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.value = level
      osc.connect(g).connect(this.bed)
      osc.start()
    }

    // Generator hum. Pitch and brightness track the real field strength.
    const gain = ctx.createGain()
    gain.gain.value = 0
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 200
    filter.Q.value = 3
    const a = ctx.createOscillator()
    const b = ctx.createOscillator()
    a.type = b.type = 'sawtooth'
    a.frequency.value = 55
    b.frequency.value = 55.4
    a.connect(filter)
    b.connect(filter)
    filter.connect(gain).connect(this.bed)
    a.start()
    b.start()
    this.hum = { a, b, gain, filter }
  }

  /** Called a few times per second with the applied field, in g. */
  setField(g: number, active: boolean) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const f = 44 + g * 22
    this.hum.a.frequency.setTargetAtTime(f, t, 0.08)
    this.hum.b.frequency.setTargetAtTime(f * 1.006, t, 0.08)
    this.hum.filter.frequency.setTargetAtTime(120 + g * 260, t, 0.1)
    this.hum.gain.gain.setTargetAtTime(active ? 0.03 + g * 0.05 : 0, t, 0.15)
  }

  private envelope(peak: number, attack: number, decay: number, at: number) {
    const g = this.ctx!.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    return g
  }

  private tone(freq: number, to: number, peak: number, attack: number, decay: number, opts: { type?: OscillatorType; delay?: number; wet?: number } = {}) {
    const ctx = this.ctx
    if (!ctx) return
    const at = ctx.currentTime + (opts.delay ?? 0)
    const osc = ctx.createOscillator()
    osc.type = opts.type ?? 'sine'
    osc.frequency.setValueAtTime(freq, at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), at + attack + decay)
    const g = this.envelope(peak, attack, decay, at)
    osc.connect(g).connect(this.master)
    this.send(g, opts.wet ?? 0.4)
    osc.start(at)
    osc.stop(at + attack + decay + 0.05)
  }

  private burst(cutoff: number, peak: number, decay: number, opts: { type?: BiquadFilterType; delay?: number; wet?: number; to?: number; attack?: number } = {}) {
    const ctx = this.ctx
    if (!ctx) return
    const at = ctx.currentTime + (opts.delay ?? 0)
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = opts.type ?? 'lowpass'
    f.frequency.setValueAtTime(cutoff, at)
    if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, at + decay)
    const g = this.envelope(peak, opts.attack ?? 0.002, decay, at)
    src.connect(f).connect(g).connect(this.master)
    this.send(g, opts.wet ?? 0.4)
    src.start(at, Math.random())
    src.stop(at + decay + 0.1 + (opts.attack ?? 0))
  }

  private send(node: AudioNode, amount: number) {
    const s = this.ctx!.createGain()
    s.gain.value = amount
    node.connect(s).connect(this.wet)
  }

  impact(material: SoundMaterial, speed: number) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    // At most five voices per 60 ms, so a pile of objects does not turn into noise.
    if (now - this.lastImpact > 0.06) {
      this.lastImpact = now
      this.impacts = 0
    }
    if (++this.impacts > 5) return
    const r = materials[material]
    const level = clamp((speed - 0.5) / 11, 0.02, 1) ** 1.3 * 0.5
    const base = r.base * (0.92 + Math.random() * 0.16)
    for (const [ratio, gain, decay] of r.partials) this.tone(base * ratio, base * ratio * 0.985, level * gain, 0.002, decay * (0.6 + level), { wet: 0.35 })
    this.burst(r.cutoff, level * r.noise, 0.07, { wet: 0.5 })
  }

  uiTick() { this.tone(1900, 1500, 0.035, 0.001, 0.035, { wet: 0.05 }) }
  uiSelect() {
    this.tone(520, 540, 0.07, 0.002, 0.09, { type: 'triangle', wet: 0.2 })
    this.tone(1040, 1040, 0.03, 0.002, 0.12, { delay: 0.05, wet: 0.2 })
  }
  uiDenied() { this.tone(170, 120, 0.12, 0.004, 0.14, { type: 'square', wet: 0.1 }) }

  /** Field flip: a falling or rising sweep under a relay clunk. */
  gravityShift(up: boolean) {
    this.tone(up ? 58 : 190, up ? 190 : 46, 0.38, 0.03, 0.75)
    this.burst(up ? 260 : 1800, 0.16, 0.7, { type: 'bandpass', to: up ? 1900 : 220, attack: 0.05 })
    this.clunk(0.4)
  }
  gravityOff() {
    this.tone(150, 34, 0.36, 0.02, 1.1)
    this.burst(1400, 0.12, 1, { to: 90, attack: 0.04 })
  }
  clunk(level = 1, delay = 0) {
    this.tone(74, 38, 0.55 * level, 0.003, 0.34, { delay, wet: 0.9 })
    this.tone(211, 190, 0.12 * level, 0.002, 0.5, { delay, wet: 0.9 })
    this.burst(620, 0.3 * level, 0.12, { delay, wet: 0.9 })
  }
  lampOn(delay = 0) {
    this.clunk(0.55, delay)
    this.tone(2400, 2380, 0.012, 0.01, 0.8, { delay: delay + 0.04 })
  }
  tetherOn() { this.tone(240, 470, 0.09, 0.01, 0.13, { type: 'triangle' }) }
  tetherOff() { this.tone(430, 210, 0.07, 0.005, 0.12, { type: 'triangle' }) }
  spawn() {
    this.tone(180, 620, 0.12, 0.02, 0.2, { type: 'triangle' })
    this.burst(900, 0.08, 0.2, { to: 3000, type: 'bandpass' })
  }
  confirm() {
    this.tone(660, 660, 0.11, 0.004, 0.3)
    this.tone(990, 990, 0.09, 0.004, 0.42, { delay: 0.09 })
  }
  warning() {
    this.tone(440, 430, 0.13, 0.005, 0.16, { type: 'square', wet: 0.3 })
    this.tone(350, 340, 0.13, 0.005, 0.2, { type: 'square', delay: 0.18, wet: 0.3 })
  }
  countdown() { this.tone(880, 880, 0.07, 0.002, 0.07, { type: 'square', wet: 0.1 }) }
  success() {
    ;[220, 277.2, 329.6, 440, 554.4].forEach((f, i) => this.tone(f, f, 0.13, 0.06, 2.1 - i * 0.15, { delay: i * 0.11, type: 'triangle', wet: 0.8 }))
    this.tone(55, 55, 0.4, 0.05, 2)
  }
  failure() {
    ;[196, 185, 146.8].forEach((f, i) => this.tone(f, f * 0.94, 0.15, 0.03, 1.1, { delay: i * 0.22, type: 'sawtooth', wet: 0.6 }))
    this.tone(90, 28, 0.45, 0.02, 1.6)
  }
  titleHit() {
    this.tone(82, 27, 0.8, 0.004, 2.4, { wet: 0.8 })
    this.burst(2400, 0.35, 1.4, { to: 120, wet: 1 })
    ;[110, 164.8, 220].forEach((f) => this.tone(f, f, 0.09, 0.3, 3.4, { type: 'triangle', wet: 0.9 }))
  }
  riser(seconds: number) {
    this.burst(120, 0.22, 0.12, { to: 100, attack: seconds })
    this.tone(48, 170, 0.2, seconds, 0.12)
  }
}

export const audio = new AudioEngine()

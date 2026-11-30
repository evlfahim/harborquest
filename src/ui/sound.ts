/** Tiny WebAudio synth for HarborQuest sound effects — no assets, no dependencies. */

export type SoundName = 'coin' | 'dock' | 'repair' | 'cargo' | 'upgrade' | 'end' | 'error' | 'win' | 'lose' | 'click'

interface Tone { freq: number; dur: number; type: OscillatorType; gain: number; delay?: number }

const SOUNDS: Record<SoundName, Tone[]> = {
  coin: [{ freq: 880, dur: 0.08, type: 'square', gain: 0.12 }, { freq: 1320, dur: 0.12, type: 'square', gain: 0.1, delay: 0.07 }],
  dock: [{ freq: 220, dur: 0.12, type: 'triangle', gain: 0.18 }, { freq: 330, dur: 0.1, type: 'triangle', gain: 0.12, delay: 0.08 }],
  repair: [{ freq: 180, dur: 0.06, type: 'sawtooth', gain: 0.12 }, { freq: 240, dur: 0.06, type: 'sawtooth', gain: 0.12, delay: 0.07 }],
  cargo: [{ freq: 520, dur: 0.07, type: 'square', gain: 0.1 }, { freq: 780, dur: 0.09, type: 'square', gain: 0.1, delay: 0.06 }],
  upgrade: [{ freq: 440, dur: 0.09, type: 'triangle', gain: 0.14 }, { freq: 660, dur: 0.09, type: 'triangle', gain: 0.14, delay: 0.08 }, { freq: 880, dur: 0.14, type: 'triangle', gain: 0.14, delay: 0.16 }],
  end: [{ freq: 330, dur: 0.1, type: 'triangle', gain: 0.12 }, { freq: 220, dur: 0.16, type: 'triangle', gain: 0.12, delay: 0.09 }],
  error: [{ freq: 140, dur: 0.18, type: 'sawtooth', gain: 0.14 }],
  win: [{ freq: 523, dur: 0.12, type: 'square', gain: 0.12 }, { freq: 659, dur: 0.12, type: 'square', gain: 0.12, delay: 0.12 }, { freq: 784, dur: 0.12, type: 'square', gain: 0.12, delay: 0.24 }, { freq: 1047, dur: 0.24, type: 'square', gain: 0.12, delay: 0.36 }],
  lose: [{ freq: 330, dur: 0.18, type: 'sawtooth', gain: 0.12 }, { freq: 220, dur: 0.22, type: 'sawtooth', gain: 0.12, delay: 0.16 }, { freq: 147, dur: 0.3, type: 'sawtooth', gain: 0.12, delay: 0.34 }],
  click: [{ freq: 660, dur: 0.04, type: 'square', gain: 0.06 }],
}

export class SoundManager {
  private ctx: AudioContext | null = null
  private muted = false

  private ensure(): AudioContext | null {
    if (this.muted) return null
    try {
      if (!this.ctx) {
        const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
          ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AC) return null
        this.ctx = new AC()
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return this.ctx
    } catch { return null }
  }

  play(name: SoundName) {
    const ctx = this.ensure()
    if (!ctx) return
    const t0 = ctx.currentTime
    for (const tone of SOUNDS[name]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = tone.type
      osc.frequency.value = tone.freq
      const start = t0 + (tone.delay ?? 0)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(tone.gain, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + tone.dur + 0.02)
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted
    return this.muted
  }

  get isMuted() { return this.muted }
}

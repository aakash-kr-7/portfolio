import type { Sound } from './tower';

/** Every sound is made here, live. No audio files. Off until somebody turns it on. */
export class Sounds {
  on = false; private c: AudioContext | null = null; private out!: GainNode; private noise!: AudioBuffer; private rollGain!: GainNode; private rollFilter!: BiquadFilterNode; private last = 0;
  toggle(): boolean {
    this.on = !this.on;
    if (this.on && !this.c) {
      const c = this.c = new AudioContext(); this.out = c.createGain(); this.out.gain.value = 0.5; const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const r = c.createBufferSource(); r.buffer = this.noise; r.loop = true; this.rollFilter = c.createBiquadFilter(); this.rollFilter.type = 'bandpass'; this.rollFilter.frequency.value = 500; this.rollFilter.Q.value = 2.5; this.rollGain = c.createGain(); this.rollGain.gain.value = 0; r.connect(this.rollFilter).connect(this.rollGain).connect(this.out); r.start();
    }
    if (this.c) void (this.on ? this.c.resume() : this.c.suspend()); return this.on;
  }
  roll(v: number): void { if (!this.on || !this.c) return; const t = this.c.currentTime; this.rollGain.gain.setTargetAtTime(Math.min(0.16, v * 0.035), t, 0.06); this.rollFilter.frequency.setTargetAtTime(320 + v * 210, t, 0.06); }
  private tone(f: number, dur: number, vol: number, type: OscillatorType = 'sine', to?: number, delay = 0): void { const c = this.c!, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.05); }
  private hiss(dur: number, vol: number, f0: number, f1: number, q = 1): void { const c = this.c!, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + dur); }
  /** No two are quite the same, the way nothing hit twice is. */
  private about(f: number, by = 0.03): number { return f * (1 + (Math.random() - 0.5) * by); }
  play(s: Sound, power = 1): void {
    if (!this.on || !this.c || this.c.state !== 'running') return; const now = performance.now(); if (s !== 'bell' && now - this.last < 28) return; this.last = now;
    if (s === 'bell') { const f = 784; [[1, 0.32, 2.4], [2.01, 0.14, 1.6], [2.76, 0.12, 1.1], [5.4, 0.05, 0.5]].forEach(([m, v, d]) => this.tone(f * m, d, v * Math.min(1, power))); }
    else if (s === 'press') { this.tone(95, 0.22, 0.6, 'sine', 42); this.hiss(0.16, 0.25, 2600, 500); }
    else if (s === 'door') { this.tone(420 + Math.random() * 60, 0.07, 0.12, 'triangle'); this.tone(640, 0.05, 0.07, 'triangle', undefined, 0.05); }
    else if (s === 'store') { this.tone(1250, 0.09, 0.14, 'triangle', 900); this.tone(310, 0.1, 0.16); }
    else if (s === 'whoosh') this.hiss(1.1, 0.3, 380, 2600, 1.6);
    else if (s === 'pop') this.tone(300, 0.1, 0.2, 'sine', 720);
    else if (s === 'refuse') this.tone(170 + Math.random() * 50, 0.08, 0.16, 'square', 90);
    else if (s === 'crunch') { this.hiss(0.45, 0.35, 900, 300, 0.7); this.tone(80, 0.4, 0.2, 'sawtooth', 50); }
    else if (s === 'off') { this.tone(330, 0.9, 0.25, 'sawtooth', 38); }
    else if (s === 'on') { this.tone(110, 0.5, 0.18, 'sawtooth', 330); this.tone(660, 0.4, 0.14, 'sine', undefined, 0.4); }
    else if (s === 'tip') { this.tone(this.about(210, 0.1), 0.09, 0.3, 'triangle', 120); this.hiss(0.05, 0.14, 3200, 1400); }
    else if (s === 'land') this.tone(this.about(880, 0.16), 0.05, 0.07, 'triangle', 600);
    // V's claim is the app's own two notes, and sounds just as pleased whether or not it's true
    else if (s === 'claim') { this.tone(587.33, 0.5, 0.16); this.tone(880, 0.8, 0.16, 'sine', undefined, 0.13); }
    else if (s === 'note') this.tone(this.about([293.66, 440, 587.33, 440][power % 4] * (power > 7 ? 2 : 1), 0.006), 0.22, 0.13, 'triangle');
    else if (s === 'hop') this.tone(520, 0.16, 0.18, 'sine', 980);
  }
}

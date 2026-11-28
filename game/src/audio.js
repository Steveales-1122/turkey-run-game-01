// Turkey Dash: all sound is synthesized with WebAudio oscillators — no audio
// files, no network. The context is created lazily on the first user gesture.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // A short tone with a pitch slide, the building block of every effect.
  blip(freqA, freqB, dur, type = 'square', vol = 0.5, when = 0) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  gobble() {
    // The turkey's signature: five quick descending clucks.
    for (let i = 0; i < 5; i++) this.blip(520 - i * 70, 300 - i * 40, 0.09, 'square', 0.4, i * 0.09);
  }

  jump() { this.blip(280, 640, 0.16, 'sine', 0.5); }
  dash() { this.blip(900, 300, 0.18, 'sawtooth', 0.22); }
  pickup(combo) {
    const base = 620 + Math.min(combo, 12) * 28;
    this.blip(base, base * 1.5, 0.12, 'triangle', 0.5);
  }
  powerup() {
    this.blip(520, 780, 0.1, 'triangle', 0.5);
    this.blip(780, 1180, 0.14, 'triangle', 0.5, 0.09);
  }
  hurt() {
    this.blip(220, 70, 0.3, 'sawtooth', 0.6);
    this.blip(160, 55, 0.32, 'square', 0.4, 0.02);
  }
  click() { this.blip(700, 900, 0.06, 'triangle', 0.35); }
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.blip(n, n, 0.22, 'triangle', 0.5, i * 0.13));
  }
  lose() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => this.blip(n, n * 0.94, 0.26, 'sawtooth', 0.3, i * 0.16));
  }
}

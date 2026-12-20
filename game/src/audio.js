// Tiny WebAudio synth: engine hum that follows throttle, ring chimes,
// a flare pop for pod drops and a soft thud for scrapes. No audio files.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 62; gain.gain.value = 0.0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(this.ctx.destination);
    osc.start();
    this.engine = { osc, gain, filter };
  }
  setEngine(speedKnots, running) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    const target = this.muted || !running ? 0 : 0.028 + speedKnots / 138 * 0.03;
    this.engine.gain.gain.setTargetAtTime(target, t, 0.12);
    this.engine.osc.frequency.setTargetAtTime(48 + speedKnots * 0.55, t, 0.12);
    this.engine.filter.frequency.setTargetAtTime(300 + speedKnots * 4, t, 0.12);
  }
  tone(freq, dur = 0.16, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  ring(combo) { this.tone(660 + combo * 60, 0.22, 'sine', 0.14); this.tone(990 + combo * 60, 0.3, 'sine', 0.08); }
  miss() { this.tone(220, 0.25, 'triangle', 0.1, 150); }
  drop() { this.tone(520, 0.3, 'sine', 0.1, 180); }
  saved() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.24, 'sine', 0.12), i * 90)); }
  scrape() { this.tone(110, 0.3, 'square', 0.08, 60); }
  fanfare() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.13), i * 130)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}

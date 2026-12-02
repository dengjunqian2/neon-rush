// Neon Rush — every sound is synthesised with the Web Audio API.
// Nothing is loaded, nothing is fetched. Audio only starts after the
// player's first key press or click, and every call is guarded so a
// browser without audio never throws.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.screechOsc = null;
    this.screechGain = null;
    this.crowdGain = null;
    this.boostOsc = null;
    this.boostGain = null;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      const master = this.ctx.createGain();
      master.gain.value = 0.5;
      master.connect(this.ctx.destination);
      this.master = master;
      // Engine hum: a sawtooth whose pitch follows speed.
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineGain);
      this.engineGain.connect(master);
      this.engineOsc.start();
      // Drift screech: a high band-passed noise loop, silent until drifting.
      const noise = this.makeNoiseBuffer(1);
      this.screechOsc = this.ctx.createBufferSource();
      this.screechOsc.buffer = noise;
      this.screechOsc.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 2;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0;
      this.screechOsc.connect(filter);
      filter.connect(this.screechGain);
      this.screechGain.connect(master);
      this.screechOsc.start();
      // Soft crowd ambience at the start line.
      const crowd = this.ctx.createBufferSource();
      crowd.buffer = noise;
      crowd.loop = true;
      const crowdFilter = this.ctx.createBiquadFilter();
      crowdFilter.type = 'lowpass';
      crowdFilter.frequency.value = 500;
      this.crowdGain = this.ctx.createGain();
      this.crowdGain.gain.value = 0.0;
      crowd.connect(crowdFilter);
      crowdFilter.connect(this.crowdGain);
      this.crowdGain.connect(master);
      crowd.start();
      // Boost whine: a rising sine.
      this.boostOsc = this.ctx.createOscillator();
      this.boostOsc.type = 'sine';
      this.boostOsc.frequency.value = 300;
      this.boostGain = this.ctx.createGain();
      this.boostGain.gain.value = 0;
      this.boostOsc.connect(this.boostGain);
      this.boostGain.connect(master);
      this.boostOsc.start();
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  makeNoiseBuffer(seconds) {
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  // Called every frame while racing: engine pitch follows speed.
  setEngine(speedRatio, boosting, drifting, nearStart) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.08);
      this.engineGain.gain.setTargetAtTime(0.02 + speedRatio * 0.05, t, 0.1);
      this.boostGain.gain.setTargetAtTime(boosting ? 0.06 : 0, t, 0.08);
      if (boosting) this.boostOsc.frequency.setTargetAtTime(300 + speedRatio * 500, t, 0.1);
      this.screechGain.gain.setTargetAtTime(drifting ? 0.05 : 0, t, 0.06);
      this.crowdGain.gain.setTargetAtTime(nearStart ? 0.018 : 0.0, t, 0.5);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  tone(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Ignore audio failures.
    }
  }

  beep(freq = 440) {
    this.tone(freq, 0.18, 'square', 0.12);
  }

  goBeep() {
    this.tone(880, 0.35, 'square', 0.14);
  }

  click() {
    this.tone(1200, 0.05, 'square', 0.06);
  }

  lapChime() {
    this.tone(660, 0.12, 'sine', 0.14);
    this.tone(880, 0.2, 'sine', 0.14, 0.1);
  }

  finalLapSting() {
    // A rising engine note on the final lap.
    this.tone(440, 0.1, 'sawtooth', 0.1);
    this.tone(554, 0.1, 'sawtooth', 0.1, 0.09);
    this.tone(659, 0.22, 'sawtooth', 0.12, 0.18);
  }

  fanfare() {
    this.tone(523, 0.14, 'triangle', 0.16);
    this.tone(659, 0.14, 'triangle', 0.16, 0.13);
    this.tone(784, 0.3, 'triangle', 0.18, 0.26);
  }

  thud() {
    this.tone(90, 0.12, 'sine', 0.2);
  }

  spinWhistle() {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, t);
      osc.frequency.exponentialRampToValueAtTime(500, t + 0.45);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.5);
    } catch {
      // Ignore audio failures.
    }
  }
}

// Emberwild — every sound is synthesised in code with WebAudio: no audio
// files, nothing to download. A tiny helper builds short blips and filtered
// noise bursts; the game calls it for chops, pickups, growls and the fire.
export function makeAudio() {
  const audio = {
    ctx: null, master: null, muted: false, crackleT: 0,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return true;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.32;
        this.master.connect(this.ctx.destination);
        return true;
      } catch {
        return false;
      }
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
      return this.muted;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ensure()) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    },
    noise(dur, vol, freq) {
      if (!this.ensure()) return;
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq || 1200;
      const g = this.ctx.createGain();
      g.gain.value = vol || 0.15;
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t);
    },
    chop() { this.noise(0.09, 0.22, 900); this.tone(140, 0.08, 'triangle', 0.18, 70); },
    pickup() { this.tone(660, 0.09, 'sine', 0.16, 990); },
    swing() { this.noise(0.07, 0.08, 2400); },
    hit() { this.tone(220, 0.12, 'square', 0.14, 110); },
    craft() { this.tone(440, 0.1, 'triangle', 0.16); this.tone(587, 0.14, 'triangle', 0.16); },
    deny() { this.tone(160, 0.16, 'square', 0.1, 120); },
    eat() { this.tone(300, 0.08, 'sine', 0.14, 420); },
    step(sprint) { this.noise(0.05, sprint ? 0.07 : 0.045, 500); },
    growl() { this.tone(68, 0.55, 'sawtooth', 0.2, 46); this.noise(0.4, 0.06, 300); },
    wolfDown() { this.tone(320, 0.25, 'sawtooth', 0.14, 60); },
    dawn() { this.tone(523, 0.3, 'sine', 0.12); this.tone(784, 0.4, 'sine', 0.1); },
    // A soft crackle while a campfire burns nearby; called every frame.
    crackle(dt, nearFire) {
      if (!nearFire || !this.ctx) return;
      this.crackleT -= dt;
      if (this.crackleT <= 0) {
        this.crackleT = 0.12 + Math.random() * 0.3;
        this.noise(0.05, 0.05 + Math.random() * 0.05, 1800);
      }
    },
  };
  return audio;
}

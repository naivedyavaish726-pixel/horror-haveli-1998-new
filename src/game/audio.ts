export class HaveliAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private started = false;
  private muted = true;
  private heartbeatTimer = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public init(): void {
    if (this.started) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.08 * white) / 1.08;
      last = data[i];
      data[i] *= 2.15;
    }

    // Monsoon rain loop
    const rain = this.ctx.createBufferSource();
    rain.buffer = this.noiseBuffer;
    rain.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1080;
    bp.Q.value = 0.55;
    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.24;
    rain.connect(bp);
    bp.connect(rainGain);
    rainGain.connect(this.masterGain);
    rain.start();

    // Subtle dissonant tanpura-like drone
    const d1 = this.ctx.createOscillator();
    d1.type = 'triangle';
    d1.frequency.value = 55;
    const d2 = this.ctx.createOscillator();
    d2.type = 'sine';
    d2.frequency.value = 82.41;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.036;
    d1.connect(droneGain);
    d2.connect(droneGain);
    droneGain.connect(this.masterGain);
    d1.start();
    d2.start();

    this.started = true;
  }

  public setMuted(mute: boolean): void {
    this.init();
    this.muted = mute;
    if (!this.ctx || !this.masterGain) return;
    if (!mute && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.65, this.ctx.currentTime, 0.12);
  }

  public toggle(): boolean {
    this.setMuted(!this.muted);
    return !this.muted;
  }

  public playThunder(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(72, now + 2.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 2.6);
  }

  public playGhungroo(volume = 0.5): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const v = Math.min(1, Math.max(0.08, volume)) * 0.08;
    [3360, 4180, 5120].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq + (Math.random() - 0.5) * 180;
      const t = now + idx * 0.022;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(v, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playStep(sprint: boolean): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = sprint ? 420 : 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprint ? 0.14 : 0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.1);
  }

  public playMatchStrike(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.38);
  }

  public playPickup(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = now + i * 0.07;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public tickHeartbeat(dt: number, proximity: number): void {
    if (this.muted || proximity < 0.25 || !this.ctx || !this.masterGain) return;
    this.heartbeatTimer -= dt;
    const interval = Math.max(0.38, 1.08 - proximity * 0.68);
    if (this.heartbeatTimer <= 0) {
      this.heartbeatTimer = interval;
      const now = this.ctx.currentTime;
      const vol = (proximity - 0.2) * 0.26;
      [0, 0.14].forEach((offset, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 64 : 52, now + offset);
        osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.14);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(i === 0 ? vol : vol * 0.72, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.18);
      });
    }
  }

  public playEndSting(victory: boolean): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freqs = victory ? [392, 493.88, 587.33, 783.99] : [130.81, 123.47, 92.5];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;
      const t = now + idx * (victory ? 0.12 : 0.05);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(victory ? 0.1 : 0.08, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.45);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.started = false;
    }
  }
}

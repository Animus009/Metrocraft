class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private masterVolume = 0.35;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.25,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.masterVolume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak = 0.22) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  public click() {
    this.playTone(540, 0.055, 'triangle', 0.14, 380);
  }

  public buildRoad() {
    this.playNoise(0.08, 650, 0.22);
    this.playTone(170, 0.09, 'triangle', 0.18, 110);
  }

  public paintZone() {
    this.playTone(460, 0.07, 'sine', 0.12, 620);
  }

  public placeBuilding() {
    this.playNoise(0.09, 500, 0.2);
    this.playTone(260, 0.12, 'triangle', 0.22, 390, 0);
    this.playTone(520, 0.16, 'sine', 0.16, 540, 0.05);
  }

  public buildingGrow() {
    this.playTone(440, 0.1, 'sine', 0.09, 587, 0);
    this.playTone(659, 0.12, 'sine', 0.08, 659, 0.06);
  }

  public bulldoze() {
    this.playNoise(0.22, 340, 0.35);
    this.playTone(125, 0.19, 'sawtooth', 0.16, 48);
  }

  public purchaseLand() {
    this.playTone(392, 0.14, 'triangle', 0.22, 392, 0);
    this.playTone(523.25, 0.16, 'triangle', 0.22, 523.25, 0.09);
    this.playTone(659.25, 0.24, 'sine', 0.24, 659.25, 0.18);
  }

  public milestone() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.22, n, idx * 0.095);
    });
  }

  public terrainEdit() {
    this.playNoise(0.11, 420, 0.16);
    this.playTone(140, 0.1, 'sine', 0.12, 180);
  }

  public error() {
    this.playTone(190, 0.14, 'sawtooth', 0.16, 130);
  }
}

export const soundEngine = new SoundEngine();

import type { WeatherType, WorldTimeOfDay } from './types';

/**
 * Lightweight procedural soundscape engine (breeze, birdsong, rain patter,
 * twilight crickets, soft footsteps, sheep bleat, lantern click, portal warp shimmer).
 */
export class GladeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private muted = false;
  private chirpTimer = 2.0;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // Filtered pink/white noise buffer reused for breeze & soft rain
    const len = this.ctx.sampleRate * 2.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.96 * b0 + white * 0.04;
      data[i] = b0 * 3.0;
    }

    const breezeSrc = this.ctx.createBufferSource();
    breezeSrc.buffer = buf;
    breezeSrc.loop = true;
    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 340;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.14;
    breezeSrc.connect(breezeFilter).connect(this.ambientGain).connect(this.masterGain);
    breezeSrc.start();

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1400;
    rainFilter.Q.value = 0.65;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.masterGain);
    rainSrc.start();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): void {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.06);
    }
  }

  public tickAtmosphere(dt: number, timeOfDay: WorldTimeOfDay, weather: WeatherType): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;

    const targetRain = weather === 'rain' ? 0.18 : 0.0;
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(targetRain, this.ctx.currentTime, 0.35);
    }

    this.chirpTimer -= dt;
    if (this.chirpTimer > 0) return;

    const isNight = timeOfDay === 'night' || timeOfDay === 'dusk';
    this.chirpTimer = isNight ? 2.4 + Math.random() * 2.8 : 3.0 + Math.random() * 3.8;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (isNight) {
      // Soft twilight celesta/cricket twinkle
      const notes = [880, 1046.5, 1174.7, 1318.5];
      const f = notes[Math.floor(Math.random() * notes.length)];
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.025, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.45);
    } else if (weather !== 'rain') {
      // Cozy two-note meadow bird chirp
      const base = 1320 + Math.random() * 680;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.24, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, t + 0.18);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.24);
    }
  }

  public playPortalWarp(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const freqs = [293.66, 440.0, 587.33, 880.0];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.045;
      osc.frequency.setValueAtTime(f * 0.92, st);
      osc.frequency.exponentialRampToValueAtTime(f * 1.08, st + 0.48);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.048, st + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.72);
      osc.connect(g).connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.75);
    });
  }

  public playStep(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.06);
    g.gain.setValueAtTime(0.055, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playHop(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.14);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playLand(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    g.gain.setValueAtTime(0.085, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playSheepBleat(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.linearRampToValueAtTime(225, t + 0.25);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 680;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(lp).connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playLanternToggle(lit: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(lit ? 520 : 390, t);
    osc.frequency.exponentialRampToValueAtTime(lit ? 780 : 280, t + 0.14);
    g.gain.setValueAtTime(0.055, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

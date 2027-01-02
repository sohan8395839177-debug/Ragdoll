/**
 * Procedural Web Audio API sound synthesizer — zero external audio assets.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicNoteIdx = 0;
  private musicMode: 'normal' | 'boss' | 'final' = 'normal';
  private muted = false;
  private adPaused = false;
  private backgroundPaused = false;
  private sfxVolume = 0.85;
  private musicVolume = 0.45;
  private lastDrawSound = 0;

  public setBossMusicMode(mode: 'normal' | 'boss' | 'final'): void {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.stopMusicLoop();
    if (!this.muted && !this.adPaused && !this.backgroundPaused && this.musicVolume > 0.01) {
      this.ensureMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.syncGains();
    if (m) this.stopMusicLoop();
    else this.ensureMusicLoop();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.syncGains();
    if (this.muted) this.stopMusicLoop();
    else this.ensureMusicLoop();
    return this.muted;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.syncGains();
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.syncGains();
    if (this.musicVolume > 0.01 && !this.muted) this.ensureMusicLoop();
    else if (this.musicVolume <= 0.01) this.stopMusicLoop();
  }

  public setAdPaused(paused: boolean): void {
    this.adPaused = paused;
    this.syncGains();
    if (paused) this.stopMusicLoop();
    else if (!this.muted && !this.backgroundPaused && this.musicVolume > 0.01) this.ensureMusicLoop();
  }

  public setBackgroundPaused(paused: boolean): void {
    this.backgroundPaused = paused;
    this.syncGains();
    if (paused) {
      this.stopMusicLoop();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted && !this.adPaused) {
        this.ctx.resume().catch(() => {});
      }
      if (!this.muted && !this.adPaused && this.musicVolume > 0.01) {
        this.ensureMusicLoop();
      }
    }
  }

  private syncGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const silent = this.muted || this.adPaused || this.backgroundPaused;
    if (this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(silent ? 0 : this.sfxVolume, now, 0.03);
    }
    if (this.musicBus) {
      const mult = this.musicMode === 'final' ? 0.2 : this.musicMode === 'boss' ? 0.17 : 0.14;
      this.musicBus.gain.setTargetAtTime(silent ? 0 : this.musicVolume * mult, now, 0.08);
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.ctx.destination);
      this.syncGains();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.muted && this.musicVolume > 0.01) {
      this.ensureMusicLoop();
    }
  }

  private ensureMusicLoop(): void {
    if (this.musicTimer !== null || this.muted || this.adPaused || this.backgroundPaused || this.musicVolume <= 0.01 || !this.ctx || !this.musicBus) return;
    // Dynamic soundtrack: calm Dorian harp (normal), intense Phrygian war pulse (boss), apocalyptic Dragon-God symphony (final)
    const normalNotes = [146.83, 174.61, 220.0, 261.63, 293.66, 261.63, 220.0, 196.0];
    const bossNotes = [110.0, 116.54, 146.83, 164.81, 220.0, 164.81, 130.81, 116.54];
    const finalNotes = [82.41, 123.47, 130.81, 164.81, 196.0, 155.56, 130.81, 110.0];
    const notes = this.musicMode === 'final' ? finalNotes : this.musicMode === 'boss' ? bossNotes : normalNotes;
    const intervalMs = this.musicMode === 'final' ? 320 : this.musicMode === 'boss' ? 460 : 1180;
    const playStep = () => {
      if (this.muted || this.adPaused || this.backgroundPaused || !this.ctx || !this.musicBus || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = notes[this.musicNoteIdx % notes.length];
      this.musicNoteIdx++;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.musicMode === 'final' ? 'sawtooth' : this.musicMode === 'boss' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = this.musicMode === 'final' ? 1150 : this.musicMode === 'boss' ? 920 : 780;

      const dur = this.musicMode === 'normal' ? 1.55 : this.musicMode === 'boss' ? 0.52 : 0.36;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.musicMode === 'normal' ? 0.55 : 0.42, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter).connect(gain).connect(this.musicBus);
      osc.start(now);
      osc.stop(now + dur + 0.06);

      // Sub-bass war drone / apocalyptic timpani hit
      if (this.musicNoteIdx % 4 === 1) {
        const drone = this.ctx.createOscillator();
        const dg = this.ctx.createGain();
        drone.type = this.musicMode === 'normal' ? 'sine' : 'triangle';
        const bassFreq = this.musicMode === 'final' ? 55.0 : this.musicMode === 'boss' ? 65.41 : 73.42;
        drone.frequency.setValueAtTime(bassFreq, now);
        if (this.musicMode !== 'normal') {
          drone.frequency.exponentialRampToValueAtTime(bassFreq * 0.68, now + 0.35);
        }
        dg.gain.setValueAtTime(0.0001, now);
        dg.gain.linearRampToValueAtTime(this.musicMode === 'final' ? 0.65 : 0.45, now + 0.05);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + (this.musicMode === 'normal' ? 3.2 : 0.9));
        drone.connect(dg).connect(this.musicBus);
        drone.start(now);
        drone.stop(now + (this.musicMode === 'normal' ? 3.3 : 0.95));
      }
    };
    playStep();
    this.musicTimer = window.setInterval(playStep, intervalMs);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.sfxBus = null;
      this.musicBus = null;
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private get out(): AudioNode {
    return this.sfxBus ?? this.ctx!.destination;
  }

  public playBowDraw(charge: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastDrawSound < 0.09) return;
    this.lastDrawSound = now;

    // Wooden bow creak
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const base = 95 + charge * 85;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.055);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340 + charge * 300;
    filter.Q.value = 5;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045 * (0.4 + charge * 0.6), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(filter).connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playBowShoot(power: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // String twang
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const f0 = 180 + power * 140;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2 * (0.5 + power * 0.5), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.2);

    // Air whoosh
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600 + power * 1000, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.22);
      filter.Q.value = 1.6;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.14 * (0.5 + power * 0.5), now + 0.025);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      src.connect(filter).connect(ng).connect(this.out);
      src.start(now);
      src.stop(now + 0.26);
    }
  }

  public playHit(isHeadshot: boolean, isArmored: boolean): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Impact thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isArmored ? 'square' : 'sine';
    osc.frequency.setValueAtTime(isArmored ? 280 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.12);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isArmored ? 1200 : 480;

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(filter).connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.15);

    // Metallic clank for armor
    if (isArmored) {
      const m = ctx.createOscillator();
      const mg = ctx.createGain();
      m.type = 'triangle';
      m.frequency.setValueAtTime(980, now);
      m.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      mg.gain.setValueAtTime(0.12, now);
      mg.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      m.connect(mg).connect(this.out);
      m.start(now);
      m.stop(now + 0.16);
    }

    // Crisp headshot bell ping
    if (isHeadshot) {
      [880, 1318.5, 1760].forEach((freq, i) => {
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(freq, now + i * 0.03);
        bg.gain.setValueAtTime(0.0001, now + i * 0.03);
        bg.gain.linearRampToValueAtTime(0.12 / (i + 1), now + i * 0.03 + 0.008);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.03 + 0.35);
        bell.connect(bg).connect(this.out);
        bell.start(now + i * 0.03);
        bell.stop(now + i * 0.03 + 0.38);
      });
    }
  }

  public playSurfaceHit(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playExplosion(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep sub boom
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    og.gain.setValueAtTime(0.45, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc.connect(og).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.62);

    // Debris crackle noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.75);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.38, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      src.connect(filter).connect(ng).connect(this.out);
      src.start(now);
      src.stop(now + 0.82);
    }
  }

  public playIceShatter(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1600, 2100, 2650, 3100].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.015);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + i * 0.015 + 0.14);
      gain.gain.setValueAtTime(0.06, now + i * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.015 + 0.16);
      osc.connect(gain).connect(this.out);
      osc.start(now + i * 0.015);
      osc.stop(now + i * 0.015 + 0.18);
    });
  }

  public playJump(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.13);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playCoin(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.09, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.22);
      osc.connect(gain).connect(this.out);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.24);
    });
  }

  public playSelect(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playVictory(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playDefeat(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [293.66, 261.63, 220.0, 174.61];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 600;
      const t = now + i * 0.16;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(filter).connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playEnemyFall(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.35);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(filter).connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playElectric(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Jagged electric zap oscillators
    [1420, 980, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.025;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.35, t + 0.09);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 2.4;
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      osc.connect(filter).connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playApplePickup(isGolden = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isGolden ? [659.25, 880, 1174.66, 1567.98] : [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBossRoar(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.72);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.72);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    osc.connect(filter).connect(gain).connect(this.out);
    osc.start(now);
    osc.stop(now + 0.85);
  }

  public playArrowUnlock(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }
}

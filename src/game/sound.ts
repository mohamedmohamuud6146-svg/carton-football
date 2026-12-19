export class FootballAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private volume = 0.72;
  private activeSfx = 0;
  private readonly maxConcurrent = 16;

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.05);
    }
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(2.0);
      this.startCrowdBed();
    } catch {
      // Audio unavailable
    }
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.2;
    }
    return buffer;
  }

  private startCrowdBed(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.crowdSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.65;

    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.06;

    src.connect(filter);
    filter.connect(this.crowdGain);
    this.crowdGain.connect(this.masterGain);
    src.start();
    this.crowdSource = src;
  }

  public setCrowdExcitement(level: number): void {
    if (!this.ctx || !this.crowdGain) return;
    const clamped = Math.max(0, Math.min(1, level));
    this.crowdGain.gain.setTargetAtTime(0.045 + clamped * 0.14, this.ctx.currentTime, 0.25);
  }

  private canSpawn(): boolean {
    return Boolean(this.enabled && this.ctx && this.masterGain && this.ctx.state === 'running' && this.activeSfx < this.maxConcurrent);
  }

  public playKick(power = 0.5): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.15, Math.min(1, power));
    this.activeSfx++;

    // Low leather thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + p * 75, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11 + p * 0.05);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28 + p * 0.34, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15 + p * 0.06);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
    osc.onended = () => {
      this.activeSfx = Math.max(0, this.activeSfx - 1);
    };

    // Crisp boot snap noise burst
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900 + p * 1200;
      bp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.12 + p * 0.2, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      n.start(now);
      n.stop(now + 0.075);
    }
  }

  public playBounce(intensity = 0.4): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.1, Math.min(1, intensity));
    this.activeSfx++;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 + p * 35, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.075);
    g.gain.setValueAtTime(0.08 + p * 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
    osc.onended = () => {
      this.activeSfx = Math.max(0, this.activeSfx - 1);
    };
  }

  public playPostClang(): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.activeSfx++;
    const freqs = [340, 512, 845];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'square' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.14 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55 - idx * 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.6);
      if (idx === 0) {
        osc.onended = () => {
          this.activeSfx = Math.max(0, this.activeSfx - 1);
        };
      }
    });
  }

  public playNetSwish(): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.activeSfx++;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1700, now);
    hp.frequency.exponentialRampToValueAtTime(900, now + 0.25);
    hp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    n.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.32);
    n.onended = () => {
      this.activeSfx = Math.max(0, this.activeSfx - 1);
    };
  }

  public playWhistle(kind: 'short' | 'double' | 'long' = 'short'): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const triggerBlast = (start: number, dur: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const g = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2720, start);
      lfo.type = 'sine';
      lfo.frequency.value = 34;
      lfoGain.gain.value = 85;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.02);
      g.gain.setValueAtTime(0.14, start + dur - 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(g);
      g.connect(this.masterGain);
      lfo.start(start);
      osc.start(start);
      lfo.stop(start + dur + 0.02);
      osc.stop(start + dur + 0.02);
    };

    if (kind === 'short') {
      triggerBlast(now, 0.22);
    } else if (kind === 'double') {
      triggerBlast(now, 0.16);
      triggerBlast(now + 0.22, 0.28);
    } else {
      triggerBlast(now, 0.55);
    }
  }

  public playGoalRoar(): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.activeSfx++;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.linearRampToValueAtTime(1050, now + 0.4);
    filter.frequency.linearRampToValueAtTime(520, now + 2.4);
    filter.Q.value = 0.55;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.42, now + 0.22);
    g.gain.setValueAtTime(0.36, now + 1.4);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.7);

    n.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 2.8);
    n.onended = () => {
      this.activeSfx = Math.max(0, this.activeSfx - 1);
    };
  }

  public playTackle(): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.activeSfx++;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.setValueAtTime(1200, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.27);
    n.onended = () => {
      this.activeSfx = Math.max(0, this.activeSfx - 1);
    };
  }

  public playUiClick(): void {
    if (!this.canSpawn() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public dispose(): void {
    try {
      this.crowdSource?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.crowdGain = null;
    this.crowdSource = null;
  }
}

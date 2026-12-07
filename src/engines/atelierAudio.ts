/**
 * Wave 19F Procedural Web Audio Parisian Bespoke Eyewear Salon Foley Engine.
 *
 * Strictly Opt-In & Zero-Overhead Guarantees:
 * - Muted by default (`enabled = false`); creates ZERO `AudioContext` until explicit user click.
 * - Zero external audio files or CDN URLs ($0, strict CSP-safe procedural synthesis).
 * - Synthesizes Parisian salon acoustics: warm velvet-hush room tone, Sabae Grade-5 titanium
 *   5-barrel hinge detent click, Zeiss optical crystal lens-polish shimmer, and refined
 *   celesta/harmonic chimes on atelier fitting phase & guided tour transitions.
 * - Auto-silences immediately on `tvt:pause-bg-webgl`, `document.hidden`, Docs drawer open,
 *   or `dispose()`, with safe no-op fallback if `AudioContext` is absent.
 */

type AudioContextCtor = new () => AudioContext;

interface WindowWithWebkitAudio {
  AudioContext?: AudioContextCtor;
  webkitAudioContext?: AudioContextCtor;
}

interface AmbientNodes {
  readonly noiseSource: AudioBufferSourceNode;
  readonly noiseFilter: BiquadFilterNode;
  readonly noiseGain: GainNode;
  readonly droneA: OscillatorNode;
  readonly droneB: OscillatorNode;
  readonly droneFilter: BiquadFilterNode;
  readonly droneGain: GainNode;
}

export class AtelierAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambient: AmbientNodes | null = null;
  private enabled = false;
  private modalPaused = false;
  private hiddenPaused = false;
  private listenersAttached = false;
  private readonly customCtor?: AudioContextCtor | null;

  public constructor(customCtor?: AudioContextCtor | null) {
    this.customCtor = customCtor;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public isPaused(): boolean {
    return this.modalPaused || this.hiddenPaused;
  }

  public isContextCreated(): boolean {
    return this.ctx !== null;
  }

  public isAudible(): boolean {
    return this.enabled && !this.isPaused() && this.ctx !== null;
  }

  public setEnabled(next: boolean): boolean {
    if (next === this.enabled) {
      return this.enabled;
    }

    if (!next) {
      this.enabled = false;
      this.syncMasterOutput();
      return false;
    }

    this.attachLifecycleListeners();
    this.syncDocumentHidden();

    const ctx = this.ensureContext();
    if (!ctx) {
      this.enabled = false;
      return false;
    }

    this.enabled = true;
    this.ensureAmbientSalonBed(ctx);
    this.syncMasterOutput();

    if (!this.isPaused()) {
      this.playTitaniumHingeClick();
    }
    return true;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  public setPaused(paused: boolean): void {
    if (this.modalPaused === paused) return;
    this.modalPaused = paused;
    this.syncMasterOutput();
  }

  private resolveAudioContextCtor(): AudioContextCtor | null {
    if (this.customCtor !== undefined) {
      return this.customCtor;
    }
    if (typeof window === 'undefined') return null;
    const win = window as unknown as WindowWithWebkitAudio;
    return win.AudioContext ?? win.webkitAudioContext ?? null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    const Ctor = this.resolveAudioContextCtor();
    if (!Ctor) return null;

    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.masterGain = master;
      return ctx;
    } catch {
      return null;
    }
  }

  private ensureAmbientSalonBed(ctx: AudioContext): void {
    if (this.ambient || !this.masterGain) return;
    if (
      typeof ctx.createBuffer !== 'function' ||
      typeof ctx.createBufferSource !== 'function' ||
      typeof ctx.createBiquadFilter !== 'function'
    ) {
      return;
    }

    try {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.max(1024, Math.floor(sampleRate * 2.0));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      // Deterministic soft Parisian velvet-room pink-ish acoustic noise
      let seed = 184901;
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 4294967295) * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2) * 0.25;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(195, ctx.currentTime);
      noiseFilter.Q.setValueAtTime(0.7, ctx.currentTime);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.018, ctx.currentTime);

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      noiseSource.start();

      // Whisper-quiet warm Parisian salon acoustic fifth (C3 + G3)
      const droneA = ctx.createOscillator();
      droneA.type = 'sine';
      droneA.frequency.setValueAtTime(130.81, ctx.currentTime);

      const droneB = ctx.createOscillator();
      droneB.type = 'triangle';
      droneB.frequency.setValueAtTime(196.0, ctx.currentTime);

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(260, ctx.currentTime);

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.0085, ctx.currentTime);

      droneA.connect(droneFilter);
      droneB.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(this.masterGain);
      droneA.start();
      droneB.start();

      this.ambient = {
        noiseSource,
        noiseFilter,
        noiseGain,
        droneA,
        droneB,
        droneFilter,
        droneGain,
      };
    } catch {
      // Safe fallback if browser AudioNode subset is restricted
    }
  }

  private syncDocumentHidden(): void {
    if (typeof document !== 'undefined') {
      this.hiddenPaused = Boolean(document.hidden);
    }
  }

  private syncMasterOutput(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const shouldPlay = this.enabled && !this.modalPaused && !this.hiddenPaused;

    try {
      master.gain.cancelScheduledValues?.(now);
      if (shouldPlay) {
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          void ctx.resume().catch(() => {});
        }
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value || 0.0001), now);
        master.gain.linearRampToValueAtTime(0.85, now + 0.09);
      } else {
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value || 0.0001), now);
        master.gain.linearRampToValueAtTime(0.0001, now + 0.045);
        if (ctx.state === 'running' && typeof ctx.suspend === 'function') {
          void ctx.suspend().catch(() => {});
        }
      }
    } catch {
      // Defensive guard for mocked or closing contexts
    }
  }

  private readonly handlePauseBgWebgl = (ev: Event): void => {
    const detail = (ev as CustomEvent<{ paused?: boolean }>).detail;
    this.setPaused(Boolean(detail?.paused));
  };

  private readonly handleVisibilityChange = (): void => {
    this.syncDocumentHidden();
    this.syncMasterOutput();
  };

  private attachLifecycleListeners(): void {
    if (this.listenersAttached) return;
    this.listenersAttached = true;
    if (typeof window !== 'undefined') {
      window.addEventListener('tvt:pause-bg-webgl', this.handlePauseBgWebgl);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private detachLifecycleListeners(): void {
    if (!this.listenersAttached) return;
    this.listenersAttached = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('tvt:pause-bg-webgl', this.handlePauseBgWebgl);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private getActiveBus(): { ctx: AudioContext; bus: GainNode } | null {
    if (!this.enabled || this.isPaused()) return null;
    const ctx = this.ctx;
    const bus = this.masterGain;
    if (!ctx || !bus) return null;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {});
    }
    return { ctx, bus };
  }

  /** Delicate Sabae Grade-5 titanium 5-barrel hinge precision click */
  public playTitaniumHingeClick(): void {
    const active = this.getActiveBus();
    if (!active) return;
    const { ctx, bus } = active;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.026);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.052, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.036);

    // Secondary micro-click harmonic transient (machined screw seat)
    const tick = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tick.type = 'sine';
    tick.frequency.setValueAtTime(3680, now + 0.009);
    tick.frequency.exponentialRampToValueAtTime(1640, now + 0.028);

    tickGain.gain.setValueAtTime(0.0001, now + 0.009);
    tickGain.gain.linearRampToValueAtTime(0.022, now + 0.012);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.031);

    tick.connect(tickGain);
    tickGain.connect(bus);
    tick.start(now + 0.009);
    tick.stop(now + 0.034);
  }

  /** Crisp precision titanium switch detent (backwards-compatible alias) */
  public playDetent(): void {
    this.playTitaniumHingeClick();
  }

  /** Delicate Zeiss optical lens-polish crystal shimmer triad */
  public playLensCrystalShimmer(): void {
    const active = this.getActiveBus();
    if (!active) return;
    const { ctx, bus } = active;
    const now = ctx.currentTime;

    const harmonics = [1760, 2637.02, 3520];
    harmonics.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.028;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.012, start + 0.14);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.022 / (idx + 1), start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  /** Refined Parisian salon harmonic chime for Master Optician fitting phases */
  public playPhaseChime(stepIndex = 0): void {
    const active = this.getActiveBus();
    if (!active) return;
    const { ctx, bus } = active;
    const now = ctx.currentTime;

    const voicings: readonly (readonly [number, number])[] = [
      [523.25, 783.99], // C5 - G5 (PD Fitting)
      [587.33, 880.0], // D5 - A5 (UV Photochromic)
      [659.25, 987.77], // E5 - B5 (Malus Glare)
      [783.99, 1174.66], // G5 - D6 (Maison Sign-Off)
    ];
    const chord = voicings[((Math.trunc(stepIndex) % voicings.length) + voicings.length) % voicings.length];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  }

  /** Warm celesta-like harmonic arrival note for the 4-Stop Guided Cinematic Tour */
  public playTourStopChime(stopIndex = 0): void {
    const active = this.getActiveBus();
    if (!active) return;
    const { ctx, bus } = active;
    const now = ctx.currentTime;

    const roots = [440.0, 523.25, 587.33, 659.25];
    const root = roots[((Math.trunc(stopIndex) % roots.length) + roots.length) % roots.length];
    const intervals = [root, root * 1.5, root * 2.0];

    intervals.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.048;

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.026 / (idx * 0.45 + 1), start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.30);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  /** Soft mechanical camera shutter pulse for camera presets & lighting transitions */
  public playShutter(): void {
    const active = this.getActiveBus();
    if (!active) return;
    const { ctx, bus } = active;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.062);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.078);
  }

  /** Warm dual-harmonic atelier confirmation chime for Reserve / Add-to-Bag */
  public playConfirm(): void {
    const active = this.getActiveBus();
    if (!active) return;
    const { ctx, bus } = active;
    const now = ctx.currentTime;

    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);

      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.038, now + i * 0.055 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.16);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.18);
    });
  }

  /** Immediately silences, tears down ambient graph, closes AudioContext & detaches listeners */
  public dispose(): void {
    this.enabled = false;
    this.modalPaused = false;
    this.detachLifecycleListeners();

    if (this.ambient) {
      try {
        this.ambient.noiseSource.stop();
        this.ambient.droneA.stop();
        this.ambient.droneB.stop();
        this.ambient.noiseSource.disconnect();
        this.ambient.noiseFilter.disconnect();
        this.ambient.noiseGain.disconnect();
        this.ambient.droneA.disconnect();
        this.ambient.droneB.disconnect();
        this.ambient.droneFilter.disconnect();
        this.ambient.droneGain.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      this.ambient = null;
    }

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }

    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      if (typeof ctx.close === 'function') {
        void ctx.close().catch(() => {});
      }
    }
  }
}

export const atelierAudio = new AtelierAudioEngine();

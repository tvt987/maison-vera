import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { detectRenderTier } from '../../graphics/studioStageRuntime';
import { AtelierAudioEngine } from '../atelierAudio';
import {
  ATELIER_TOUR_STOPS,
  cancelGuidedTour,
  createGuidedTourState,
  evaluateGuidedTourPose,
  evaluateGuidedTourPoseInto,
  jumpGuidedTourStop,
  shortestAngleDelta,
  smoothstepC2,
  startGuidedTour,
  stepGuidedTour,
} from '../atelierGuidedTour';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const FORBIDDEN_EMOJI_OR_DINGBAT = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      out.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name) && !entry.name.includes('.test.')) {
      out.push(full);
    }
  }
  return out;
}

interface MockGainParam {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  cancelScheduledValues: ReturnType<typeof vi.fn>;
}

function createMockAudioContextClass() {
  const createdInstances: MockAudioContext[] = [];

  class MockAudioContext {
    public state: AudioContextState = 'running';
    public currentTime = 1.0;
    public sampleRate = 44100;
    public destination = {} as AudioDestinationNode;
    public oscillatorsCreated = 0;
    public bufferSourcesCreated = 0;
    public suspendedCalls = 0;
    public resumedCalls = 0;
    public closedCalls = 0;
    public stoppedSources = 0;
    public masterGains: MockGainParam[] = [];

    public constructor() {
      createdInstances.push(this);
    }

    private makeParam(initial = 0): MockGainParam {
      return {
        value: initial,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      };
    }

    public createGain(): GainNode {
      const gain = this.makeParam(0.0001);
      this.masterGains.push(gain);
      return {
        gain,
        connect: vi.fn(),
        disconnect: vi.fn(),
      } as unknown as GainNode;
    }

    public createOscillator(): OscillatorNode {
      this.oscillatorsCreated += 1;
      return {
        type: 'sine',
        frequency: this.makeParam(440),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(() => {
          this.stoppedSources += 1;
        }),
      } as unknown as OscillatorNode;
    }

    public createBiquadFilter(): BiquadFilterNode {
      return {
        type: 'lowpass',
        frequency: this.makeParam(200),
        Q: this.makeParam(0.7),
        connect: vi.fn(),
        disconnect: vi.fn(),
      } as unknown as BiquadFilterNode;
    }

    public createBuffer(_channels: number, length: number, _sr: number): AudioBuffer {
      const data = new Float32Array(length);
      return {
        getChannelData: () => data,
      } as unknown as AudioBuffer;
    }

    public createBufferSource(): AudioBufferSourceNode {
      this.bufferSourcesCreated += 1;
      return {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(() => {
          this.stoppedSources += 1;
        }),
      } as unknown as AudioBufferSourceNode;
    }

    public suspend(): Promise<void> {
      this.suspendedCalls += 1;
      this.state = 'suspended';
      return Promise.resolve();
    }

    public resume(): Promise<void> {
      this.resumedCalls += 1;
      this.state = 'running';
      return Promise.resolve();
    }

    public close(): Promise<void> {
      this.closedCalls += 1;
      this.state = 'closed';
      return Promise.resolve();
    }
  }

  return {
    MockAudioContext: MockAudioContext as unknown as new () => AudioContext,
    createdInstances,
  };
}

describe('Wave 19F Zero-Lag Bundle Hygiene, Shadow Clamping & React INP Guards', () => {
  it('enforces modulePreload exclusions and pins vite/preload-helper into lightweight react chunk', () => {
    const viteCfg = fs.readFileSync(path.join(REPO_ROOT, 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain('modulePreload');
    expect(viteCfg).toContain('resolveDependencies');
    expect(viteCfg).toContain('ProjectDocsDrawer');
    expect(viteCfg).toContain('workbench-deep');
    expect(viteCfg).toContain('three-postprocessing');
    expect(viteCfg).toContain('vite/preload-helper');
  });

  it('maintains ZERO PointLights, ZERO backdrop-filter, ZERO UI emojis, and lazy dynamic postprocessing', () => {
    const srcDir = path.join(REPO_ROOT, 'src');
    const files = walkSourceFiles(srcDir);
    expect(files.length).toBeGreaterThan(20);

    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      const stripped = text
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '');

      expect(stripped, `PointLight found in ${file}`).not.toMatch(/new\s+(?:THREE\.)?PointLight\s*\(/);
      expect(stripped, `backdrop-filter found in ${file}`).not.toMatch(/backdrop-filter\s*:(?!\s*none)/i);
      expect(stripped, `backdrop-blur found in ${file}`).not.toMatch(/backdrop-blur/);
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(text), `Emoji/dingbat found in ${file}`).toBe(false);
    }

    const runtimeSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src/graphics/studioStageRuntime.ts'),
      'utf8'
    );
    expect(runtimeSrc).not.toMatch(/^import\s+.*EffectComposer/m);
    expect(runtimeSrc).not.toMatch(/^import\s+.*UnrealBloomPass/m);
    expect(runtimeSrc).toContain("import('three/examples/jsm/postprocessing/EffectComposer.js')");
    expect(runtimeSrc).toContain('THREE.BasicShadowMap');
  });

  it('downscales shadow maps cleanly: <=1024 on discrete GPU and 512 on balanced-swiftshader', () => {
    const swProfile = detectRenderTier(null);
    expect(swProfile.tier).toBe('balanced-swiftshader');
    expect(swProfile.shadowMapSize).toBe(512);
    expect(swProfile.enableBloom).toBe(false);
    expect(swProfile.shadowAutoUpdate).toBe(false);
    expect(swProfile.maxDpr).toBeLessThanOrEqual(0.85);

    const mockDiscreteGl = {
      RENDERER: 0x1f01,
      VENDOR: 0x1f00,
      getExtension: () => ({
        UNMASKED_RENDERER_WEBGL: 0x9246,
        UNMASKED_VENDOR_WEBGL: 0x9245,
      }),
      getParameter: (param: number) =>
        param === 0x9246 ? 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11)' : 'Google Inc. (NVIDIA)',
    } as unknown as WebGLRenderingContext;

    const hwProfile = detectRenderTier(mockDiscreteGl);
    expect(hwProfile.tier).toBe('high-gpu');
    expect(hwProfile.shadowMapSize).toBeLessThanOrEqual(1024);
    expect(hwProfile.maxDpr).toBeLessThanOrEqual(1.5);
    expect(hwProfile.enableBloom).toBe(true);
  });

  it('uses useDeferredValue and startTransition in UI workbench components for <16ms INP', () => {
    const appSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/App.tsx'), 'utf8');
    const stageSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src/components/AtelierVitrine3DStage.tsx'),
      'utf8'
    );
    const railSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src/components/AtelierInspectorRail.tsx'),
      'utf8'
    );
    const labsSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src/components/AtelierDeepLabsBand.tsx'),
      'utf8'
    );

    expect(appSrc).toContain('useDeferredValue');
    expect(appSrc).toContain('startTransition');
    expect(appSrc).toContain('docsOpen &&');
    expect(stageSrc).toContain('useDeferredValue');
    expect(railSrc).toContain('useDeferredValue');
    expect(labsSrc).toContain('useDeferredValue');
  });
});

describe('Wave 19F 4-Stop Guided Cinematic Camera Tour (C2 Smoothstep)', () => {
  it('defines 4 bilingual Parisian atelier viewpoints synced to the 4 optician choreography phases', () => {
    expect(ATELIER_TOUR_STOPS).toHaveLength(4);
    expect(ATELIER_TOUR_STOPS.map((s) => s.id)).toEqual([
      'optician-bench',
      'titanium-macro',
      'zeiss-vitrine',
      'salon-overview',
    ]);
    expect(ATELIER_TOUR_STOPS.map((s) => s.opticianPhase)).toEqual([
      'pd-fitting',
      'uv-photochromic',
      'malus-glare',
      'maison-signoff',
    ]);

    for (const stop of ATELIER_TOUR_STOPS) {
      expect(stop.title.en.length).toBeGreaterThan(8);
      expect(stop.title.vi.length).toBeGreaterThan(8);
      expect(stop.glideSec).toBeGreaterThan(0.5);
      expect(stop.holdSec).toBeGreaterThan(2.0);
    }
  });

  it('evaluates C2 quintic smoothstep with exact boundary values, monotonicity & zero endpoint slopes', () => {
    expect(smoothstepC2(-0.2)).toBe(0);
    expect(smoothstepC2(0)).toBe(0);
    expect(smoothstepC2(0.5)).toBeCloseTo(0.5, 6);
    expect(smoothstepC2(1)).toBe(1);
    expect(smoothstepC2(1.5)).toBe(1);

    // Zero velocity near endpoints (C1 & C2 continuity)
    const eps = 1e-3;
    expect((smoothstepC2(eps) - smoothstepC2(0)) / eps).toBeLessThan(1e-4);
    expect((smoothstepC2(1) - smoothstepC2(1 - eps)) / eps).toBeLessThan(1e-4);

    // Strictly non-decreasing across [0, 1]
    let prev = 0;
    for (let i = 1; i <= 20; i++) {
      const val = smoothstepC2(i / 20);
      expect(val).toBeGreaterThanOrEqual(prev);
      prev = val;
    }

    // Shortest angular wrapping stays inside [-PI, PI]
    expect(shortestAngleDelta(Math.PI * 0.9, -Math.PI * 0.9)).toBeCloseTo(Math.PI * 0.2, 5);
    expect(shortestAngleDelta(-Math.PI * 0.9, Math.PI * 0.9)).toBeCloseTo(-Math.PI * 0.2, 5);
  });

  it('glides smoothly across all 4 stops with clamped dt <= 0.05s, loops cleanly & cancels on manual input', () => {
    const initial = createGuidedTourState();
    expect(initial.active).toBe(false);

    const origin = { position: [0.95, 2.02, 6.65] as const, target: [0.56, 1.12, -0.24] as const, fov: 36 };
    let state = startGuidedTour(origin, 0);
    expect(state.active).toBe(true);
    expect(state.stopIndex).toBe(0);
    expect(state.segment).toBe('glide');

    // Large raw dt clamps to 0.05s (no skipping stops on tab resume)
    state = stepGuidedTour(state, 18.0);
    expect(state.segment).toBe('glide');
    expect(state.segmentElapsedSec).toBeCloseTo(0.05, 5);

    // Zero-allocation pose evaluator matches convenience evaluator
    const posOut = { x: 0, y: 0, z: 0 };
    const tgtOut = { x: 0, y: 0, z: 0 };
    const fovOut = evaluateGuidedTourPoseInto(state, posOut, tgtOut);
    const snapshot = evaluateGuidedTourPose(state);
    expect(fovOut).toBeCloseTo(snapshot.fov, 6);
    expect(posOut.x).toBeCloseTo(snapshot.position[0], 6);
    expect(tgtOut.y).toBeCloseTo(snapshot.target[1], 6);

    // Advance smoothly through an entire 4-stop loop
    const visitedStops = new Set<number>([state.stopIndex]);
    for (let i = 0; i < 620; i++) {
      state = stepGuidedTour(state, 0.05);
      visitedStops.add(state.stopIndex);
      if (state.completedLoops >= 1) break;
    }
    expect(visitedStops.size).toBe(4);
    expect(state.completedLoops).toBe(1);

    // Direct jump to Stop 03 & graceful cancel on manual pointer drag
    state = jumpGuidedTourStop(state, origin, 2);
    expect(state.stopIndex).toBe(2);
    expect(state.segment).toBe('glide');

    const cancelled = cancelGuidedTour(state, 'manual-drag');
    expect(cancelled.active).toBe(false);
    expect(cancelled.lastCancelReason).toBe('manual-drag');
  });
});

describe('Wave 19F Opt-In Procedural Web Audio Parisian Salon Foley', () => {
  it('stays muted by default with ZERO AudioContext created until user opt-in', () => {
    const { MockAudioContext, createdInstances } = createMockAudioContextClass();
    const audio = new AtelierAudioEngine(MockAudioContext);

    expect(audio.isEnabled()).toBe(false);
    expect(audio.isContextCreated()).toBe(false);
    expect(audio.isAudible()).toBe(false);

    // Calling foley triggers while muted must NOT create an AudioContext
    audio.playDetent();
    audio.playTitaniumHingeClick();
    audio.playLensCrystalShimmer();
    audio.playPhaseChime(1);
    audio.playTourStopChime(2);
    audio.playShutter();
    audio.playConfirm();

    expect(createdInstances).toHaveLength(0);
    expect(audio.isContextCreated()).toBe(false);
    audio.dispose();
  });

  it('gracefully no-ops when Web Audio API is unavailable', () => {
    const audio = new AtelierAudioEngine(null);
    expect(audio.setEnabled(true)).toBe(false);
    expect(audio.isEnabled()).toBe(false);
    expect(audio.isContextCreated()).toBe(false);

    expect(() => {
      audio.playTitaniumHingeClick();
      audio.playLensCrystalShimmer();
      audio.playPhaseChime(0);
      audio.playTourStopChime(3);
      audio.playShutter();
      audio.playConfirm();
      audio.setPaused(true);
      audio.dispose();
    }).not.toThrow();
  });

  it('synthesizes salon foley after opt-in, auto-silences on pause, and cleans up on dispose()', () => {
    const { MockAudioContext, createdInstances } = createMockAudioContextClass();
    const audio = new AtelierAudioEngine(MockAudioContext);

    expect(audio.setEnabled(true)).toBe(true);
    expect(createdInstances).toHaveLength(1);
    const ctx = createdInstances[0];
    expect(audio.isEnabled()).toBe(true);
    expect(audio.isAudible()).toBe(true);
    // Warm velvet salon room tone + initial titanium detent click
    expect(ctx.bufferSourcesCreated).toBe(1);
    expect(ctx.oscillatorsCreated).toBeGreaterThanOrEqual(4);

    const beforeFoley = ctx.oscillatorsCreated;
    audio.playLensCrystalShimmer();
    audio.playPhaseChime(2);
    audio.playTourStopChime(1);
    audio.playShutter();
    audio.playConfirm();
    expect(ctx.oscillatorsCreated).toBeGreaterThan(beforeFoley + 6);

    // Auto-silence when Docs drawer / background pause fires
    audio.setPaused(true);
    expect(audio.isPaused()).toBe(true);
    expect(audio.isAudible()).toBe(false);
    expect(ctx.suspendedCalls).toBeGreaterThanOrEqual(1);

    const oscCountWhilePaused = ctx.oscillatorsCreated;
    audio.playTitaniumHingeClick();
    audio.playLensCrystalShimmer();
    expect(ctx.oscillatorsCreated).toBe(oscCountWhilePaused);

    // Resume cleanly when unpaused
    audio.setPaused(false);
    expect(audio.isAudible()).toBe(true);
    expect(ctx.resumedCalls).toBeGreaterThanOrEqual(1);

    // Full disposal stops ambient sources and closes AudioContext
    audio.dispose();
    expect(audio.isEnabled()).toBe(false);
    expect(audio.isContextCreated()).toBe(false);
    expect(ctx.closedCalls).toBe(1);
    expect(ctx.stoppedSources).toBeGreaterThanOrEqual(3);
  });
});

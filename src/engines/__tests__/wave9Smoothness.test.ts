import { describe, expect, it } from 'vitest';
import {
  clampDevicePixelRatio,
  clampFrameDeltaSeconds,
  createFrameTelemetryMeter,
  frameRateIndependentLerp,
  isEditableKeyboardTarget,
  prefersReducedMotion,
} from '../wave9Smoothness';

describe('Wave 9 VIP Pro Ultra & 60 FPS Smoothness Primitives', () => {
  it('clamps frame delta to <= 0.05s to prevent physics jumps after tab hide/show', () => {
    expect(clampFrameDeltaSeconds(1016.67, 1000)).toBeCloseTo(0.01667, 4);
    expect(clampFrameDeltaSeconds(9000, 1000)).toBe(0.05);
    expect(clampFrameDeltaSeconds(950, 1000)).toBe(0);
    expect(clampFrameDeltaSeconds(Number.NaN, 1000)).toBe(0);
  });

  it('produces identical exponential damping on 60Hz and 120Hz displays', () => {
    const step60 = frameRateIndependentLerp(5.6, 1 / 60);
    const step120 = frameRateIndependentLerp(5.6, 1 / 120);
    const twoSteps120 = 1 - (1 - step120) * (1 - step120);
    expect(twoSteps120).toBeCloseTo(step60, 6);
  });

  it('clamps devicePixelRatio safely between 1 and 2', () => {
    expect(clampDevicePixelRatio(3)).toBe(2);
    expect(clampDevicePixelRatio(2)).toBe(2);
    expect(clampDevicePixelRatio(1.25)).toBe(1.25);
    expect(clampDevicePixelRatio(0.5)).toBe(1);
  });

  it('emits throttled 500ms FPS telemetry samples and resets cleanly on resume', () => {
    const meter = createFrameTelemetryMeter(500);
    expect(meter.recordFrame(0)).toBeNull();
    let emissions = 0;
    let last: { fps: number; frameTimeMs: number } | null = null;
    for (let i = 1; i <= 30; i += 1) {
      const sample = meter.recordFrame(i * 16.67);
      if (sample) {
        emissions += 1;
        last = sample;
      }
    }
    expect(emissions).toBe(1);
    expect(last?.fps).toBeGreaterThanOrEqual(55);
    expect(last?.fps).toBeLessThanOrEqual(65);
    meter.reset(15000);
    expect(meter.recordFrame(15016.67)).toBeNull();
  });

  it('ignores single-key studio shortcuts inside form inputs and contentEditable elements', () => {
    expect(isEditableKeyboardTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableKeyboardTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(isEditableKeyboardTarget({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableKeyboardTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)
    ).toBe(true);
    expect(isEditableKeyboardTarget({ tagName: 'DIV' } as unknown as EventTarget)).toBe(false);
    expect(isEditableKeyboardTarget(null)).toBe(false);
  });

  it('resolves prefersReducedMotion safely without crashing in headless test contexts', () => {
    expect(typeof prefersReducedMotion()).toBe('boolean');
  });
});

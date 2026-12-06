import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DisposableRegistry } from '../../graphics/proceduralPbrFoundry';
import { createLivingOpticianActors } from '../../graphics/livingOpticianActors';
import {
  createOpticianDirectorState,
  evaluateNaturalBlink,
  evaluateOpticianPoseTargets,
  getOpticianPhaseSpec,
  nextOpticianPhase,
  OPTICIAN_PHASE_ORDER,
  OPTICIAN_PHASES,
  selectOpticianPhase,
  stepOpticianDirector,
  toggleOpticianAutoCycle,
} from '../atelierOpticianDirector';

describe('Parisian Master Optician Activity Director (Wave 18)', () => {
  it('defines all 4 bilingual salon fitting choreography phases in order', () => {
    expect(OPTICIAN_PHASE_ORDER).toEqual([
      'pd-fitting',
      'uv-photochromic',
      'malus-glare',
      'maison-signoff',
    ]);
    expect(OPTICIAN_PHASES).toHaveLength(4);

    for (const phase of OPTICIAN_PHASES) {
      expect(phase.label.en.length).toBeGreaterThan(3);
      expect(phase.label.vi.length).toBeGreaterThan(3);
      expect(phase.subtitle.en.length).toBeGreaterThan(10);
      expect(phase.subtitle.vi.length).toBeGreaterThan(10);
      expect(phase.durationSec).toBeGreaterThan(0);
    }
  });

  it('handles manual phase selection, auto-cycle toggling, and wrap-around stepping', () => {
    let state = createOpticianDirectorState('pd-fitting', true);
    expect(state.activePhase).toBe('pd-fitting');
    expect(state.autoCycle).toBe(true);
    expect(state.cycleCount).toBe(0);

    // Selecting a phase manually pauses auto-cycle by default and resets elapsed timer
    state = stepOpticianDirector(state, 0.04);
    expect(state.phaseElapsedSec).toBeCloseTo(0.04, 4);

    state = selectOpticianPhase(state, 'uv-photochromic');
    expect(state.activePhase).toBe('uv-photochromic');
    expect(state.autoCycle).toBe(false);
    expect(state.phaseElapsedSec).toBe(0);

    // Re-enabling auto-cycle preserves active phase
    state = toggleOpticianAutoCycle(state);
    expect(state.autoCycle).toBe(true);
    expect(state.activePhase).toBe('uv-photochromic');

    // Stepping through full sequence wraps back to pd-fitting and increments cycleCount
    state = nextOpticianPhase(state);
    expect(state.activePhase).toBe('malus-glare');
    state = nextOpticianPhase(state);
    expect(state.activePhase).toBe('maison-signoff');
    expect(state.cycleCount).toBe(0);
    state = nextOpticianPhase(state);
    expect(state.activePhase).toBe('pd-fitting');
    expect(state.cycleCount).toBe(1);
  });

  it('clamps delta time to <= 0.05s and auto-advances phases cleanly when autoCycle is enabled', () => {
    let state = createOpticianDirectorState('pd-fitting', true);
    const spec = getOpticianPhaseSpec('pd-fitting');

    // Large raw frame delta must clamp to 0.05s (no skipping multiple phases on tab resume!)
    state = stepOpticianDirector(state, 42.0);
    expect(state.activePhase).toBe('pd-fitting');
    expect(state.phaseElapsedSec).toBeCloseTo(0.05, 5);

    // Advance smoothly across full phase duration
    const steps = Math.ceil((spec.durationSec + 0.02) / 0.05);
    for (let i = 0; i < steps; i++) {
      state = stepOpticianDirector(state, 0.05);
    }
    expect(state.activePhase).toBe('uv-photochromic');

    // When autoCycle is disabled, elapsed advances without switching phase
    let paused = selectOpticianPhase(state, 'malus-glare', true);
    for (let i = 0; i < 300; i++) {
      paused = stepOpticianDirector(paused, 0.05);
    }
    expect(paused.activePhase).toBe('malus-glare');
  });

  it('computes distinct physical choreography channels for each of the 4 salon phases', () => {
    const pdPose = evaluateOpticianPoseTargets(
      createOpticianDirectorState('pd-fitting', false),
      1.2,
      64
    );
    expect(pdPose.caliperDeploy).toBe(1.0);
    expect(pdPose.uvWandDeploy).toBe(0.0);
    expect(pdPose.uvBeamIntensity).toBe(0.0);
    expect(pdPose.malusCurtainOpacity).toBe(0.0);
    expect(pdPose.caliperJawMm).toBeGreaterThanOrEqual(54);
    expect(pdPose.caliperJawMm).toBeLessThanOrEqual(74);

    const uvPose = evaluateOpticianPoseTargets(
      createOpticianDirectorState('uv-photochromic', false),
      2.4,
      64
    );
    expect(uvPose.caliperDeploy).toBe(0.0);
    expect(uvPose.uvWandDeploy).toBe(1.0);
    expect(uvPose.uvBeamIntensity).toBeGreaterThan(0.7);
    expect(uvPose.photochromicTintBoost).toBeGreaterThan(0.4);
    expect(uvPose.fittingHaloUvMix).toBe(1.0);

    const malusPose = evaluateOpticianPoseTargets(
      createOpticianDirectorState('malus-glare', false),
      3.1,
      64
    );
    expect(malusPose.malusCurtainOpacity).toBeGreaterThan(0.8);
    expect(malusPose.uvBeamIntensity).toBe(0.0);
    expect(malusPose.fittingHaloTiltRad).toBeLessThan(0.3);

    const signoffPose = evaluateOpticianPoseTargets(
      createOpticianDirectorState('maison-signoff', false),
      4.0,
      64
    );
    expect(signoffPose.sealRingIntensity).toBeGreaterThan(0.9);
    expect(signoffPose.trayLift).toBe(1.0);
    expect(signoffPose.causticBoost).toBeGreaterThan(1.2);
  });

  it('generates smooth periodic natural eye blinks within [0, 1]', () => {
    expect(evaluateNaturalBlink(1.0)).toBe(0);
    const midBlink = evaluateNaturalBlink(4.34);
    expect(midBlink).toBeGreaterThan(0.85);
    expect(midBlink).toBeLessThanOrEqual(1.0);
    expect(evaluateNaturalBlink(4.55)).toBe(0);
  });

  it('builds 3D Parisian Master Optician rig with zero PointLights and complete GPU disposal', () => {
    const reg = new DisposableRegistry();
    const rig = createLivingOpticianActors({ registry: reg });

    let pointLightCount = 0;
    let meshCount = 0;
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.PointLight) pointLightCount += 1;
      if (obj instanceof THREE.Mesh) meshCount += 1;
    });

    expect(pointLightCount).toBe(0);
    expect(meshCount).toBeGreaterThan(30);
    expect(reg.count).toBeGreaterThan(40);

    // Step rig cleanly through all 4 choreography phases without throwing
    for (const phaseId of OPTICIAN_PHASE_ORDER) {
      const state = createOpticianDirectorState(phaseId, false);
      const targets = evaluateOpticianPoseTargets(state, 2.0, 64);
      rig.update(targets, 0.016, 2.0, 0.994);
    }

    reg.disposeAll();
    expect(reg.count).toBe(0);
    expect(reg.textureCount).toBe(0);
  });
});

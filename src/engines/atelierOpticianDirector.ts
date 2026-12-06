import type { AtelierLightingPreset } from '../types/atelierWorkbench';
import type { LocalizedText } from '../types/commerce';

export type OpticianPhaseId =
  | 'pd-fitting'
  | 'uv-photochromic'
  | 'malus-glare'
  | 'maison-signoff';

export interface OpticianPhaseSpec {
  readonly id: OpticianPhaseId;
  readonly stepNumber: 1 | 2 | 3 | 4;
  readonly badge: string;
  readonly label: LocalizedText;
  readonly shortLabel: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly opticalMetric: LocalizedText;
  readonly durationSec: number;
  readonly recommendedLighting: AtelierLightingPreset;
}

export interface OpticianDirectorState {
  readonly activePhase: OpticianPhaseId;
  readonly autoCycle: boolean;
  readonly phaseElapsedSec: number;
  readonly cycleCount: number;
}

export interface OpticianPoseTargets {
  readonly phase: OpticianPhaseId;
  readonly phaseProgress: number;
  readonly headYawRad: number;
  readonly headPitchRad: number;
  readonly headTiltRad: number;
  readonly torsoYawRad: number;
  readonly torsoLeanRad: number;
  readonly breathOffset: number;
  readonly blinkWeight: number;
  readonly rightShoulderPitch: number;
  readonly rightShoulderRoll: number;
  readonly rightElbowBend: number;
  readonly rightWristYaw: number;
  readonly leftShoulderPitch: number;
  readonly leftShoulderRoll: number;
  readonly leftElbowBend: number;
  readonly trayLift: number;
  readonly caliperDeploy: number;
  readonly caliperJawMm: number;
  readonly uvWandDeploy: number;
  readonly uvBeamIntensity: number;
  readonly uvSweepNorm: number;
  readonly photochromicTintBoost: number;
  readonly malusCurtainOpacity: number;
  readonly malusWavePhase: number;
  readonly malusAnalyzerAngleRad: number;
  readonly fittingHaloOpacity: number;
  readonly fittingHaloTiltRad: number;
  readonly fittingHaloUvMix: number;
  readonly sealRingIntensity: number;
  readonly causticBoost: number;
}

export const OPTICIAN_PHASE_ORDER: readonly OpticianPhaseId[] = [
  'pd-fitting',
  'uv-photochromic',
  'malus-glare',
  'maison-signoff',
] as const;

export const OPTICIAN_PHASES: readonly OpticianPhaseSpec[] = [
  {
    id: 'pd-fitting',
    stepNumber: 1,
    badge: 'PHASE 01 · CALIPER',
    label: {
      en: 'PD Fitting',
      vi: 'Đo Khoảng Cách Đồng Tử',
    },
    shortLabel: {
      en: 'PD Fitting',
      vi: 'Đo PD',
    },
    subtitle: {
      en: 'Master optician checks bridge balance with brass PD vernier caliper',
      vi: 'Nghệ nhân kiểm tra cân bằng cầu kính bằng thước kẹp PD đồng thau',
    },
    opticalMetric: {
      en: 'BRIDGE +/- 0.1 mm',
      vi: 'CẦU KÍNH +/- 0.1 mm',
    },
    durationSec: 9.0,
    recommendedLighting: 'milan-daylight',
  },
  {
    id: 'uv-photochromic',
    stepNumber: 2,
    badge: 'PHASE 02 · UV400',
    label: {
      en: 'UV Photochromic',
      vi: 'Thử Tia UV Đổi Màu',
    },
    shortLabel: {
      en: 'UV Photochromic',
      vi: 'Thử Tia UV',
    },
    subtitle: {
      en: 'Riviera 385 nm UV wand sweeps across lenses deepening photochromic tint',
      vi: 'Đèn UV 385 nm quét qua hai tròng kính kích hoạt đổi màu quang điện',
    },
    opticalMetric: {
      en: '385 nm UV · CAT 3',
      vi: 'UV 385 nm · CAT 3',
    },
    durationSec: 9.0,
    recommendedLighting: 'milan-daylight',
  },
  {
    id: 'malus-glare',
    stepNumber: 3,
    badge: 'PHASE 03 · MALUS',
    label: {
      en: 'Malus Glare',
      vi: 'Cắt Chói Phân Cực',
    },
    shortLabel: {
      en: 'Malus Glare',
      vi: 'Cắt Chói',
    },
    subtitle: {
      en: 'Horizontal Brewster glare waves extinguish across polarized optical plane',
      vi: 'Sóng lóa ngang Brewster bị triệt tiêu qua mặt phẳng phân cực Malus',
    },
    opticalMetric: {
      en: 'COS^2 90° · -99.4%',
      vi: 'COS^2 90° · -99.4%',
    },
    durationSec: 9.0,
    recommendedLighting: 'golden-atelier',
  },
  {
    id: 'maison-signoff',
    stepNumber: 4,
    badge: 'PHASE 04 · SEAL',
    label: {
      en: 'Maison Sign-Off',
      vi: 'Bàn Giao Kính Bespoke',
    },
    shortLabel: {
      en: 'Maison Sign-Off',
      vi: 'Bàn Giao',
    },
    subtitle: {
      en: 'Champagne atelier seal glows over velvet tray for bespoke handover',
      vi: 'Vòng dấu vàng Champagne tỏa sáng trên khay nhung khi bàn giao kính',
    },
    opticalMetric: {
      en: 'BESPOKE CERTIFIED',
      vi: 'CHỨNG NHẬN BESPOKE',
    },
    durationSec: 9.5,
    recommendedLighting: 'golden-atelier',
  },
] as const;

const PHASE_MAP: Readonly<Record<OpticianPhaseId, OpticianPhaseSpec>> = {
  'pd-fitting': OPTICIAN_PHASES[0],
  'uv-photochromic': OPTICIAN_PHASES[1],
  'malus-glare': OPTICIAN_PHASES[2],
  'maison-signoff': OPTICIAN_PHASES[3],
};

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

export function getOpticianPhaseSpec(id: OpticianPhaseId): OpticianPhaseSpec {
  return PHASE_MAP[id];
}

export function createOpticianDirectorState(
  initialPhase: OpticianPhaseId = 'pd-fitting',
  autoCycle = true
): OpticianDirectorState {
  return {
    activePhase: initialPhase,
    autoCycle,
    phaseElapsedSec: 0,
    cycleCount: 0,
  };
}

export function selectOpticianPhase(
  state: OpticianDirectorState,
  phase: OpticianPhaseId,
  pauseAutoCycle = true
): OpticianDirectorState {
  return {
    activePhase: phase,
    autoCycle: pauseAutoCycle ? false : state.autoCycle,
    phaseElapsedSec: 0,
    cycleCount: state.cycleCount,
  };
}

export function toggleOpticianAutoCycle(state: OpticianDirectorState): OpticianDirectorState {
  return {
    ...state,
    autoCycle: !state.autoCycle,
  };
}

export function nextOpticianPhase(state: OpticianDirectorState): OpticianDirectorState {
  const currentIdx = OPTICIAN_PHASE_ORDER.indexOf(state.activePhase);
  const nextIdx = (currentIdx + 1) % OPTICIAN_PHASE_ORDER.length;
  const wrapped = nextIdx === 0;
  return {
    ...state,
    activePhase: OPTICIAN_PHASE_ORDER[nextIdx],
    phaseElapsedSec: 0,
    cycleCount: wrapped ? state.cycleCount + 1 : state.cycleCount,
  };
}

/**
 * Advances the Parisian Salon Fitting choreography timer with clamped delta time (<= 0.05s).
 * Transitions automatically to the next phase when autoCycle is active.
 */
export function stepOpticianDirector(
  state: OpticianDirectorState,
  rawDtSec: number
): OpticianDirectorState {
  const dt = clamp(rawDtSec, 0, 0.05);
  if (dt <= 0) return state;

  const spec = getOpticianPhaseSpec(state.activePhase);
  const nextElapsed = state.phaseElapsedSec + dt;

  if (state.autoCycle && nextElapsed >= spec.durationSec) {
    const advanced = nextOpticianPhase(state);
    return {
      ...advanced,
      phaseElapsedSec: Math.min(nextElapsed - spec.durationSec, 0.05),
    };
  }

  return {
    ...state,
    phaseElapsedSec: nextElapsed,
  };
}

/**
 * Evaluates natural eye blink envelope (smooth 160ms blink every ~4.6 seconds).
 */
export function evaluateNaturalBlink(totalElapsedSec: number): number {
  const period = 4.6;
  const phase = ((totalElapsedSec % period) + period) % period;
  const blinkStart = 4.25;
  const blinkDuration = 0.18;
  if (phase < blinkStart || phase > blinkStart + blinkDuration) {
    return 0;
  }
  const u = (phase - blinkStart) / blinkDuration;
  return Math.sin(u * Math.PI);
}

/**
 * Computes deterministic 3D actor kinematic & optical choreography targets
 * for the Parisian Master Optician ("Maître Lunetier") and vitrine instruments.
 */
export function evaluateOpticianPoseTargets(
  state: OpticianDirectorState,
  totalElapsedSec: number,
  configuredPdMm = 64
): OpticianPoseTargets {
  const t = Number.isFinite(totalElapsedSec) ? totalElapsedSec : 0;
  const spec = getOpticianPhaseSpec(state.activePhase);
  const phaseProgress = clamp(state.phaseElapsedSec / Math.max(0.1, spec.durationSec), 0, 1);
  const safePd = clamp(configuredPdMm, 54, 74);

  const breathOffset = Math.sin(t * 1.45) * 0.016;
  const blinkWeight = evaluateNaturalBlink(t);
  const gentleSway = Math.sin(t * 0.72);
  const fineMotion = Math.sin(t * 1.65);

  switch (state.activePhase) {
    case 'pd-fitting': {
      const caliperSweep = Math.sin(t * 1.25);
      return {
        phase: 'pd-fitting',
        phaseProgress,
        headYawRad: -0.22 + gentleSway * 0.05,
        headPitchRad: 0.08 + Math.sin(t * 1.1) * 0.025,
        headTiltRad: 0.04 + gentleSway * 0.02,
        torsoYawRad: -0.14 + gentleSway * 0.02,
        torsoLeanRad: 0.05,
        breathOffset,
        blinkWeight,
        rightShoulderPitch: -0.94 + caliperSweep * 0.05,
        rightShoulderRoll: -0.12 + caliperSweep * 0.05,
        rightElbowBend: -0.82 + Math.cos(t * 1.25) * 0.05,
        rightWristYaw: 0.12 + caliperSweep * 0.07,
        leftShoulderPitch: -0.38,
        leftShoulderRoll: 0.20,
        leftElbowBend: -1.10,
        trayLift: 0.22,
        caliperDeploy: 1.0,
        caliperJawMm: clamp(safePd + caliperSweep * 2.2, 54, 74),
        uvWandDeploy: 0.0,
        uvBeamIntensity: 0.0,
        uvSweepNorm: 0.0,
        photochromicTintBoost: 0.0,
        malusCurtainOpacity: 0.0,
        malusWavePhase: t * 2.0,
        malusAnalyzerAngleRad: Math.PI / 2,
        fittingHaloOpacity: 0.62 + 0.08 * Math.sin(t * 2.0),
        fittingHaloTiltRad: 1.32,
        fittingHaloUvMix: 0.0,
        sealRingIntensity: 0.0,
        causticBoost: 1.05,
      };
    }

    case 'uv-photochromic': {
      const uvSweepNorm = Math.sin(t * 1.55);
      const activationRamp = clamp(0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.85 + 0.6)), 0.45, 1.0);
      return {
        phase: 'uv-photochromic',
        phaseProgress,
        headYawRad: -0.26 + uvSweepNorm * 0.07,
        headPitchRad: 0.09 + Math.cos(t * 1.55) * 0.02,
        headTiltRad: -0.02 + uvSweepNorm * 0.03,
        torsoYawRad: -0.18 + uvSweepNorm * 0.03,
        torsoLeanRad: 0.06,
        breathOffset,
        blinkWeight,
        rightShoulderPitch: -0.98 + Math.cos(t * 1.55) * 0.05,
        rightShoulderRoll: -0.16 + uvSweepNorm * 0.10,
        rightElbowBend: -0.70 + uvSweepNorm * 0.07,
        rightWristYaw: -0.12 + uvSweepNorm * 0.22,
        leftShoulderPitch: -0.40,
        leftShoulderRoll: 0.20,
        leftElbowBend: -1.12,
        trayLift: 0.26,
        caliperDeploy: 0.0,
        caliperJawMm: safePd,
        uvWandDeploy: 1.0,
        uvBeamIntensity: 0.90 + 0.10 * Math.sin(t * 4.2),
        uvSweepNorm,
        photochromicTintBoost: activationRamp,
        malusCurtainOpacity: 0.0,
        malusWavePhase: t * 2.2,
        malusAnalyzerAngleRad: Math.PI / 2,
        fittingHaloOpacity: 0.56 + 0.10 * Math.sin(t * 2.8),
        fittingHaloTiltRad: 1.18,
        fittingHaloUvMix: 1.0,
        sealRingIntensity: 0.0,
        causticBoost: 1.12,
      };
    }

    case 'malus-glare': {
      const nod = Math.sin(t * 2.05) * 0.075;
      const analyzerSweep = Math.PI * 0.5 + Math.sin(t * 0.9) * 0.14;
      return {
        phase: 'malus-glare',
        phaseProgress,
        headYawRad: -0.18 + gentleSway * 0.06,
        headPitchRad: 0.04 + nod,
        headTiltRad: 0.03 * Math.cos(t * 1.1),
        torsoYawRad: -0.10 + gentleSway * 0.025,
        torsoLeanRad: 0.02,
        breathOffset,
        blinkWeight,
        rightShoulderPitch: -0.72 + fineMotion * 0.05,
        rightShoulderRoll: -0.12 + gentleSway * 0.04,
        rightElbowBend: -0.96 + fineMotion * 0.05,
        rightWristYaw: 0.24 + gentleSway * 0.09,
        leftShoulderPitch: -0.48,
        leftShoulderRoll: 0.14,
        leftElbowBend: -1.14,
        trayLift: 0.42,
        caliperDeploy: 0.28,
        caliperJawMm: safePd,
        uvWandDeploy: 0.0,
        uvBeamIntensity: 0.0,
        uvSweepNorm: 0.0,
        photochromicTintBoost: 0.12,
        malusCurtainOpacity: 0.92,
        malusWavePhase: t * 3.1,
        malusAnalyzerAngleRad: analyzerSweep,
        fittingHaloOpacity: 0.72 + 0.08 * Math.sin(t * 2.4),
        fittingHaloTiltRad: 0.14,
        fittingHaloUvMix: 0.18,
        sealRingIntensity: 0.24,
        causticBoost: 1.18,
      };
    }

    case 'maison-signoff': {
      const welcomeNod = Math.sin(t * 1.45) * 0.05;
      return {
        phase: 'maison-signoff',
        phaseProgress,
        headYawRad: 0.04 + gentleSway * 0.06,
        headPitchRad: 0.02 + welcomeNod,
        headTiltRad: 0.035 + gentleSway * 0.02,
        torsoYawRad: 0.04 + gentleSway * 0.02,
        torsoLeanRad: -0.015,
        breathOffset,
        blinkWeight,
        rightShoulderPitch: -0.76 + gentleSway * 0.04,
        rightShoulderRoll: -0.10 + gentleSway * 0.04,
        rightElbowBend: -0.84 + fineMotion * 0.04,
        rightWristYaw: 0.30 + gentleSway * 0.06,
        leftShoulderPitch: -0.68 + Math.sin(t * 1.1) * 0.03,
        leftShoulderRoll: 0.08,
        leftElbowBend: -1.02,
        trayLift: 1.0,
        caliperDeploy: 0.0,
        caliperJawMm: safePd,
        uvWandDeploy: 0.0,
        uvBeamIntensity: 0.0,
        uvSweepNorm: 0.0,
        photochromicTintBoost: 0.0,
        malusCurtainOpacity: 0.0,
        malusWavePhase: t * 1.8,
        malusAnalyzerAngleRad: Math.PI / 2,
        fittingHaloOpacity: 0.84 + 0.08 * Math.sin(t * 1.8),
        fittingHaloTiltRad: 1.42,
        fittingHaloUvMix: 0.0,
        sealRingIntensity: 0.96 + 0.04 * Math.sin(t * 2.6),
        causticBoost: 1.28,
      };
    }
  }
}

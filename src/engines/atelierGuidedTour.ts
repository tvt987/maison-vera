import type { AtelierLightingPreset } from '../types/atelierWorkbench';
import type { LocalizedText } from '../types/commerce';
import type { OpticianPhaseId } from './atelierOpticianDirector';

export type GuidedTourStopId =
  | 'optician-bench'
  | 'titanium-macro'
  | 'zeiss-vitrine'
  | 'salon-overview';

export type GuidedTourSegment = 'glide' | 'hold';

export type GuidedTourCancelReason =
  | 'manual-drag'
  | 'manual-wheel'
  | 'camera-preset'
  | 'user-toggle'
  | 'reset';

export interface TourCameraPose {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
}

export interface GuidedTourStopSpec {
  readonly id: GuidedTourStopId;
  readonly stopNumber: 1 | 2 | 3 | 4;
  readonly badge: string;
  readonly title: LocalizedText;
  readonly shortTitle: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly camera: TourCameraPose;
  readonly opticianPhase: OpticianPhaseId;
  readonly lightingPreset: AtelierLightingPreset;
  readonly glideSec: number;
  readonly holdSec: number;
  readonly driftAzimuthRad: number;
}

export interface GuidedTourState {
  readonly active: boolean;
  readonly stopIndex: number;
  readonly segment: GuidedTourSegment;
  readonly segmentElapsedSec: number;
  readonly origin: TourCameraPose;
  readonly completedLoops: number;
  readonly lastCancelReason: GuidedTourCancelReason | null;
}

export interface EvaluatedTourPose {
  readonly position: [number, number, number];
  readonly target: [number, number, number];
  readonly fov: number;
  readonly stopIndex: number;
  readonly segment: GuidedTourSegment;
  readonly segmentProgress: number;
}

export interface MutableVec3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * 4 Bespoke Parisian Haute-Eyewear Salon Viewpoints for the Guided Cinematic Camera Tour.
 * Every stop coordinates smoothly with the 4-phase Master Optician Choreography Bar.
 */
export const ATELIER_TOUR_STOPS: readonly GuidedTourStopSpec[] = [
  {
    id: 'optician-bench',
    stopNumber: 1,
    badge: 'STOP 01 / 04 · ATELIER BENCH',
    title: {
      en: '01 Master Optician & Bespoke Fitting Bench',
      vi: '01 Nghệ Nhân & Bàn Đo Kính Thủ Công',
    },
    shortTitle: {
      en: '01 Optician Bench',
      vi: '01 Bàn Đo Kính',
    },
    subtitle: {
      en: 'Maître Lunetier verifies bridge symmetry & 64 mm PD balance with brass vernier caliper',
      vi: 'Nghệ nhân kiểm chuẩn cầu kính & khoảng cách đồng tử PD 64 mm bằng thước kẹp đồng thau',
    },
    camera: {
      position: [1.88, 1.94, 3.92],
      target: [1.12, 1.46, -0.28],
      fov: 33,
    },
    opticianPhase: 'pd-fitting',
    lightingPreset: 'golden-atelier',
    glideSec: 1.15,
    holdSec: 4.5,
    driftAzimuthRad: 0.045,
  },
  {
    id: 'titanium-macro',
    stopNumber: 2,
    badge: 'STOP 02 / 04 · SABAE TITANIUM',
    title: {
      en: '02 Sculpted Titanium Frame & Hinge Macro',
      vi: '02 Cận Cảnh Khung Titan & Bản Lề 5 Khớp',
    },
    shortTitle: {
      en: '02 Titanium Macro',
      vi: '02 Cận Cảnh Titan',
    },
    subtitle: {
      en: 'Machined 5-barrel Grade-5 titanium hinge, inner laser monogram & 385 nm UV tint test',
      vi: 'Bản lề 5 khớp Titan Cấp 5 phay CNC, chữ ký laser mặt trong & thử tia UV 385 nm',
    },
    camera: {
      position: [2.18, 1.56, 1.76],
      target: [0.96, 1.24, -0.14],
      fov: 29,
    },
    opticianPhase: 'uv-photochromic',
    lightingPreset: 'milan-daylight',
    glideSec: 1.85,
    holdSec: 4.5,
    driftAzimuthRad: -0.04,
  },
  {
    id: 'zeiss-vitrine',
    stopNumber: 3,
    badge: 'STOP 03 / 04 · ZEISS OPTICS',
    title: {
      en: '03 Zeiss Optical Lens & Vitrine Display',
      vi: '03 Tròng Quang Học Zeiss & Tủ Trưng Bày',
    },
    shortTitle: {
      en: '03 Zeiss Vitrine',
      vi: '03 Tròng Zeiss',
    },
    subtitle: {
      en: '6-base meniscus lens iridescence, calfskin caustics & crossed Malus glare extinction',
      vi: 'Tròng cong 6-base phủ AR, quang tán trên khay da bê & triệt tiêu lóa phân cực Malus',
    },
    camera: {
      position: [-1.68, 1.64, 3.88],
      target: [0.02, 1.16, -0.14],
      fov: 32,
    },
    opticianPhase: 'malus-glare',
    lightingPreset: 'golden-atelier',
    glideSec: 2.0,
    holdSec: 4.6,
    driftAzimuthRad: 0.055,
  },
  {
    id: 'salon-overview',
    stopNumber: 4,
    badge: 'STOP 04 / 04 · SALON PANORAMA',
    title: {
      en: '04 Full Parisian Salon Overview',
      vi: '04 Toàn Cảnh Salon Paris',
    },
    shortTitle: {
      en: '04 Salon Overview',
      vi: '04 Toàn Cảnh Salon',
    },
    subtitle: {
      en: 'Vaulted travertine arch, fluted bronze pilasters & bespoke Maison champagne seal handover',
      vi: 'Vòm đá travertine, cột đồng xước & nghi thức bàn giao vòng dấu vàng Champagne Maison',
    },
    camera: {
      position: [0.84, 2.24, 7.15],
      target: [0.62, 1.14, -0.34],
      fov: 37,
    },
    opticianPhase: 'maison-signoff',
    lightingPreset: 'golden-atelier',
    glideSec: 2.0,
    holdSec: 4.8,
    driftAzimuthRad: -0.04,
  },
] as const;

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * C2-continuous quintic smoothstep (Perlin smootherstep):
 *   S(0) = 0, S(1) = 1, S'(0) = S'(1) = 0, S''(0) = S''(1) = 0.
 * Eliminates velocity and acceleration jolts at camera glide start and arrival.
 */
export function smoothstepC2(u: number): number {
  const t = clamp(u, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Shortest signed angular delta in [-PI, PI] for smooth orbital azimuth interpolation.
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let delta = (toRad - fromRad) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function getGuidedTourStop(index: number): GuidedTourStopSpec {
  const len = ATELIER_TOUR_STOPS.length;
  const wrapped = ((Math.trunc(index) % len) + len) % len;
  return ATELIER_TOUR_STOPS[wrapped];
}

export function createGuidedTourState(
  initialOrigin: TourCameraPose = ATELIER_TOUR_STOPS[0].camera
): GuidedTourState {
  return {
    active: false,
    stopIndex: 0,
    segment: 'glide',
    segmentElapsedSec: 0,
    origin: {
      position: [initialOrigin.position[0], initialOrigin.position[1], initialOrigin.position[2]],
      target: [initialOrigin.target[0], initialOrigin.target[1], initialOrigin.target[2]],
      fov: initialOrigin.fov,
    },
    completedLoops: 0,
    lastCancelReason: null,
  };
}

export function startGuidedTour(
  fromOrigin: TourCameraPose,
  initialStopIndex = 0
): GuidedTourState {
  const len = ATELIER_TOUR_STOPS.length;
  const normalizedIdx = ((Math.trunc(initialStopIndex) % len) + len) % len;
  return {
    active: true,
    stopIndex: normalizedIdx,
    segment: 'glide',
    segmentElapsedSec: 0,
    origin: {
      position: [fromOrigin.position[0], fromOrigin.position[1], fromOrigin.position[2]],
      target: [fromOrigin.target[0], fromOrigin.target[1], fromOrigin.target[2]],
      fov: fromOrigin.fov,
    },
    completedLoops: 0,
    lastCancelReason: null,
  };
}

export function jumpGuidedTourStop(
  state: GuidedTourState,
  fromOrigin: TourCameraPose,
  stopIndex: number
): GuidedTourState {
  const len = ATELIER_TOUR_STOPS.length;
  const normalizedIdx = ((Math.trunc(stopIndex) % len) + len) % len;
  return {
    active: true,
    stopIndex: normalizedIdx,
    segment: 'glide',
    segmentElapsedSec: 0,
    origin: {
      position: [fromOrigin.position[0], fromOrigin.position[1], fromOrigin.position[2]],
      target: [fromOrigin.target[0], fromOrigin.target[1], fromOrigin.target[2]],
      fov: fromOrigin.fov,
    },
    completedLoops: state.completedLoops,
    lastCancelReason: null,
  };
}

export function cancelGuidedTour(
  state: GuidedTourState,
  reason: GuidedTourCancelReason
): GuidedTourState {
  if (!state.active && state.lastCancelReason === reason) {
    return state;
  }
  return {
    ...state,
    active: false,
    lastCancelReason: reason,
  };
}

/**
 * Advances the Guided Cinematic Camera Tour with strictly clamped dt <= 0.05s.
 * Transitions seamlessly: glide -> hold -> glide to next stop (looping across all 4 stops).
 */
export function stepGuidedTour(state: GuidedTourState, rawDtSec: number): GuidedTourState {
  if (!state.active) return state;
  const dt = clamp(rawDtSec, 0, 0.05);
  if (dt <= 0) return state;

  const stop = getGuidedTourStop(state.stopIndex);
  const nextElapsed = state.segmentElapsedSec + dt;

  if (state.segment === 'glide') {
    if (nextElapsed >= stop.glideSec) {
      return {
        ...state,
        segment: 'hold',
        segmentElapsedSec: Math.min(nextElapsed - stop.glideSec, 0.05),
      };
    }
    return {
      ...state,
      segmentElapsedSec: nextElapsed,
    };
  }

  // Currently holding at stop; advance to next stop once hold completes
  if (nextElapsed >= stop.holdSec) {
    const nextIdx = (state.stopIndex + 1) % ATELIER_TOUR_STOPS.length;
    const wrapped = nextIdx === 0;
    return {
      active: true,
      stopIndex: nextIdx,
      segment: 'glide',
      segmentElapsedSec: Math.min(nextElapsed - stop.holdSec, 0.05),
      origin: stop.camera,
      completedLoops: wrapped ? state.completedLoops + 1 : state.completedLoops,
      lastCancelReason: null,
    };
  }

  return {
    ...state,
    segmentElapsedSec: nextElapsed,
  };
}

/**
 * Zero-allocation spherical + target C2 smoothstep evaluation directly into caller vectors.
 * Returns interpolated vertical field-of-view (degrees).
 */
export function evaluateGuidedTourPoseInto(
  state: GuidedTourState,
  outPos: MutableVec3Like,
  outTarget: MutableVec3Like
): number {
  const stop = getGuidedTourStop(state.stopIndex);
  const dest = stop.camera;

  if (state.segment === 'hold') {
    const holdU = clamp(state.segmentElapsedSec / Math.max(0.1, stop.holdSec), 0, 1);
    const driftAz = Math.sin(holdU * Math.PI) * stop.driftAzimuthRad;

    const dx = dest.position[0] - dest.target[0];
    const dy = dest.position[1] - dest.target[1];
    const dz = dest.position[2] - dest.target[2];
    const r = Math.max(0.1, Math.hypot(dx, dy, dz));
    const theta = Math.atan2(dx, dz) + driftAz;
    const phi = Math.acos(clamp(dy / r, -0.98, 0.98));

    outTarget.x = dest.target[0];
    outTarget.y = dest.target[1];
    outTarget.z = dest.target[2];

    const sinPhi = Math.sin(phi);
    outPos.x = outTarget.x + r * sinPhi * Math.sin(theta);
    outPos.y = outTarget.y + r * Math.cos(phi);
    outPos.z = outTarget.z + r * sinPhi * Math.cos(theta);
    return dest.fov;
  }

  // Smooth spherical orbit + target glide with C2 quintic easing
  const u = clamp(state.segmentElapsedSec / Math.max(0.1, stop.glideSec), 0, 1);
  const ease = smoothstepC2(u);
  const orig = state.origin;

  outTarget.x = orig.target[0] + (dest.target[0] - orig.target[0]) * ease;
  outTarget.y = orig.target[1] + (dest.target[1] - orig.target[1]) * ease;
  outTarget.z = orig.target[2] + (dest.target[2] - orig.target[2]) * ease;

  const ox = orig.position[0] - orig.target[0];
  const oy = orig.position[1] - orig.target[1];
  const oz = orig.position[2] - orig.target[2];
  const r0 = Math.max(0.1, Math.hypot(ox, oy, oz));
  const theta0 = Math.atan2(ox, oz);
  const phi0 = Math.acos(clamp(oy / r0, -0.98, 0.98));

  const dx = dest.position[0] - dest.target[0];
  const dy = dest.position[1] - dest.target[1];
  const dz = dest.position[2] - dest.target[2];
  const r1 = Math.max(0.1, Math.hypot(dx, dy, dz));
  const theta1 = Math.atan2(dx, dz);
  const phi1 = Math.acos(clamp(dy / r1, -0.98, 0.98));

  const r = r0 + (r1 - r0) * ease;
  const theta = theta0 + shortestAngleDelta(theta0, theta1) * ease;
  const phi = clamp(phi0 + (phi1 - phi0) * ease, 0.25, 1.52);
  const sinPhi = Math.sin(phi);

  outPos.x = outTarget.x + r * sinPhi * Math.sin(theta);
  outPos.y = outTarget.y + r * Math.cos(phi);
  outPos.z = outTarget.z + r * sinPhi * Math.cos(theta);

  return orig.fov + (dest.fov - orig.fov) * ease;
}

/**
 * Convenience pure evaluator returning immutable tuples (ideal for unit tests & diagnostics).
 */
export function evaluateGuidedTourPose(state: GuidedTourState): EvaluatedTourPose {
  const stop = getGuidedTourStop(state.stopIndex);
  const pos = { x: 0, y: 0, z: 0 };
  const tgt = { x: 0, y: 0, z: 0 };
  const fov = evaluateGuidedTourPoseInto(state, pos, tgt);
  const dur = state.segment === 'glide' ? stop.glideSec : stop.holdSec;
  return {
    position: [pos.x, pos.y, pos.z],
    target: [tgt.x, tgt.y, tgt.z],
    fov,
    stopIndex: state.stopIndex,
    segment: state.segment,
    segmentProgress: clamp(state.segmentElapsedSec / Math.max(0.1, dur), 0, 1),
  };
}

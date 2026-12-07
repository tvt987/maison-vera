import * as THREE from 'three';
import {
  AtelierSoftboxPMREM,
  createArchitecturalWoodPbr,
  createBrushedMetalPbr,
  createItalianTravertinePbr,
  dampValue,
  dampVector3,
  HoverCalloutManager,
  StudioStageRuntime,
  type CalloutAnchor,
  type ProjectedCalloutPin,
  type TvtStageMetrics,
} from '../graphics';
import {
  createBrassEditionPlaqueTexture,
  createCalfskinSuedeTrayPbr,
  createLaserMonogramTexture,
  createMazzucchelliTortoisePbr,
  createSmokedHornPbr,
} from '../graphics/eyewearMaterialsPbr';
import {
  createAtelierNicheGlowMaterial,
  createAtelierSoftboxDiffuserMaterial,
  createOpticalCausticProjectionMaterial,
  createOpticalLensSpectralMaterial,
  createPolarizedGlareRigMaterial,
} from '../graphics/eyewearOpticsShaders';
import {
  createLivingOpticianActors,
  type LivingOpticianActorsRig,
} from '../graphics/livingOpticianActors';
import {
  ATELIER_PART_SPECS,
  computeLensOpticalSpectrum,
  formatSerialCode,
  getFrameMaterialSpec,
} from './atelierBespokeEngine';
import {
  createOpticianDirectorState,
  evaluateOpticianPoseTargets,
  selectOpticianPhase,
  stepOpticianDirector,
  type OpticianDirectorState,
  type OpticianPhaseId,
} from './atelierOpticianDirector';
import {
  cancelGuidedTour,
  createGuidedTourState,
  evaluateGuidedTourPoseInto,
  getGuidedTourStop,
  jumpGuidedTourStop,
  startGuidedTour,
  stepGuidedTour,
  type GuidedTourCancelReason,
  type GuidedTourState,
  type TourCameraPose,
} from './atelierGuidedTour';
import type {
  AtelierCameraMode,
  AtelierEditionConfig,
  AtelierLightingPreset,
  AtelierPartId,
} from '../types/atelierWorkbench';
import type { Locale } from '../types/commerce';

export interface VitrineStageCallbacks {
  readonly onPartHover?: (partId: AtelierPartId | null) => void;
  readonly onPartSelect?: (partId: AtelierPartId) => void;
  readonly onProjectedPins?: (pins: ProjectedCalloutPin[]) => void;
  readonly onMetricsUpdate?: (metrics: TvtStageMetrics) => void;
  readonly onOpticianPhaseChange?: (phase: OpticianPhaseId, autoCycle: boolean) => void;
  readonly onTourStateChange?: (state: GuidedTourState) => void;
  readonly onTourStopReached?: (stopIndex: number) => void;
  readonly onLightingSync?: (preset: AtelierLightingPreset) => void;
}

export interface VitrineCameraPresetSpec {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
  readonly defaultExploded: number;
  readonly polarizerRigActive: boolean;
  readonly forceEvening?: boolean;
}

export const VITRINE_CAMERA_PRESETS: Readonly<Record<AtelierCameraMode, VitrineCameraPresetSpec>> = {
  hero: {
    position: [0.95, 2.02, 6.65],
    target: [0.56, 1.12, -0.24],
    fov: 36,
    defaultExploded: 0.0,
    polarizerRigActive: false,
  },
  'macro-hinge': {
    position: [2.36, 1.56, 1.42],
    target: [1.26, 1.24, -0.18],
    fov: 27,
    defaultExploded: 0.0,
    polarizerRigActive: false,
  },
  exploded: {
    position: [2.32, 2.42, 5.65],
    target: [0.0, 1.18, 0.0],
    fov: 36,
    defaultExploded: 1.0,
    polarizerRigActive: false,
  },
  'polarization-rig': {
    position: [0.0, 1.38, 3.35],
    target: [0.0, 1.26, -1.65],
    fov: 32,
    defaultExploded: 0.0,
    polarizerRigActive: true,
  },
  'evening-spotlight': {
    position: [-1.92, 2.12, 4.85],
    target: [0.0, 0.92, -0.1],
    fov: 35,
    defaultExploded: 0.0,
    polarizerRigActive: false,
    forceEvening: true,
  },
  'temple-profile': {
    position: [4.35, 1.48, -0.45],
    target: [0.0, 1.12, -0.62],
    fov: 31,
    defaultExploded: 0.0,
    polarizerRigActive: false,
  },
};

interface LightingMoodParams {
  readonly bgHex: string;
  readonly fogHex: string;
  readonly envIntensity: number;
  readonly exposure: number;
  readonly keyHex: string;
  readonly keyIntensity: number;
  readonly keyPos: readonly [number, number, number];
  readonly rimHex: string;
  readonly rimIntensity: number;
  readonly fillSkyHex: string;
  readonly fillGroundHex: string;
  readonly fillIntensity: number;
  readonly nicheTopHex: string;
  readonly nicheMidHex: string;
  readonly nicheLowHex: string;
  readonly nicheIntensity: number;
  readonly eveningFactor: number;
}

const LIGHTING_PRESETS: Readonly<Record<AtelierLightingPreset, LightingMoodParams>> = {
  'milan-daylight': {
    bgHex: '#EAE2D5',
    fogHex: '#E8DFD1',
    envIntensity: 1.15,
    exposure: 1.08,
    keyHex: '#FFF6E8',
    keyIntensity: 2.95,
    keyPos: [3.6, 5.8, 4.2],
    rimHex: '#E0B97C',
    rimIntensity: 2.1,
    fillSkyHex: '#F3ECE1',
    fillGroundHex: '#59483B',
    fillIntensity: 1.05,
    nicheTopHex: '#FFF2DA',
    nicheMidHex: '#DDD4C6',
    nicheLowHex: '#A89C8B',
    nicheIntensity: 0.52,
    eveningFactor: 0.0,
  },
  'golden-atelier': {
    bgHex: '#D8C3A8',
    fogHex: '#D6BE9F',
    envIntensity: 1.08,
    exposure: 1.12,
    keyHex: '#FFC67D',
    keyIntensity: 3.35,
    keyPos: [5.2, 3.8, 3.2],
    rimHex: '#D97B43',
    rimIntensity: 2.55,
    fillSkyHex: '#F2D6B2',
    fillGroundHex: '#432D1F',
    fillIntensity: 0.92,
    nicheTopHex: '#FFBF72',
    nicheMidHex: '#C7A683',
    nicheLowHex: '#69513E',
    nicheIntensity: 0.72,
    eveningFactor: 0.32,
  },
  'evening-spotlight': {
    bgHex: '#0A0908',
    fogHex: '#0A0908',
    envIntensity: 0.72,
    exposure: 1.06,
    keyHex: '#FFE0AE',
    keyIntensity: 2.25,
    keyPos: [1.8, 5.4, 2.8],
    rimHex: '#D89E54',
    rimIntensity: 2.55,
    fillSkyHex: '#1D1815',
    fillGroundHex: '#070605',
    fillIntensity: 0.16,
    nicheTopHex: '#E8B268',
    nicheMidHex: '#241911',
    nicheLowHex: '#0D0A08',
    nicheIntensity: 0.58,
    eveningFactor: 1.0,
  },
};

/**
 * Generates an authentic Milanese Crown-Panto / Sculpted Navigator lens contour
 * (smooth organic architectural silhouette — zero harsh polygon cardboard corners!).
 */
function sampleCrownPantoContour(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  isLeftLens: boolean,
  segments = 64
): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Smooth squircle/superellipse base (n ~ 2.45 for luxury architectural softness)
    const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.82);
    const sy = Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.84);

    // Subtle flattened architectural crown browline across top
    let yMod = sy;
    if (sinT > 0.35) {
      const browFlat = Math.pow((sinT - 0.35) / 0.65, 1.5);
      yMod = sy - browFlat * 0.11;
    }
    // Gentle anatomical cheek taper toward lower inner nasal side
    const nasalDir = isLeftLens ? 1 : -1;
    let xMod = sx;
    if (sinT < -0.15) {
      const lowerFactor = Math.min(1, (-sinT - 0.15) / 0.85);
      xMod *= 1.0 - lowerFactor * 0.085;
      if (cosT * nasalDir > 0) {
        xMod -= nasalDir * lowerFactor * 0.06;
      }
    }

    pts.push(new THREE.Vector2(cx + xMod * rx, cy + yMod * ry));
  }
  return pts;
}

/**
 * Builds the continuous outer chassis silhouette wrapping both lenses, keyhole bridge,
 * and sculpted endpiece lugs for high-resolution beveled ExtrudeGeometry.
 */
function createFrontFrameExtrudeGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  // Sleek sculpted Milanese architectural crown-panto rim silhouette (refined luxury proportion)
  outer.moveTo(-1.37, 0.23);
  outer.bezierCurveTo(-1.40, 0.34, -1.24, 0.47, -0.95, 0.49);
  outer.bezierCurveTo(-0.62, 0.51, -0.34, 0.48, -0.18, 0.33);
  // Sculpted upper bridge saddle
  outer.bezierCurveTo(-0.08, 0.28, 0.08, 0.28, 0.18, 0.33);
  // Right browline & lug flare
  outer.bezierCurveTo(0.34, 0.48, 0.62, 0.51, 0.95, 0.49);
  outer.bezierCurveTo(1.24, 0.47, 1.40, 0.34, 1.37, 0.23);
  // Right outer lug step down to cheek
  outer.bezierCurveTo(1.34, 0.12, 1.27, 0.07, 1.25, -0.05);
  outer.bezierCurveTo(1.22, -0.32, 1.01, -0.48, 0.68, -0.48);
  outer.bezierCurveTo(0.37, -0.48, 0.21, -0.32, 0.17, -0.07);
  // Iconic Milanese sculpted keyhole bridge arch
  outer.bezierCurveTo(0.14, 0.06, 0.11, 0.16, 0.0, 0.16);
  outer.bezierCurveTo(-0.11, 0.16, -0.14, 0.06, -0.17, -0.07);
  // Left lower rim sweeping back to outer lug
  outer.bezierCurveTo(-0.21, -0.32, -0.37, -0.48, -0.68, -0.48);
  outer.bezierCurveTo(-1.01, -0.48, -1.22, -0.32, -1.25, -0.05);
  outer.bezierCurveTo(-1.27, 0.07, -1.34, 0.12, -1.37, 0.23);

  const leftHolePts = sampleCrownPantoContour(-0.69, 0.0, 0.492, 0.415, true, 64);
  const rightHolePts = sampleCrownPantoContour(0.69, 0.0, 0.492, 0.415, false, 64);

  const leftHole = new THREE.Path(leftHolePts);
  const rightHole = new THREE.Path(rightHolePts);
  outer.holes.push(leftHole, rightHole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 5,
    curveSegments: 36,
  });

  // Center along Z and apply authentic 6-deg anatomical wrap curvature + smooth planar UVs
  geo.translate(0, 0, -0.0475);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  const capMask = new Int8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.abs(z - 0.0725) < 0.002) capMask[i] = 1;
    else if (Math.abs(z + 0.0795) < 0.002) capMask[i] = -1;
    const wrapZ = -0.058 * x * x;
    pos.setZ(i, z + wrapZ);
    // Smooth planar UV projection prevents 90-deg bevel seam breaks & vertical comb aliasing!
    uv.setXY(i, x * 0.32 + 0.5, y * 0.32 + 0.5);
  }
  geo.computeVertexNormals();
  // Replace ear-clipped flat-cap normals with exact continuous analytical wrap normals
  const nrm = geo.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) {
    const side = capMask[i];
    if (side !== 0) {
      const nx = side * 0.116 * pos.getX(i);
      const nz = side;
      const invLen = 1.0 / Math.hypot(nx, nz);
      nrm.setXYZ(i, nx * invLen, 0, nz * invLen);
    }
  }
  nrm.needsUpdate = true;
  return geo;
}

/**
 * Builds the inner brushed-metal optical rim bezel rings surrounding both lenses.
 */
function createInnerMetalBezelGeometry(isLeft: boolean): THREE.ExtrudeGeometry {
  const cx = isLeft ? -0.69 : 0.69;
  const outerPts = sampleCrownPantoContour(cx, 0.0, 0.512, 0.435, isLeft, 56);
  const innerPts = sampleCrownPantoContour(cx, 0.0, 0.484, 0.408, isLeft, 56);

  const shape = new THREE.Shape(outerPts);
  shape.holes.push(new THREE.Path(innerPts));

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.106,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.011,
    bevelSegments: 3,
    curveSegments: 36,
  });
  geo.translate(0, 0, -0.053);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  const capMask = new Int8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.abs(z - 0.065) < 0.002) capMask[i] = 1;
    else if (Math.abs(z + 0.065) < 0.002) capMask[i] = -1;
    pos.setZ(i, z - 0.058 * x * x);
    uv.setXY(i, x * 0.35 + 0.5, y * 0.35 + 0.5);
  }
  geo.computeVertexNormals();
  const nrm = geo.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) {
    const side = capMask[i];
    if (side !== 0) {
      const nx = side * 0.116 * pos.getX(i);
      const nz = side;
      const invLen = 1.0 / Math.hypot(nx, nz);
      nrm.setXYZ(i, nx * invLen, 0, nz * invLen);
    }
  }
  nrm.needsUpdate = true;
  return geo;
}

/**
 * High-tessellation curved 6-base meniscus lens BufferGeometry matching the exact
 * Crown-Panto inner rim contour (~3,600 triangles per lens for silky specular highlights).
 */
function createCurvedMeniscusLensGeometry(isLeft: boolean): THREE.BufferGeometry {
  const cx = isLeft ? -0.69 : 0.69;
  const rx = 0.494;
  const ry = 0.418;
  const angularSegs = 60;
  const radialRings = 16;

  const rimPts = sampleCrownPantoContour(cx, 0.0, rx, ry, isLeft, angularSegs);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Center vertex (index 0)
  const centerWrapZ = -0.058 * cx * cx;
  const baseBow = 0.115;
  positions.push(cx, 0.0, centerWrapZ + baseBow);
  uvs.push(0.5, 0.5);

  for (let r = 1; r <= radialRings; r++) {
    const t = r / radialRings;
    const smoothBow = baseBow * (1.0 - t * t * 0.92);
    for (let a = 0; a < angularSegs; a++) {
      const rp = rimPts[a];
      const x = cx + (rp.x - cx) * t;
      const y = rp.y * t;
      const wrapZ = -0.058 * x * x;
      positions.push(x, y, wrapZ + smoothBow);
      uvs.push(0.5 + ((x - cx) / (rx * 2.0)), 0.5 + (y / (ry * 2.0)));
    }
  }

  // Center fan
  for (let a = 0; a < angularSegs; a++) {
    const next = (a + 1) % angularSegs;
    indices.push(0, 1 + a, 1 + next);
  }

  // Concentric quad rings
  for (let r = 1; r < radialRings; r++) {
    const ringStart = 1 + (r - 1) * angularSegs;
    const nextRingStart = 1 + r * angularSegs;
    for (let a = 0; a < angularSegs; a++) {
      const next = (a + 1) % angularSegs;
      const i0 = ringStart + a;
      const i1 = ringStart + next;
      const i2 = nextRingStart + a;
      const i3 = nextRingStart + next;
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom rounded-rectangle anatomical loft for sculpted temples (smooth taper + ear-drop paddle).
 */
function createSculptedTempleLoftGeometry(side: -1 | 1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 1.35, 0.21, -0.15),
    new THREE.Vector3(side * 1.40, 0.215, -0.58),
    new THREE.Vector3(side * 1.39, 0.20, -1.18),
    new THREE.Vector3(side * 1.34, 0.14, -1.68),
    new THREE.Vector3(side * 1.28, -0.08, -2.02),
    new THREE.Vector3(side * 1.23, -0.44, -2.26),
  ]);

  const stations = 48;
  const ringPts = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const frames = curve.computeFrenetFrames(stations, false);
  const upRef = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3();

  for (let i = 0; i <= stations; i++) {
    const u = i / stations;
    const center = curve.getPointAt(u);
    tangent.copy(frames.tangents[i]).normalize();
    rightVec.crossVectors(tangent, upRef);
    if (rightVec.lengthSq() < 1e-4) {
      rightVec.set(1, 0, 0);
    } else {
      rightVec.normalize();
    }
    upVec.crossVectors(rightVec, tangent).normalize();

    // Sculpted profile: sleek behind hinge -> slim mid-shaft -> weighted ergonomic ear paddle
    const paddleFlare = Math.exp(-Math.pow((u - 0.88) / 0.14, 2));
    const endCapTaper = u > 0.96 ? Math.max(0.18, 1.0 - ((u - 0.96) / 0.04) * 0.82) : 1.0;
    const halfThickX = (0.036 - u * 0.008 + paddleFlare * 0.012) * endCapTaper;
    const halfHeightY = (0.082 - Math.sin(u * Math.PI * 0.85) * 0.022 + paddleFlare * 0.045) * endCapTaper;

    for (let j = 0; j < ringPts; j++) {
      const ang = (j / ringPts) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Rounded-rectangle superellipse cross-section
      const lx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.58) * halfThickX;
      const ly = Math.sign(sa) * Math.pow(Math.abs(sa), 0.58) * halfHeightY;

      const px = center.x + rightVec.x * lx + upVec.x * ly;
      const py = center.y + rightVec.y * lx + upVec.y * ly;
      const pz = center.z + rightVec.z * lx + upVec.z * ly;

      positions.push(px, py, pz);
      uvs.push(u * 1.4, j / ringPts);
    }
  }

  for (let i = 0; i < stations; i++) {
    const r0 = i * ringPts;
    const r1 = (i + 1) * ringPts;
    for (let j = 0; j < ringPts; j++) {
      const jn = (j + 1) % ringPts;
      indices.push(r0 + j, r1 + j, r0 + jn);
      indices.push(r0 + jn, r1 + j, r1 + jn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Filigree Beta-Titanium internal core-wire running along the temple centerline.
 */
function createCoreWireGeometry(side: -1 | 1): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 1.35, 0.21, -0.18),
    new THREE.Vector3(side * 1.40, 0.215, -0.60),
    new THREE.Vector3(side * 1.39, 0.20, -1.18),
    new THREE.Vector3(side * 1.34, 0.14, -1.66),
    new THREE.Vector3(side * 1.28, -0.08, -2.00),
    new THREE.Vector3(side * 1.24, -0.36, -2.18),
  ]);
  return new THREE.TubeGeometry(curve, 44, 0.014, 10, false);
}

/**
 * Rounded-rectangle beveled presentation tray shape for Milanese stitched calfskin tray.
 */
function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Arched Milanese architectural salon backdrop wall with vaulted central gallery niche.
 */
function createMilaneseArchWallGeometry(): THREE.ExtrudeGeometry {
  const wall = new THREE.Shape();
  wall.moveTo(-7.2, -2.0);
  wall.lineTo(7.2, -2.0);
  wall.lineTo(7.2, 5.4);
  wall.lineTo(-7.2, 5.4);
  wall.closePath();

  // Vaulted semicircular central gallery niche opening
  const archW = 2.65;
  const archSpringY = 1.95;
  const hole = new THREE.Path();
  hole.moveTo(-archW, -0.35);
  hole.lineTo(archW, -0.35);
  hole.lineTo(archW, archSpringY);
  hole.absarc(0, archSpringY, archW, 0, Math.PI, false);
  hole.lineTo(-archW, -0.35);
  wall.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(wall, {
    depth: 0.55,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 48,
  });
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.38, uv.getY(i) * 0.38);
  }
  return geo;
}

/**
 * Brushed-brass architectural arch trim molding framing the Milanese niche.
 */
function createBrassArchMoldingGeometry(): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const r = 2.66;
  const springY = 1.95;
  pts.push(new THREE.Vector3(-r, -0.32, 0));
  pts.push(new THREE.Vector3(-r, springY, 0));
  for (let i = 1; i <= 32; i++) {
    const ang = Math.PI - (i / 32) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(ang) * r, springY + Math.sin(ang) * r, 0));
  }
  pts.push(new THREE.Vector3(r, -0.32, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 64, 0.042, 12, false);
}

/**
 * Complete AAA Milanese Haute-Eyewear Flagship Vitrine 3D Engine.
 */
export class AtelierVitrine3DEngine {
  public readonly runtime: StudioStageRuntime;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly pmrem: AtelierSoftboxPMREM;
  private readonly callbacks: VitrineStageCallbacks;
  private readonly calloutManager = new HoverCalloutManager();

  // Lighting rig (zero PointLights — fast directional + hemisphere gallery setup)
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly nicheFillLight: THREE.DirectionalLight;
  private readonly spotAccentLight: THREE.SpotLight;
  private readonly sceneFog: THREE.FogExp2;

  // Custom GLSL Shader Materials (5 distinct custom shaders; >= 4 visible at all times!)
  private readonly leftLensMat: THREE.ShaderMaterial;
  private readonly rightLensMat: THREE.ShaderMaterial;
  private readonly nicheGlowMat: THREE.ShaderMaterial;
  private readonly diffuserMat: THREE.ShaderMaterial;
  private readonly causticMat: THREE.ShaderMaterial;
  private readonly polarizerRigMat: THREE.ShaderMaterial;

  // Dynamic PBR Materials for swapping bespoke materials live
  private readonly frameChassisMat: THREE.MeshStandardMaterial;
  private readonly innerBezelMat: THREE.MeshStandardMaterial;
  private readonly hingeMetalMat: THREE.MeshStandardMaterial;
  private readonly screwMetalMat: THREE.MeshStandardMaterial;
  private readonly templeMat: THREE.MeshStandardMaterial;
  private readonly coreWireMat: THREE.MeshStandardMaterial;
  private readonly monogramPlateMat: THREE.MeshStandardMaterial;
  private readonly plaqueMat: THREE.MeshStandardMaterial;
  private readonly leaderLineMat: THREE.MeshBasicMaterial;

  // Procedural PBR stacks
  private readonly titaniumPbr: ReturnType<typeof createBrushedMetalPbr>;
  private readonly goldPbr: ReturnType<typeof createBrushedMetalPbr>;
  private readonly tortoisePbr: ReturnType<typeof createMazzucchelliTortoisePbr>;
  private readonly hornPbr: ReturnType<typeof createSmokedHornPbr>;
  private monogramTex: THREE.CanvasTexture | null = null;
  private plaqueTex: THREE.CanvasTexture | null = null;

  // Eyewear Hierarchical Sub-Assemblies (for smooth Exploded Engineering View & 3D Raycast)
  private readonly eyewearRoot = new THREE.Group();
  private readonly frontGroup = new THREE.Group();
  private readonly leftLensGroup = new THREE.Group();
  private readonly rightLensGroup = new THREE.Group();
  private readonly noseBridgeGroup = new THREE.Group();
  private readonly leftHingeGroup = new THREE.Group();
  private readonly rightHingeGroup = new THREE.Group();
  private readonly leftScrewGroup = new THREE.Group();
  private readonly rightScrewGroup = new THREE.Group();
  private readonly leftTempleGroup = new THREE.Group();
  private readonly rightTempleGroup = new THREE.Group();
  private readonly leftCoreWireGroup = new THREE.Group();
  private readonly rightCoreWireGroup = new THREE.Group();
  private readonly leaderLinesGroup = new THREE.Group();
  private readonly polarizerRigGroup = new THREE.Group();

  // Raycast targets & hover callout anchors
  private readonly pickableMeshes: THREE.Object3D[] = [];
  private readonly partAnchors: Record<AtelierPartId, THREE.Object3D> = {} as Record<
    AtelierPartId,
    THREE.Object3D
  >;

  // Interactive camera & animation state (exponentially damped — zero jitter!)
  private activeCameraMode: AtelierCameraMode = 'hero';
  private activeLighting: AtelierLightingPreset = 'milan-daylight';
  private targetCamPos = new THREE.Vector3(...VITRINE_CAMERA_PRESETS.hero.position);
  private targetLookAt = new THREE.Vector3(...VITRINE_CAMERA_PRESETS.hero.target);
  private currentLookAt = new THREE.Vector3(...VITRINE_CAMERA_PRESETS.hero.target);
  private targetFov = VITRINE_CAMERA_PRESETS.hero.fov;
  private userOrbitAzimuth = 0;
  private userOrbitElevation = 0;
  private userZoomScale = 1.0;

  private targetExploded = 0;
  private currentExploded = 0;
  private targetPolarizerRig = 0;
  private currentPolarizerRig = 0;
  private targetEvening = 0;
  private currentEvening = 0;

  private hoveredPart: AtelierPartId | null = null;
  private selectedPart: AtelierPartId = 'frame-front';
  private locale: Locale = 'en';
  private lastMonogramKey = '';
  private lastPlaqueKey = '';

  // Wave 18 Living World: Parisian Master Optician & Activity Director
  private readonly livingOptician: LivingOpticianActorsRig;
  private opticianDirector: OpticianDirectorState = createOpticianDirectorState('pd-fitting', true);
  // Wave 19F: 4-Stop Guided Cinematic Camera Tour (C2 Smoothstep)
  private tourState: GuidedTourState = createGuidedTourState({
    position: VITRINE_CAMERA_PRESETS.hero.position,
    target: VITRINE_CAMERA_PRESETS.hero.target,
    fov: VITRINE_CAMERA_PRESETS.hero.fov,
  });
  private currentPdMm = 64;
  private baseGlareCutRatio = 0.994;
  private baseLensOpacity = 0.78;
  private smoothPhotochromicBoost = 0;
  private readonly baseLensTopColor = new THREE.Color('#B86A2A');
  private readonly baseLensBottomColor = new THREE.Color('#7D4114');
  private readonly baseLensArColor = new THREE.Color('#F2C078');
  private readonly uvDarkTopColor = new THREE.Color('#191722');
  private readonly uvDarkBottomColor = new THREE.Color('#100F18');
  private readonly uvArGlowColor = new THREE.Color('#C29BFF');
  private readonly scratchLensTop = new THREE.Color();
  private readonly scratchLensBottom = new THREE.Color();
  private readonly scratchLensAr = new THREE.Color();

  // Pointer orbit / pick state
  private isDragging = false;
  private dragMovedPx = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pinThrottleCounter = 0;
  private lastEmittedPinKey = '';
  private lastEmittedMetricsKey = '';

  public constructor(
    container: HTMLElement,
    initialConfig: AtelierEditionConfig,
    callbacks: VitrineStageCallbacks = {}
  ) {
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(LIGHTING_PRESETS['milan-daylight'].bgHex);
    this.sceneFog = new THREE.FogExp2(LIGHTING_PRESETS['milan-daylight'].fogHex, 0.042);
    this.scene.fog = this.sceneFog;

    this.camera = new THREE.PerspectiveCamera(VITRINE_CAMERA_PRESETS.hero.fov, 16 / 9, 0.08, 48);
    this.camera.position.copy(this.targetCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.runtime = new StudioStageRuntime({
      container,
      scene: this.scene,
      camera: this.camera,
      hasRaycast: true,
      enablePostBloomOnHighGpu: true,
      bloomOptions: { strength: 0.22, radius: 0.42, threshold: 1.08, resolutionScale: 0.5 },
      swiftshaderMinFrameIntervalMs: 175,
      swiftshaderMaxDpr: 0.85,
      preserveDrawingBuffer: false,
    });

    const reg = this.runtime.registry;

    // 1. Cached Procedural Atelier Softbox PMREM IBL (sceneHasEnvironment === true)
    this.pmrem = reg.track(new AtelierSoftboxPMREM(this.runtime.renderer));
    this.pmrem.applyToScene(this.scene, 1.15);

    // 2. Procedural PBR Texture Foundry Stacks (tracked in registry -> 20+ PBR textures!)
    const travertinePbr = createItalianTravertinePbr({
      size: 512,
      seed: 109,
      repeatX: 2,
      repeatY: 2,
      normalStrength: 0.55,
      registry: reg,
    });
    const flutedBronzePbr = createBrushedMetalPbr({
      size: 256,
      preset: 'fluted-bronze',
      flutedRibs: 16,
      normalStrength: 0.55,
      registry: reg,
    });
    const walnutPbr = createArchitecturalWoodPbr({
      size: 512,
      preset: 'walnut-slat',
      planks: 8,
      repeatX: 3,
      repeatY: 3,
      registry: reg,
    });
    const calfskinPbr = createCalfskinSuedeTrayPbr(reg);

    this.titaniumPbr = createBrushedMetalPbr({
      size: 256,
      preset: 'brushed-titanium',
      flutedRibs: 0,
      repeatX: 1,
      repeatY: 1,
      normalStrength: 0.45,
      registry: reg,
    });
    this.goldPbr = createBrushedMetalPbr({
      size: 256,
      preset: 'champagne-gold',
      flutedRibs: 0,
      repeatX: 1,
      repeatY: 1,
      normalStrength: 0.45,
      registry: reg,
    });
    this.tortoisePbr = createMazzucchelliTortoisePbr(reg);
    this.hornPbr = createSmokedHornPbr(reg);

    // 3. Instantiate 5 Custom GLSL Shaders (>= 4 visible at all times)
    this.leftLensMat = reg.track(createOpticalLensSpectralMaterial());
    this.rightLensMat = reg.track(createOpticalLensSpectralMaterial());
    this.nicheGlowMat = reg.track(createAtelierNicheGlowMaterial());
    this.diffuserMat = reg.track(createAtelierSoftboxDiffuserMaterial());
    this.causticMat = reg.track(createOpticalCausticProjectionMaterial());
    this.polarizerRigMat = reg.track(createPolarizedGlareRigMaterial());

    // 4. Instantiate Swappable Eyewear PBR Materials (silky MeshStandardMaterial — zero SwiftShader clearcoat aliasing!)
    this.frameChassisMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D5D3CC'),
        map: this.titaniumPbr.map,
        normalMap: this.titaniumPbr.normalMap,
        normalScale: new THREE.Vector2(0.16, 0.16),
        roughnessMap: this.titaniumPbr.roughnessMap,
        metalnessMap: this.titaniumPbr.metalnessMap,
        metalness: 0.92,
        roughness: 0.25,
      })
    );
    this.innerBezelMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#DFC082'),
        map: this.goldPbr.map,
        normalMap: this.goldPbr.normalMap,
        normalScale: new THREE.Vector2(0.16, 0.16),
        roughnessMap: this.goldPbr.roughnessMap,
        metalnessMap: this.goldPbr.metalnessMap,
        metalness: 0.94,
        roughness: 0.22,
      })
    );
    this.hingeMetalMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#DCD8CF'),
        map: this.titaniumPbr.map,
        normalMap: this.titaniumPbr.normalMap,
        normalScale: new THREE.Vector2(0.16, 0.16),
        roughnessMap: this.titaniumPbr.roughnessMap,
        metalness: 0.94,
        roughness: 0.22,
      })
    );
    this.screwMetalMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#E3C37D'),
        metalness: 0.96,
        roughness: 0.18,
      })
    );
    this.templeMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D5D3CC'),
        map: this.titaniumPbr.map,
        normalMap: this.titaniumPbr.normalMap,
        normalScale: new THREE.Vector2(0.16, 0.16),
        roughnessMap: this.titaniumPbr.roughnessMap,
        metalnessMap: this.titaniumPbr.metalnessMap,
        metalness: 0.92,
        roughness: 0.25,
      })
    );
    this.coreWireMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#E4C27C'),
        map: this.goldPbr.map,
        normalMap: this.goldPbr.normalMap,
        metalness: 0.97,
        roughness: 0.17,
      })
    );
    this.monogramPlateMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.55,
        roughness: 0.32,
      })
    );
    this.plaqueMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.85,
        roughness: 0.26,
      })
    );
    this.leaderLineMat = reg.track(
      new THREE.MeshBasicMaterial({
        color: 0xd9b36c,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );

    // 5. Architectural Lighting Rig (Shadows enabled & clamped <= 1024 discrete / 512 SwiftShader!)
    const shadowSize = Math.min(1024, this.runtime.tierProfile.shadowMapSize);
    this.keyLight = new THREE.DirectionalLight('#FFF6E8', 2.95);
    this.keyLight.position.set(3.6, 5.8, 4.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 16.0;
    this.keyLight.shadow.camera.left = -4.2;
    this.keyLight.shadow.camera.right = 4.2;
    this.keyLight.shadow.camera.top = 4.2;
    this.keyLight.shadow.camera.bottom = -3.2;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#E0B97C', 2.1);
    this.rimLight.position.set(-4.2, 3.2, -2.4);
    this.scene.add(this.rimLight);

    this.hemiLight = new THREE.HemisphereLight('#F3ECE1', '#59483B', 1.05);
    this.scene.add(this.hemiLight);

    this.nicheFillLight = new THREE.DirectionalLight('#FFCF94', 0.95);
    this.nicheFillLight.position.set(0, 3.25, -2.55);
    if (this.runtime.renderTier === 'high-gpu') {
      this.scene.add(this.nicheFillLight);
    }

    this.spotAccentLight = new THREE.SpotLight('#FFE4B8', 3.4, 14, Math.PI / 4.8, 0.55, 1.3);
    this.spotAccentLight.position.set(0.3, 4.8, 2.2);
    this.spotAccentLight.target.position.set(0, 1.0, 0);
    if (this.runtime.renderTier === 'high-gpu') {
      this.scene.add(this.spotAccentLight);
      this.scene.add(this.spotAccentLight.target);
    }

    // 6. Build Architectural Milanese Flagship Vitrine Stage
    this.buildMilaneseVitrineArchitecture(travertinePbr, flutedBronzePbr, walnutPbr, calfskinPbr);

    // 7. Build Precision Multi-Part Sculpted Haute-Eyewear Optical Masterpiece
    this.buildSculptedEyewearAssembly();

    // 7b. Mount Wave 18 Living Parisian Master Optician, Precision Caliper/UV Wand, Velvet Tray & Optical Halos
    this.livingOptician = createLivingOpticianActors({
      registry: reg,
      goldMap: this.goldPbr.map,
    });
    this.scene.add(this.livingOptician.root);

    // 8. Sync initial config, lighting & materials
    this.updateConfig(initialConfig);
    this.setLightingPreset('milan-daylight');
    this.attachPointerControls();

    // 9. Pre-compile shaders once & start Zero-Allocation Animation Loop
    this.runtime.renderer.compile(this.scene, this.camera);
    this.runtime.start((dt, elapsedSec) => this.stepFrame(dt, elapsedSec));
    this.runtime.renderSingleFrame(0.016);
  }

  private buildMilaneseVitrineArchitecture(
    travertinePbr: ReturnType<typeof createItalianTravertinePbr>,
    flutedBronzePbr: ReturnType<typeof createBrushedMetalPbr>,
    walnutPbr: ReturnType<typeof createArchitecturalWoodPbr>,
    calfskinPbr: ReturnType<typeof createCalfskinSuedeTrayPbr>
  ): void {
    const reg = this.runtime.registry;
    const vitrineGroup = new THREE.Group();
    vitrineGroup.name = 'milanese-vitrine-architecture';

    const travertineMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#EAE1D3'),
        map: travertinePbr.map,
        normalMap: travertinePbr.normalMap,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughnessMap: travertinePbr.roughnessMap,
        roughness: 0.62,
        metalness: 0.04,
      })
    );
    const bronzeMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#B5905B'),
        map: flutedBronzePbr.map,
        normalMap: flutedBronzePbr.normalMap,
        normalScale: new THREE.Vector2(0.24, 0.24),
        roughnessMap: flutedBronzePbr.roughnessMap,
        metalnessMap: flutedBronzePbr.metalnessMap,
        metalness: 0.88,
        roughness: 0.30,
      })
    );
    const brassTrimMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D4B16E'),
        map: this.goldPbr.map,
        normalMap: this.goldPbr.normalMap,
        normalScale: new THREE.Vector2(0.18, 0.18),
        metalness: 0.94,
        roughness: 0.24,
      })
    );
    const walnutMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#473427'),
        map: walnutPbr.map,
        normalMap: walnutPbr.normalMap,
        roughnessMap: walnutPbr.roughnessMap,
        roughness: 0.48,
        metalness: 0.08,
      })
    );
    const calfskinMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFFFFF'),
        map: calfskinPbr.map,
        normalMap: calfskinPbr.normalMap,
        roughnessMap: calfskinPbr.roughnessMap,
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const darkSuedeMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#281216'),
        roughness: 0.92,
        metalness: 0.02,
      })
    );

    // A. Showroom Gallery Floor / Smoked Walnut Credenza Deck (Seamless horizon)
    const floorGeo = reg.track(new THREE.CylinderGeometry(16, 16, 0.2, 32));
    const floorMesh = new THREE.Mesh(floorGeo, walnutMat);
    floorMesh.position.set(0, -1.78, -0.5);
    vitrineGroup.add(floorMesh);

    // B. Fluted Italian Travertine Pedestal (Multi-tier sculpted plinth + 32 instanced flutes!)
    const basePlinthGeo = reg.track(new THREE.CylinderGeometry(1.92, 2.08, 0.24, 48));
    const basePlinth = new THREE.Mesh(basePlinthGeo, travertineMat);
    basePlinth.position.set(0, -1.56, -0.45);
    vitrineGroup.add(basePlinth);

    const lowerBrassCollarGeo = reg.track(new THREE.TorusGeometry(1.88, 0.028, 14, 64));
    lowerBrassCollarGeo.rotateX(Math.PI / 2);
    const lowerBrassCollar = new THREE.Mesh(lowerBrassCollarGeo, brassTrimMat);
    lowerBrassCollar.position.set(0, -1.43, -0.45);
    vitrineGroup.add(lowerBrassCollar);

    const drumCoreGeo = reg.track(new THREE.CylinderGeometry(1.56, 1.62, 1.38, 48));
    const drumCore = new THREE.Mesh(drumCoreGeo, travertineMat);
    drumCore.position.set(0, -0.74, -0.45);
    vitrineGroup.add(drumCore);

    // 32 Sculpted Vertical Fluted Travertine Ribs around the Pedestal (1 draw call via InstancedMesh!)
    const fluteCount = 32;
    const fluteGeo = reg.track(new THREE.CylinderGeometry(0.115, 0.12, 1.36, 14));
    const flutesInstanced = new THREE.InstancedMesh(fluteGeo, travertineMat, fluteCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < fluteCount; i++) {
      const ang = (i / fluteCount) * Math.PI * 2;
      const r = 1.57;
      dummy.position.set(Math.cos(ang) * r, -0.74, -0.45 + Math.sin(ang) * r);
      dummy.rotation.set(0, -ang, 0);
      dummy.updateMatrix();
      flutesInstanced.setMatrixAt(i, dummy.matrix);
    }
    flutesInstanced.instanceMatrix.needsUpdate = true;
    vitrineGroup.add(flutesInstanced);

    // Honed Beveled Travertine Pedestal Cap + Brushed Brass Reveal Channel
    const capProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.72, 0.0),
      new THREE.Vector2(1.84, 0.05),
      new THREE.Vector2(1.86, 0.14),
      new THREE.Vector2(1.80, 0.20),
      new THREE.Vector2(0.0, 0.20),
    ];
    const capGeo = reg.track(new THREE.LatheGeometry(capProfile, 56));
    const cPos = capGeo.getAttribute('position');
    const cUv = capGeo.getAttribute('uv');
    for (let i = 0; i < cPos.count; i++) {
      cUv.setXY(i, cPos.getX(i) * 0.32 + 0.5, cPos.getZ(i) * 0.32 + 0.5);
    }
    const capMesh = new THREE.Mesh(capGeo, travertineMat);
    capMesh.position.set(0, -0.06, -0.45);
    capMesh.castShadow = true;
    capMesh.receiveShadow = true;
    vitrineGroup.add(capMesh);

    const upperBrassCollarGeo = reg.track(new THREE.TorusGeometry(1.81, 0.024, 14, 64));
    upperBrassCollarGeo.rotateX(Math.PI / 2);
    const upperBrassCollar = new THREE.Mesh(upperBrassCollarGeo, brassTrimMat);
    upperBrassCollar.position.set(0, 0.135, -0.45);
    vitrineGroup.add(upperBrassCollar);

    // C. Dark Burgundy Stitched Calfskin & Suede Presentation Tray
    const trayShape = createRoundedRectShape(3.32, 2.38, 0.2);
    const trayGeo = reg.track(
      new THREE.ExtrudeGeometry(trayShape, {
        depth: 0.13,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.028,
        bevelSegments: 5,
        curveSegments: 24,
      })
    );
    trayGeo.rotateX(-Math.PI / 2);
    // Normalize top UVs to [0..1] so perimeter saddle stitching sits symmetrically around the tray!
    const tPos = trayGeo.getAttribute('position');
    const tUv = trayGeo.getAttribute('uv');
    for (let i = 0; i < tPos.count; i++) {
      const px = tPos.getX(i);
      const pz = tPos.getZ(i);
      tUv.setXY(i, (px + 1.69) / 3.38, (pz + 1.22) / 2.44);
    }
    const trayMesh = new THREE.Mesh(trayGeo, calfskinMat);
    trayMesh.position.set(0, 0.15, -0.46);
    trayMesh.castShadow = true;
    trayMesh.receiveShadow = true;
    vitrineGroup.add(trayMesh);

    // Brushed-brass perimeter inlay rail framing the leather tray
    const trayRimOuter = createRoundedRectShape(3.4, 2.46, 0.22);
    const trayRimHole = createRoundedRectShape(3.31, 2.37, 0.19);
    trayRimOuter.holes.push(trayRimHole);
    const trayRimGeo = reg.track(
      new THREE.ExtrudeGeometry(trayRimOuter, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 3,
      })
    );
    trayRimGeo.rotateX(-Math.PI / 2);
    const trayRimMesh = new THREE.Mesh(trayRimGeo, brassTrimMat);
    trayRimMesh.position.set(0, 0.17, -0.46);
    vitrineGroup.add(trayRimMesh);

    // Sculpted Suede & Brass Presentation Cradle Pedestal Bars supporting the eyewear gracefully
    const cradleBaseGeo = reg.track(new THREE.CylinderGeometry(0.42, 0.52, 0.16, 32));
    const cradleBase = new THREE.Mesh(cradleBaseGeo, darkSuedeMat);
    cradleBase.position.set(0, 0.36, -0.32);
    cradleBase.receiveShadow = true;
    cradleBase.castShadow = true;
    vitrineGroup.add(cradleBase);

    const cradleStemGeo = reg.track(new THREE.CylinderGeometry(0.055, 0.085, 0.62, 24));
    const cradleStem = new THREE.Mesh(cradleStemGeo, brassTrimMat);
    cradleStem.position.set(0, 0.72, -0.32);
    cradleStem.castShadow = true;
    vitrineGroup.add(cradleStem);

    // Curved suede nose-saddle cushion atop the brass riser
    const saddleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.0, -0.22),
      new THREE.Vector3(0.0, 1.08, -0.26),
      new THREE.Vector3(0.22, 1.0, -0.22),
    ]);
    const saddleGeo = reg.track(new THREE.TubeGeometry(saddleCurve, 24, 0.048, 12, false));
    const saddleMesh = new THREE.Mesh(saddleGeo, darkSuedeMat);
    vitrineGroup.add(saddleMesh);

    // Dual-Lens Refractive Caustic Projection Plane resting cleanly over the calfskin tray
    const causticGeo = reg.track(new THREE.PlaneGeometry(2.55, 1.35));
    causticGeo.rotateX(-Math.PI / 2);
    const causticMesh = new THREE.Mesh(causticGeo, this.causticMat);
    causticMesh.position.set(0, 0.325, 0.04);
    vitrineGroup.add(causticMesh);

    // Angled Solid-Brass Museum Vitrine Edition Plaque at front of tray
    const plaqueStandGeo = reg.track(new THREE.BoxGeometry(1.16, 0.34, 0.055));
    const plaqueStand = new THREE.Mesh(plaqueStandGeo, brassTrimMat);
    plaqueStand.position.set(0.0, 0.42, 0.56);
    plaqueStand.rotation.x = -0.58;
    plaqueStand.castShadow = true;
    vitrineGroup.add(plaqueStand);

    const plaqueFaceGeo = reg.track(new THREE.PlaneGeometry(1.12, 0.31));
    const plaqueFace = new THREE.Mesh(plaqueFaceGeo, this.plaqueMat);
    plaqueFace.position.set(0.0, 0.42 + Math.sin(0.58) * 0.031, 0.56 + Math.cos(0.58) * 0.031);
    plaqueFace.rotation.x = -0.58;
    vitrineGroup.add(plaqueFace);

    // D. Arched Milanese Via Montenapoleone Salon Alcove Backdrop
    const archWallGeo = reg.track(createMilaneseArchWallGeometry());
    const archWall = new THREE.Mesh(archWallGeo, travertineMat);
    archWall.position.set(0, 0, -3.55);
    vitrineGroup.add(archWall);

    const brassArchGeo = reg.track(createBrassArchMoldingGeometry());
    const brassArch = new THREE.Mesh(brassArchGeo, brassTrimMat);
    brassArch.position.set(0, 0, -3.0);
    vitrineGroup.add(brassArch);

    // Curved Recessed Gallery Niche Shell with Warm 3000K Cove Glow GLSL Shader!
    const nicheBackGeo = reg.track(new THREE.PlaneGeometry(5.6, 5.4, 4, 4));
    const nicheBack = new THREE.Mesh(nicheBackGeo, this.nicheGlowMat);
    nicheBack.position.set(0, 2.2, -3.95);
    vitrineGroup.add(nicheBack);

    // Retractable Optical Polarization Test Rig Calibration Panel inside the Niche
    // Retracts flush to a slim brass gallery plinth strip when inactive -> pure architectural travertine niche!
    const rigFrameGeo = reg.track(new THREE.BoxGeometry(3.25, 1.92, 0.08));
    const rigFrame = new THREE.Mesh(rigFrameGeo, bronzeMat);
    rigFrame.position.set(0, 0, -0.04);
    this.polarizerRigGroup.add(rigFrame);

    const rigScreenGeo = reg.track(new THREE.PlaneGeometry(3.08, 1.76));
    const rigScreen = new THREE.Mesh(rigScreenGeo, this.polarizerRigMat);
    rigScreen.position.set(0, 0, 0.02);
    this.polarizerRigGroup.add(rigScreen);

    this.polarizerRigGroup.position.set(0, -0.22, -3.7);
    this.polarizerRigGroup.scale.set(0.55, 0.06, 1);
    this.polarizerRigGroup.visible = false;
    vitrineGroup.add(this.polarizerRigGroup);

    // 16 Flanking Vertical Fluted Bronze Architectural Pilasters (1 draw call via InstancedMesh!)
    const pilasterGeo = reg.track(new THREE.CylinderGeometry(0.065, 0.065, 6.2, 12));
    const pilasters = new THREE.InstancedMesh(pilasterGeo, bronzeMat, 16);
    for (let i = 0; i < 8; i++) {
      const offset = 3.15 + i * 0.38;
      dummy.position.set(-offset, 1.65, -2.92);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pilasters.setMatrixAt(i, dummy.matrix);

      dummy.position.set(offset, 1.65, -2.92);
      dummy.updateMatrix();
      pilasters.setMatrixAt(8 + i, dummy.matrix);
    }
    pilasters.instanceMatrix.needsUpdate = true;
    vitrineGroup.add(pilasters);

    // Overhead Museum Softbox Light Canopy Frame (gives crisp architectural ceiling reflection)
    const canopyFrameGeo = reg.track(new THREE.BoxGeometry(5.8, 0.14, 2.2));
    const canopyFrame = new THREE.Mesh(canopyFrameGeo, bronzeMat);
    canopyFrame.position.set(0, 4.9, -0.3);
    vitrineGroup.add(canopyFrame);

    const diffuserGeo = reg.track(new THREE.PlaneGeometry(5.2, 1.55));
    diffuserGeo.rotateX(Math.PI / 2);
    const diffuser = new THREE.Mesh(diffuserGeo, this.diffuserMat);
    diffuser.position.set(0, 4.82, -0.3);
    vitrineGroup.add(diffuser);

    this.scene.add(vitrineGroup);
  }

  private registerPart(obj: THREE.Object3D, partId: AtelierPartId): void {
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.userData.partId = partId;
        this.pickableMeshes.push(child);
      }
    });
  }

  private buildSculptedEyewearAssembly(): void {
    const reg = this.runtime.registry;

    // Position the Haute-Eyewear Optical Piece proudly atop the suede presentation cradle
    this.eyewearRoot.name = 'maison-vera-haute-eyewear';
    this.eyewearRoot.position.set(0, 1.24, 0.08);
    this.eyewearRoot.rotation.set(-0.08, 0.0, 0.0);

    // 1. Sculpted Beveled Front Chassis + Inner Metal Rim Liner + Brow Bar + Endpiece Rivets
    const frameGeo = reg.track(createFrontFrameExtrudeGeometry());
    const frameMesh = new THREE.Mesh(frameGeo, this.frameChassisMat);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    this.frontGroup.add(frameMesh);

    const leftBezelGeo = reg.track(createInnerMetalBezelGeometry(true));
    const rightBezelGeo = reg.track(createInnerMetalBezelGeometry(false));
    const leftBezel = new THREE.Mesh(leftBezelGeo, this.innerBezelMat);
    const rightBezel = new THREE.Mesh(rightBezelGeo, this.innerBezelMat);
    this.frontGroup.add(leftBezel, rightBezel);

    // Architectural top double-brow bar seated cleanly into both brow shoulders
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 0.435, -0.022),
      new THREE.Vector3(-0.26, 0.455, 0.0),
      new THREE.Vector3(0.0, 0.462, 0.004),
      new THREE.Vector3(0.26, 0.455, 0.0),
      new THREE.Vector3(0.52, 0.435, -0.022),
    ]);
    const browGeo = reg.track(new THREE.TubeGeometry(browCurve, 28, 0.022, 12, false));
    const browBar = new THREE.Mesh(browGeo, this.innerBezelMat);
    browBar.castShadow = true;
    this.frontGroup.add(browBar);

    // 4 Machined Diamond-Bevel Front Endpiece Rivet Pins
    const rivetGeo = reg.track(new THREE.CylinderGeometry(0.024, 0.02, 0.032, 12));
    rivetGeo.rotateX(Math.PI / 2);
    const rivetPositions: readonly [number, number][] = [
      [-1.27, 0.25],
      [-1.27, 0.17],
      [1.27, 0.25],
      [1.27, 0.17],
    ];
    for (const [rx, ry] of rivetPositions) {
      const rMesh = new THREE.Mesh(rivetGeo, this.screwMetalMat);
      rMesh.position.set(rx, ry, -0.058 * rx * rx + 0.078);
      this.frontGroup.add(rMesh);
    }

    this.registerPart(this.frontGroup, 'frame-front');
    this.eyewearRoot.add(this.frontGroup);

    // 2. Curved 6-Base Meniscus Optical Lenses (Left & Right — OpticalLensSpectralGLSL!)
    const leftLensGeo = reg.track(createCurvedMeniscusLensGeometry(true));
    const leftLensMesh = new THREE.Mesh(leftLensGeo, this.leftLensMat);
    this.leftLensGroup.add(leftLensMesh);
    this.registerPart(this.leftLensGroup, 'lens-left');
    this.eyewearRoot.add(this.leftLensGroup);

    const rightLensGeo = reg.track(createCurvedMeniscusLensGeometry(false));
    const rightLensMesh = new THREE.Mesh(rightLensGeo, this.rightLensMat);
    this.rightLensGroup.add(rightLensMesh);
    this.registerPart(this.rightLensGroup, 'lens-right');
    this.eyewearRoot.add(this.rightLensGroup);

    // 3. Sculpted Arch Nose Bridge & Gooseneck Titanium Aero Nosepads
    const archBridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 0.17, 0.04),
      new THREE.Vector3(-0.11, 0.22, 0.068),
      new THREE.Vector3(0.0, 0.235, 0.075),
      new THREE.Vector3(0.11, 0.22, 0.068),
      new THREE.Vector3(0.22, 0.17, 0.04),
    ]);
    const archBridgeGeo = reg.track(new THREE.TubeGeometry(archBridgeCurve, 32, 0.028, 14, false));
    const archBridgeMesh = new THREE.Mesh(archBridgeGeo, this.innerBezelMat);
    archBridgeMesh.castShadow = true;
    this.noseBridgeGroup.add(archBridgeMesh);

    const padProfile = [
      new THREE.Vector2(0.0, -0.105),
      new THREE.Vector2(0.036, -0.088),
      new THREE.Vector2(0.058, -0.02),
      new THREE.Vector2(0.052, 0.055),
      new THREE.Vector2(0.026, 0.095),
      new THREE.Vector2(0.0, 0.105),
    ];
    const padGeo = reg.track(new THREE.LatheGeometry(padProfile, 24));
    padGeo.scale(1.0, 1.0, 0.42);
    const padMat = reg.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F2ECE1'),
        metalness: 0.1,
        roughness: 0.24,
        transparent: true,
        opacity: 0.88,
      })
    );

    for (const side of [-1, 1] as const) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.18, 0.06, -0.03),
        new THREE.Vector3(side * 0.16, -0.05, -0.14),
        new THREE.Vector3(side * 0.13, -0.12, -0.22),
        new THREE.Vector3(side * 0.15, -0.04, -0.27),
      ]);
      const armGeo = reg.track(new THREE.TubeGeometry(armCurve, 20, 0.013, 10, false));
      const armMesh = new THREE.Mesh(armGeo, this.hingeMetalMat);
      this.noseBridgeGroup.add(armMesh);

      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(side * 0.16, -0.03, -0.28);
      pad.rotation.set(0.18, side * 0.45, side * -0.15);
      this.noseBridgeGroup.add(pad);

      // Brushed titanium pad backing disc
      const backingGeo = reg.track(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16));
      backingGeo.rotateX(Math.PI / 2);
      const backing = new THREE.Mesh(backingGeo, this.innerBezelMat);
      backing.position.set(side * 0.162, -0.03, -0.268);
      backing.rotation.set(0.18, side * 0.45, side * -0.15);
      this.noseBridgeGroup.add(backing);
    }

    this.registerPart(this.noseBridgeGroup, 'nose-bridge');
    this.eyewearRoot.add(this.noseBridgeGroup);

    // 4. Machined 5-Barrel Titanium Hinges & Lifted Slotted Micro-Screws (Left & Right!)
    const barrelGeo = reg.track(new THREE.CylinderGeometry(0.038, 0.038, 0.028, 24));
    const lugPlateGeo = reg.track(new THREE.BoxGeometry(0.075, 0.145, 0.11));
    const screwShaftGeo = reg.track(new THREE.CylinderGeometry(0.016, 0.014, 0.185, 16));
    const screwHeadGeo = reg.track(new THREE.CylinderGeometry(0.032, 0.026, 0.022, 20));
    const screwSlotGeo = reg.track(new THREE.BoxGeometry(0.046, 0.008, 0.009));
    const slotDarkMat = reg.track(new THREE.MeshStandardMaterial({ color: 0x151311, roughness: 0.7 }));

    for (const side of [-1, 1] as const) {
      const hingeGrp = side === -1 ? this.leftHingeGroup : this.rightHingeGroup;
      const screwGrp = side === -1 ? this.leftScrewGroup : this.rightScrewGroup;
      const hx = side * 1.335;
      const hy = 0.21;
      const hz = -0.145;

      const lugPlate = new THREE.Mesh(lugPlateGeo, this.hingeMetalMat);
      lugPlate.position.set(hx, hy, hz + 0.02);
      lugPlate.castShadow = true;
      hingeGrp.add(lugPlate);

      // 5 Interleaved Titanium Hinge Barrels (alternating slight shade/diameter micro-step!)
      for (let b = 0; b < 5; b++) {
        const by = hy - 0.064 + b * 0.032;
        const barrel = new THREE.Mesh(
          barrelGeo,
          b % 2 === 0 ? this.hingeMetalMat : this.innerBezelMat
        );
        barrel.position.set(hx, by, hz - 0.035);
        barrel.castShadow = true;
        hingeGrp.add(barrel);
      }

      // Precision Slotted Micro-Screw threaded cleanly through the 5 barrels
      const shaft = new THREE.Mesh(screwShaftGeo, this.screwMetalMat);
      shaft.position.set(hx, hy, hz - 0.035);
      const head = new THREE.Mesh(screwHeadGeo, this.screwMetalMat);
      head.position.set(hx, hy + 0.095, hz - 0.035);
      const slot = new THREE.Mesh(screwSlotGeo, slotDarkMat);
      slot.position.set(hx, hy + 0.105, hz - 0.035);
      screwGrp.add(shaft, head, slot);

      this.registerPart(hingeGrp, 'hinge-assembly');
      this.registerPart(screwGrp, 'hinge-assembly');
      this.eyewearRoot.add(hingeGrp, screwGrp);
    }

    // 5. Contoured Anatomical Temples + Exposed Filigree Core-Wire + Inner Laser Monogram
    const leftTempleGeo = reg.track(createSculptedTempleLoftGeometry(-1));
    const rightTempleGeo = reg.track(createSculptedTempleLoftGeometry(1));
    const leftTempleMesh = new THREE.Mesh(leftTempleGeo, this.templeMat);
    const rightTempleMesh = new THREE.Mesh(rightTempleGeo, this.templeMat);
    leftTempleMesh.castShadow = true;
    rightTempleMesh.castShadow = true;
    this.leftTempleGroup.add(leftTempleMesh);
    this.rightTempleGroup.add(rightTempleMesh);

    // Temple exterior signature decorative metal bar inlays near hinge
    const templeAccentGeo = reg.track(new THREE.BoxGeometry(0.016, 0.032, 0.34));
    const leftAccent = new THREE.Mesh(templeAccentGeo, this.innerBezelMat);
    leftAccent.position.set(-1.415, 0.212, -0.44);
    const rightAccent = new THREE.Mesh(templeAccentGeo, this.innerBezelMat);
    rightAccent.position.set(1.415, 0.212, -0.44);
    this.leftTempleGroup.add(leftAccent);
    this.rightTempleGroup.add(rightAccent);

    // Inner-Temple Laser Monogram Engraving Plate (right inner temple face — visible in Macro Hinge!)
    const monoPlaneGeo = reg.track(new THREE.PlaneGeometry(0.74, 0.125));
    monoPlaneGeo.rotateY(-Math.PI / 2);
    const monoPlate = new THREE.Mesh(monoPlaneGeo, this.monogramPlateMat);
    monoPlate.position.set(1.352, 0.21, -0.64);
    this.rightTempleGroup.add(monoPlate);

    // Filigree Beta-Titanium Core-Wires inside Left & Right Temples
    const leftWireGeo = reg.track(createCoreWireGeometry(-1));
    const rightWireGeo = reg.track(createCoreWireGeometry(1));
    const leftWireMesh = new THREE.Mesh(leftWireGeo, this.coreWireMat);
    const rightWireMesh = new THREE.Mesh(rightWireGeo, this.coreWireMat);
    this.leftCoreWireGroup.add(leftWireMesh);
    this.rightCoreWireGroup.add(rightWireMesh);

    this.registerPart(this.leftTempleGroup, 'temple-arm');
    this.registerPart(this.rightTempleGroup, 'temple-arm');
    this.registerPart(this.leftCoreWireGroup, 'temple-arm');
    this.registerPart(this.rightCoreWireGroup, 'temple-arm');
    this.eyewearRoot.add(
      this.leftTempleGroup,
      this.rightTempleGroup,
      this.leftCoreWireGroup,
      this.rightCoreWireGroup
    );

    // 6. Hairline Champagne-Brass Exploded-Diagram Alignment Axes
    const axisZGeo = reg.track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.56, 8));
    axisZGeo.rotateX(Math.PI / 2);
    const leftAxis = new THREE.Mesh(axisZGeo, this.leaderLineMat);
    leftAxis.position.set(-0.69, 0.0, 0.30);
    const rightAxis = new THREE.Mesh(axisZGeo, this.leaderLineMat);
    rightAxis.position.set(0.69, 0.0, 0.30);

    const screwAxisGeo = reg.track(new THREE.CylinderGeometry(0.004, 0.004, 0.52, 8));
    const leftScrewAxis = new THREE.Mesh(screwAxisGeo, this.leaderLineMat);
    leftScrewAxis.position.set(-1.72, 0.45, -0.18);
    const rightScrewAxis = new THREE.Mesh(screwAxisGeo, this.leaderLineMat);
    rightScrewAxis.position.set(1.72, 0.45, -0.18);

    this.leaderLinesGroup.add(leftAxis, rightAxis, leftScrewAxis, rightScrewAxis);
    this.eyewearRoot.add(this.leaderLinesGroup);

    // 7. Precision Callout Anchors for Hover-Only 3D->2D Pins (Zero Label Soup!)
    const makeAnchor = (x: number, y: number, z: number, parent: THREE.Object3D): THREE.Object3D => {
      const a = new THREE.Object3D();
      a.position.set(x, y, z);
      parent.add(a);
      return a;
    };
    this.partAnchors['frame-front'] = makeAnchor(0.0, 0.52, 0.08, this.frontGroup);
    this.partAnchors['lens-left'] = makeAnchor(-0.69, 0.06, 0.14, this.leftLensGroup);
    this.partAnchors['lens-right'] = makeAnchor(0.69, 0.06, 0.14, this.rightLensGroup);
    this.partAnchors['hinge-assembly'] = makeAnchor(1.36, 0.28, -0.16, this.rightHingeGroup);
    this.partAnchors['nose-bridge'] = makeAnchor(0.0, 0.15, 0.08, this.noseBridgeGroup);
    this.partAnchors['temple-arm'] = makeAnchor(1.38, 0.22, -1.05, this.rightTempleGroup);

    this.scene.add(this.eyewearRoot);
  }

  public updateConfig(config: AtelierEditionConfig): void {
    const matSpec = getFrameMaterialSpec(config.frameMaterialId);
    const spectrum = computeLensOpticalSpectrum(
      config.lensOpticId,
      config.uvIndex,
      config.analyzerAngleDeg,
      config.glareEnvironmentId
    );

    // Apply physical frame material + PBR texture stack swap
    if (config.frameMaterialId === 'japanese-titanium') {
      this.applyFramePbr(this.titaniumPbr, '#DFDDD6', 0.92, 0.25, 0.14, false, '#E0C07C');
    } else if (config.frameMaterialId === 'champagne-gold') {
      this.applyFramePbr(this.goldPbr, '#EBC97C', 0.94, 0.22, 0.14, false, '#DEDCD6');
    } else if (config.frameMaterialId === 'mazzucchelli-tortoise') {
      this.applyFramePbr(this.tortoisePbr, '#FFFFFF', 0.12, 0.18, 0.22, true, '#DFBF7E');
    } else {
      // smoked-horn
      this.applyFramePbr(this.hornPbr, '#FFFFFF', 0.08, 0.28, 0.22, true, '#D5B67C');
    }

    // Subtle real millimeter geometric scaling synced to Anthropometric Fit Studio!
    const widthScale = 1.0 + (config.lensWidthMm - 51) * 0.015 + (config.bridgeMm - 20) * 0.01;
    const templeDepthScale = 1.0 + (config.templeLengthMm - 145) * 0.012;
    this.eyewearRoot.scale.set(widthScale, 1.0 + (config.lensWidthMm - 51) * 0.008, templeDepthScale);

    // Sync Custom GLSL Optical Lens Shader Uniforms 1:1 with Spectral Transmittance Lab!
    const glareCutRatio = spectrum.glareAttenuationPercent / 100.0;
    const arIntensity = config.lensOpticId === 'blue-cut-ar' ? 1.15 : 0.78;
    this.currentPdMm = config.pdMm;
    this.baseGlareCutRatio = glareCutRatio;
    this.baseLensOpacity = spectrum.shaderOpacity;
    this.baseLensTopColor.set(spectrum.shaderTopHex);
    this.baseLensBottomColor.set(spectrum.shaderBottomHex);
    this.baseLensArColor.set(spectrum.shaderArSheenHex);
    for (const lensMat of [this.leftLensMat, this.rightLensMat]) {
      (lensMat.uniforms.uTopColor.value as THREE.Color).copy(this.baseLensTopColor);
      (lensMat.uniforms.uBottomColor.value as THREE.Color).copy(this.baseLensBottomColor);
      (lensMat.uniforms.uArSheenColor.value as THREE.Color).copy(this.baseLensArColor);
      lensMat.uniforms.uOpacity.value = this.baseLensOpacity;
      lensMat.uniforms.uArIntensity.value = arIntensity;
      lensMat.uniforms.uGlareCutRatio.value = glareCutRatio;
    }

    // Sync Dual Refractive Lens Caustics Projection Shader
    (this.causticMat.uniforms.uCausticColor.value as THREE.Color).set(spectrum.shaderCausticHex);
    const vltNorm = Math.max(0.18, Math.min(1.0, spectrum.vltPercent / 92.0));
    this.causticMat.uniforms.uStrength.value = 0.42 + vltNorm * 0.56;

    // Sync Polarization Test Rig GLSL Shader
    this.polarizerRigMat.uniforms.uGlareCutRatio.value = glareCutRatio;
    this.polarizerRigMat.uniforms.uAnalyzerAngleRad.value =
      (config.analyzerAngleDeg * Math.PI) / 180.0;

    // Update Inner-Temple Laser Monogram CanvasTexture when changed
    const serialCode = formatSerialCode(config.selectedSerialNumber);
    const frameIsDark =
      config.frameMaterialId === 'mazzucchelli-tortoise' ||
      config.frameMaterialId === 'smoked-horn';
    const monoKey = `${config.monogramText}|${config.engravingStyle}|${serialCode}|${frameIsDark}`;
    if (monoKey !== this.lastMonogramKey) {
      this.lastMonogramKey = monoKey;
      this.monogramTex?.dispose();
      this.monogramTex = createLaserMonogramTexture(
        config.monogramText,
        config.engravingStyle,
        serialCode,
        frameIsDark
      );
      this.monogramPlateMat.map = this.monogramTex;
      this.monogramPlateMat.needsUpdate = true;
    }

    // Update Solid-Brass Edition Plaque Texture when serial/material changes
    const plaqueKey = `${serialCode}|${matSpec.code}`;
    if (plaqueKey !== this.lastPlaqueKey) {
      this.lastPlaqueKey = plaqueKey;
      this.plaqueTex?.dispose();
      this.plaqueTex = createBrassEditionPlaqueTexture(serialCode, matSpec.code);
      this.plaqueMat.map = this.plaqueTex;
      this.plaqueMat.needsUpdate = true;
    }

    this.runtime.invalidateShadows();
  }

  private applyFramePbr(
    pbr: {
      map: THREE.DataTexture;
      normalMap: THREE.DataTexture;
      roughnessMap: THREE.DataTexture;
      metalnessMap?: THREE.DataTexture;
    },
    tintHex: string,
    metalness: number,
    roughness: number,
    normalStrengthScale: number,
    isTranslucentAcetate: boolean,
    bezelHex: string
  ): void {
    for (const mat of [this.frameChassisMat, this.templeMat]) {
      mat.color.set(tintHex);
      mat.map = pbr.map;
      mat.normalMap = pbr.normalMap;
      mat.normalScale.set(normalStrengthScale, normalStrengthScale);
      mat.roughnessMap = pbr.roughnessMap;
      mat.metalnessMap = pbr.metalnessMap ?? null;
      mat.metalness = metalness;
      mat.roughness = roughness;
      mat.emissive.set(isTranslucentAcetate ? '#1A0E06' : '#000000');
      mat.emissiveIntensity = isTranslucentAcetate ? 0.12 : 0.0;
      mat.transparent = isTranslucentAcetate;
      mat.opacity = isTranslucentAcetate ? 0.91 : 1.0;
      mat.needsUpdate = true;
    }
    this.innerBezelMat.color.set(bezelHex);
  }

  private captureCurrentCameraPose(): TourCameraPose {
    return {
      position: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      target: [this.currentLookAt.x, this.currentLookAt.y, this.currentLookAt.z],
      fov: this.camera.fov,
    };
  }

  private syncTourStopChoreography(stopIndex: number): void {
    const stop = getGuidedTourStop(stopIndex);
    this.targetExploded = 0;
    this.targetPolarizerRig = 0;
    this.opticianDirector = selectOpticianPhase(this.opticianDirector, stop.opticianPhase, true);
    this.callbacks.onOpticianPhaseChange?.(stop.opticianPhase, false);
    if (this.activeLighting !== stop.lightingPreset) {
      this.setLightingPreset(stop.lightingPreset);
      this.callbacks.onLightingSync?.(stop.lightingPreset);
    }
    this.callbacks.onTourStopReached?.(stopIndex);
  }

  public startGuidedTour(initialStopIndex = 0): void {
    const origin = this.captureCurrentCameraPose();
    this.tourState = startGuidedTour(origin, initialStopIndex);
    this.userOrbitAzimuth = 0;
    this.userOrbitElevation = 0;
    this.userZoomScale = 1.0;
    this.syncTourStopChoreography(this.tourState.stopIndex);
    this.callbacks.onTourStateChange?.(this.tourState);
    this.runtime.invalidateShadows();
  }

  public jumpGuidedTourStop(stopIndex: number): void {
    const origin = this.captureCurrentCameraPose();
    this.tourState = jumpGuidedTourStop(this.tourState, origin, stopIndex);
    this.userOrbitAzimuth = 0;
    this.userOrbitElevation = 0;
    this.userZoomScale = 1.0;
    this.syncTourStopChoreography(this.tourState.stopIndex);
    this.callbacks.onTourStateChange?.(this.tourState);
    this.runtime.invalidateShadows();
  }

  public stopGuidedTour(reason: GuidedTourCancelReason = 'user-toggle'): void {
    if (!this.tourState.active) return;
    // Hand off seamlessly from current live camera position/target so manual orbit never snaps!
    this.targetCamPos.copy(this.camera.position);
    this.targetLookAt.copy(this.currentLookAt);
    this.targetFov = this.camera.fov;
    this.userOrbitAzimuth = 0;
    this.userOrbitElevation = 0;
    this.userZoomScale = 1.0;
    this.tourState = cancelGuidedTour(this.tourState, reason);
    this.callbacks.onTourStateChange?.(this.tourState);
  }

  public isGuidedTourActive(): boolean {
    return this.tourState.active;
  }

  public getGuidedTourState(): GuidedTourState {
    return this.tourState;
  }

  public setCameraMode(mode: AtelierCameraMode): void {
    if (this.tourState.active) {
      this.tourState = cancelGuidedTour(this.tourState, 'camera-preset');
      this.callbacks.onTourStateChange?.(this.tourState);
    }
    this.activeCameraMode = mode;
    const preset = VITRINE_CAMERA_PRESETS[mode];
    this.targetCamPos.set(...preset.position);
    this.targetLookAt.set(...preset.target);
    this.targetFov = preset.fov;
    this.userOrbitAzimuth = 0;
    this.userOrbitElevation = 0;
    this.userZoomScale = 1.0;
    this.targetExploded = preset.defaultExploded;
    this.targetPolarizerRig = preset.polarizerRigActive ? 1.0 : 0.0;

    if (preset.forceEvening) {
      this.setLightingPreset('evening-spotlight');
    } else if (this.activeLighting === 'evening-spotlight' && mode === 'hero') {
      this.setLightingPreset('milan-daylight');
    }
    this.runtime.invalidateShadows();
  }

  public setLightingPreset(preset: AtelierLightingPreset): void {
    this.activeLighting = preset;
    const p = LIGHTING_PRESETS[preset];
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.set(p.bgHex);
    } else {
      this.scene.background = new THREE.Color(p.bgHex);
    }
    this.sceneFog.color.set(p.fogHex);
    this.scene.environmentIntensity = p.envIntensity;
    this.runtime.renderer.toneMappingExposure = p.exposure;

    this.keyLight.color.set(p.keyHex);
    this.keyLight.intensity = p.keyIntensity;
    this.keyLight.position.set(...p.keyPos);
    this.rimLight.color.set(p.rimHex);
    this.rimLight.intensity = p.rimIntensity;
    this.hemiLight.color.set(p.fillSkyHex);
    this.hemiLight.groundColor.set(p.fillGroundHex);
    this.hemiLight.intensity = p.fillIntensity;

    (this.nicheGlowMat.uniforms.uTopCoveColor.value as THREE.Color).set(p.nicheTopHex);
    (this.nicheGlowMat.uniforms.uMidWallColor.value as THREE.Color).set(p.nicheMidHex);
    (this.nicheGlowMat.uniforms.uLowerShadowColor.value as THREE.Color).set(p.nicheLowHex);
    this.nicheGlowMat.uniforms.uSpotlightIntensity.value = p.nicheIntensity;
    this.diffuserMat.uniforms.uIntensity.value = preset === 'evening-spotlight' ? 0.42 : 1.0;
    this.nicheFillLight.intensity = preset === 'evening-spotlight' ? 0.42 : 0.95;
    this.spotAccentLight.intensity = preset === 'evening-spotlight' ? 4.8 : 3.0;

    this.targetEvening = p.eveningFactor;
    this.runtime.invalidateShadows();
  }

  public setExplodedAmount(amount: number): void {
    this.targetExploded = Math.max(0, Math.min(1, amount));
    this.runtime.invalidateShadows();
  }

  public setSelectedPart(partId: AtelierPartId): void {
    this.selectedPart = partId;
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
  }

  public setOpticianPhase(phase: OpticianPhaseId, pauseAutoCycle = true): void {
    this.opticianDirector = selectOpticianPhase(this.opticianDirector, phase, pauseAutoCycle);
  }

  public setOpticianAutoCycle(enabled: boolean): void {
    if (this.opticianDirector.autoCycle === enabled) return;
    this.opticianDirector = {
      ...this.opticianDirector,
      autoCycle: enabled,
    };
  }

  public getOpticianDirectorState(): OpticianDirectorState {
    return this.opticianDirector;
  }

  public resetView(): void {
    if (this.tourState.active) {
      this.tourState = cancelGuidedTour(this.tourState, 'reset');
      this.callbacks.onTourStateChange?.(this.tourState);
    }
    this.setCameraMode(this.activeCameraMode);
  }

  public getCanvas(): HTMLCanvasElement {
    return this.runtime.renderer.domElement;
  }

  private stepFrame(dt: number, elapsedSec: number): void {
    const s = this.runtime.scratch;

    // 1. Exponentially damped Exploded View, Polarization Rig & Evening Salon transitions
    this.currentExploded = dampValue(this.currentExploded, this.targetExploded, 6.5, dt);
    this.currentPolarizerRig = dampValue(this.currentPolarizerRig, this.targetPolarizerRig, 6.5, dt);
    this.currentEvening = dampValue(this.currentEvening, this.targetEvening, 5.5, dt);

    const rig = this.currentPolarizerRig;
    this.polarizerRigGroup.visible = rig > 0.02;
    this.polarizerRigGroup.position.set(0, -0.22 + rig * 1.6, -3.7);
    this.polarizerRigGroup.scale.set(0.55 + rig * 0.45, 0.06 + rig * 0.94, 1);

    const ex = this.currentExploded;
    // Exploded Engineering Assembly Offsets (cleanly proportioned museum cutaway!)
    this.leftLensGroup.position.set(-ex * 0.14, 0, ex * 0.58);
    this.rightLensGroup.position.set(ex * 0.14, 0, ex * 0.58);
    this.noseBridgeGroup.position.set(0, -ex * 0.36, ex * 0.36);
    this.leftHingeGroup.position.set(-ex * 0.38, 0, -ex * 0.14);
    this.rightHingeGroup.position.set(ex * 0.38, 0, -ex * 0.14);
    this.leftScrewGroup.position.set(-ex * 0.38, ex * 0.46, -ex * 0.14);
    this.rightScrewGroup.position.set(ex * 0.38, ex * 0.46, -ex * 0.14);
    this.leftTempleGroup.position.set(-ex * 0.58, 0, -ex * 0.56);
    this.rightTempleGroup.position.set(ex * 0.58, 0, -ex * 0.56);
    this.leftCoreWireGroup.position.set(-ex * 0.82, 0, -ex * 1.05);
    this.rightCoreWireGroup.position.set(ex * 0.82, 0, -ex * 1.05);
    this.leaderLineMat.opacity = ex > 0.04 ? Math.min(0.58, ex * 0.62) : 0.0;

    // Subtle museum micro-breathing poise on eyewear (suppressed during macro/polarization precision views)
    const swayAmp =
      this.activeCameraMode === 'macro-hinge' || this.activeCameraMode === 'polarization-rig'
        ? 0.006
        : 0.025;
    this.eyewearRoot.rotation.y = Math.sin(elapsedSec * 0.48) * swayAmp;
    this.eyewearRoot.position.y = 1.24 + Math.sin(elapsedSec * 0.85) * 0.012 + ex * 0.12;

    // 2. Smoothly damped Orbit Camera OR Wave 19F 4-Stop Guided Cinematic Camera Tour (Zero Allocation!)
    if (this.tourState.active) {
      const prevStopIndex = this.tourState.stopIndex;
      const prevSegment = this.tourState.segment;
      let remainingDt = dt;
      while (remainingDt > 1e-6) {
        const step = Math.min(0.05, remainingDt);
        this.tourState = stepGuidedTour(this.tourState, step);
        remainingDt -= step;
      }

      if (this.tourState.stopIndex !== prevStopIndex) {
        this.syncTourStopChoreography(this.tourState.stopIndex);
        this.callbacks.onTourStateChange?.(this.tourState);
      } else if (this.tourState.segment !== prevSegment) {
        this.callbacks.onTourStateChange?.(this.tourState);
      }

      const tourFov = evaluateGuidedTourPoseInto(this.tourState, s.vec3A, s.vec3B);
      this.camera.position.copy(s.vec3A);
      this.currentLookAt.copy(s.vec3B);
      this.targetCamPos.copy(s.vec3A);
      this.targetLookAt.copy(s.vec3B);
      this.targetFov = tourFov;
      this.camera.lookAt(this.currentLookAt);

      if (Math.abs(this.camera.fov - tourFov) > 0.05) {
        this.camera.fov = tourFov;
        this.camera.updateProjectionMatrix();
      }
    } else {
      s.vec3A.copy(this.targetCamPos).sub(this.targetLookAt);
      const radius = Math.max(1.35, s.vec3A.length() * this.userZoomScale);
      const baseTheta = Math.atan2(s.vec3A.x, s.vec3A.z);
      const basePhi = Math.acos(Math.max(-0.98, Math.min(0.98, s.vec3A.y / Math.max(s.vec3A.length(), 1e-4))));

      const theta = baseTheta + this.userOrbitAzimuth;
      const phi = Math.max(0.32, Math.min(1.48, basePhi + this.userOrbitElevation));

      s.vec3B.set(
        this.targetLookAt.x + radius * Math.sin(phi) * Math.sin(theta),
        this.targetLookAt.y + radius * Math.cos(phi),
        this.targetLookAt.z + radius * Math.sin(phi) * Math.cos(theta)
      );

      dampVector3(this.camera.position, s.vec3B, 6.2, dt);
      dampVector3(this.currentLookAt, this.targetLookAt, 6.8, dt);
      this.camera.lookAt(this.currentLookAt);

      if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
        this.camera.fov = dampValue(this.camera.fov, this.targetFov, 6.0, dt);
        this.camera.updateProjectionMatrix();
      }
    }

    // 3. Update Wave 18 Living Parisian Master Optician Choreography (Zero Allocation)
    const prevPhase = this.opticianDirector.activePhase;
    this.opticianDirector = stepOpticianDirector(this.opticianDirector, dt);
    if (this.opticianDirector.activePhase !== prevPhase) {
      this.callbacks.onOpticianPhaseChange?.(
        this.opticianDirector.activePhase,
        this.opticianDirector.autoCycle
      );
    }
    const optTargets = evaluateOpticianPoseTargets(
      this.opticianDirector,
      elapsedSec,
      this.currentPdMm
    );
    this.livingOptician.update(optTargets, dt, elapsedSec, this.baseGlareCutRatio);

    // Smooth live photochromic lens eclipse deepening during UV Photochromic phase
    this.smoothPhotochromicBoost = dampValue(
      this.smoothPhotochromicBoost,
      optTargets.photochromicTintBoost,
      4.5,
      dt
    );
    const uvMix = this.smoothPhotochromicBoost;
    this.scratchLensTop.copy(this.baseLensTopColor).lerp(this.uvDarkTopColor, uvMix * 0.86);
    this.scratchLensBottom.copy(this.baseLensBottomColor).lerp(this.uvDarkBottomColor, uvMix * 0.90);
    this.scratchLensAr.copy(this.baseLensArColor).lerp(this.uvArGlowColor, uvMix * 0.72);
    const dynamicLensOpacity = Math.min(0.96, this.baseLensOpacity + uvMix * 0.24);

    // 4. Update All Custom GLSL Shaders Time & Interactive Uniforms
    this.leftLensMat.uniforms.uTime.value = elapsedSec;
    this.rightLensMat.uniforms.uTime.value = elapsedSec;
    (this.leftLensMat.uniforms.uTopColor.value as THREE.Color).copy(this.scratchLensTop);
    (this.rightLensMat.uniforms.uTopColor.value as THREE.Color).copy(this.scratchLensTop);
    (this.leftLensMat.uniforms.uBottomColor.value as THREE.Color).copy(this.scratchLensBottom);
    (this.rightLensMat.uniforms.uBottomColor.value as THREE.Color).copy(this.scratchLensBottom);
    (this.leftLensMat.uniforms.uArSheenColor.value as THREE.Color).copy(this.scratchLensAr);
    (this.rightLensMat.uniforms.uArSheenColor.value as THREE.Color).copy(this.scratchLensAr);
    this.leftLensMat.uniforms.uOpacity.value = dynamicLensOpacity;
    this.rightLensMat.uniforms.uOpacity.value = dynamicLensOpacity;
    this.leftLensMat.uniforms.uPolarizerRigActive.value = Math.max(
      this.currentPolarizerRig,
      optTargets.malusCurtainOpacity * 0.48
    );
    this.rightLensMat.uniforms.uPolarizerRigActive.value = Math.max(
      this.currentPolarizerRig,
      optTargets.malusCurtainOpacity * 0.48
    );
    this.leftLensMat.uniforms.uEveningMode.value = this.currentEvening;
    this.rightLensMat.uniforms.uEveningMode.value = this.currentEvening;
    this.leftLensMat.uniforms.uHighlight.value =
      this.hoveredPart === 'lens-left' || this.selectedPart === 'lens-left' ? 1.0 : 0.0;
    this.rightLensMat.uniforms.uHighlight.value =
      this.hoveredPart === 'lens-right' || this.selectedPart === 'lens-right' ? 1.0 : 0.0;

    this.nicheGlowMat.uniforms.uTime.value = elapsedSec;
    this.causticMat.uniforms.uTime.value = elapsedSec;
    this.causticMat.uniforms.uStrength.value =
      (1.0 - ex * 0.72) * (this.currentEvening > 0.5 ? 0.92 : 0.68) * optTargets.causticBoost;

    this.polarizerRigMat.uniforms.uTime.value = elapsedSec;
    this.polarizerRigMat.uniforms.uRigActive.value = this.currentPolarizerRig;
    this.polarizerRigMat.uniforms.uEveningMode.value = this.currentEvening;

    // 4. Rule #9: Zero continuous React setState in rAF (emit pins ONLY while hovering; metrics ONLY on structural delta!)
    this.pinThrottleCounter += 1;
    if (this.hoveredPart && this.callbacks.onProjectedPins && this.pinThrottleCounter % 4 === 0) {
      this.emitProjectedCalloutPins();
    }
    if (
      this.callbacks.onMetricsUpdate &&
      (this.pinThrottleCounter === 2 || this.pinThrottleCounter % 30 === 0)
    ) {
      const m = typeof window !== 'undefined' ? window.__TVT_STAGE_METRICS__ : undefined;
      if (m) {
        const key = `${m.totalTriangles}|${m.activeCustomShaders}|${m.sceneHasEnvironment}`;
        if (key !== this.lastEmittedMetricsKey) {
          this.lastEmittedMetricsKey = key;
          this.callbacks.onMetricsUpdate(m);
        }
      }
    }
  }

  private emitProjectedCalloutPins(): void {
    if (!this.hoveredPart) {
      if (this.lastEmittedPinKey !== '') {
        this.lastEmittedPinKey = '';
        this.callbacks.onProjectedPins?.([]);
      }
      return;
    }
    const rect = this.runtime.container.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const anchorObj = this.partAnchors[this.hoveredPart];
    if (!anchorObj) return;

    const worldVec = this.runtime.scratch.vec3C;
    anchorObj.getWorldPosition(worldVec);
    const spec = ATELIER_PART_SPECS[this.hoveredPart];
    const anchors: CalloutAnchor[] = [
      {
        id: this.hoveredPart,
        worldPos: [worldVec.x, worldVec.y, worldVec.z],
        title: spec.label[this.locale],
        subtitle: spec.tolerance,
        badge: spec.code,
        widthPx: 204,
        heightPx: 54,
      },
    ];
    const pins = this.calloutManager.projectVisiblePins(
      anchors,
      { hoveredId: this.hoveredPart, selectedId: null },
      this.camera,
      w,
      h
    );
    const pinKey =
      pins.length === 0
        ? ''
        : `${pins[0].id}:${Math.round(pins[0].cardX)}:${Math.round(pins[0].cardY)}`;
    if (pinKey !== this.lastEmittedPinKey) {
      this.lastEmittedPinKey = pinKey;
      this.callbacks.onProjectedPins?.(pins);
    }
  }

  private raycastPartAtClientXY(clientX: number, clientY: number): AtelierPartId | null {
    const dom = this.runtime.renderer.domElement;
    const rect = dom.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndc = this.runtime.scratch.vec2A;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    const rc = this.runtime.scratch.raycaster;
    rc.setFromCamera(ndc, this.camera);
    const hits = rc.intersectObjects(this.pickableMeshes, false);
    if (hits.length === 0) return null;
    const found = hits[0].object.userData?.partId as AtelierPartId | undefined;
    return found ?? null;
  }

  private readonly onPointerDown = (ev: PointerEvent): void => {
    this.isDragging = true;
    this.dragMovedPx = 0;
    this.lastPointerX = ev.clientX;
    this.lastPointerY = ev.clientY;
    this.runtime.renderer.domElement.setPointerCapture?.(ev.pointerId);
  };

  private lastHoverRaycastMs = 0;

  private readonly onPointerMove = (ev: PointerEvent): void => {
    if (this.isDragging) {
      const dx = ev.clientX - this.lastPointerX;
      const dy = ev.clientY - this.lastPointerY;
      this.lastPointerX = ev.clientX;
      this.lastPointerY = ev.clientY;
      this.dragMovedPx += Math.hypot(dx, dy);

      if (this.tourState.active && this.dragMovedPx >= 4) {
        this.stopGuidedTour('manual-drag');
      }

      this.userOrbitAzimuth -= dx * 0.0065;
      this.userOrbitElevation = Math.max(
        -0.55,
        Math.min(0.45, this.userOrbitElevation - dy * 0.0055)
      );
      return;
    }

    const _nowH = performance.now();
    if (_nowH - this.lastHoverRaycastMs < 45) return;
    this.lastHoverRaycastMs = _nowH;
    const part = this.raycastPartAtClientXY(ev.clientX, ev.clientY);
    if (part !== this.hoveredPart) {
      this.hoveredPart = part;
      this.runtime.renderer.domElement.style.cursor = part ? 'pointer' : 'grab';
      this.callbacks.onPartHover?.(part);
      this.emitProjectedCalloutPins();
    }
  };

  private readonly onPointerUp = (ev: PointerEvent): void => {
    if (this.isDragging && this.dragMovedPx < 6) {
      const picked = this.raycastPartAtClientXY(ev.clientX, ev.clientY);
      if (picked) {
        this.selectedPart = picked;
        this.callbacks.onPartSelect?.(picked);
      }
    }
    this.isDragging = false;
  };

  private modifierWheelAttached = false;

  private readonly onWheel = (ev: WheelEvent): void => {
    if (!(ev.ctrlKey || ev.metaKey || ev.altKey)) return;
    ev.preventDefault();
    if (this.tourState.active) {
      this.stopGuidedTour('manual-wheel');
    }
    this.userZoomScale = Math.max(0.68, Math.min(1.42, this.userZoomScale + ev.deltaY * 0.00055));
  };

  private setModifierWheel(active: boolean): void {
    if (active === this.modifierWheelAttached) return;
    this.modifierWheelAttached = active;
    const dom = this.runtime.renderer.domElement;
    if (active) {
      dom.addEventListener('wheel', this.onWheel, { passive: false });
    } else {
      dom.removeEventListener('wheel', this.onWheel);
    }
  }

  private readonly onKeyDownModifier = (ev: KeyboardEvent): void => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      this.setModifierWheel(true);
    }
  };

  private readonly onKeyUpModifier = (ev: KeyboardEvent): void => {
    if (!(ev.ctrlKey || ev.metaKey || ev.altKey)) {
      this.setModifierWheel(false);
    }
  };

  private readonly onWindowBlurModifier = (): void => {
    this.setModifierWheel(false);
  };

  private attachPointerControls(): void {
    const dom = this.runtime.renderer.domElement;
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'pan-y';
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove, { passive: true });
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerUp);
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onKeyDownModifier);
      window.addEventListener('keyup', this.onKeyUpModifier);
      window.addEventListener('blur', this.onWindowBlurModifier);
    }
  }

  public dispose(): void {
    const dom = this.runtime.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerUp);
    this.setModifierWheel(false);
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onKeyDownModifier);
      window.removeEventListener('keyup', this.onKeyUpModifier);
      window.removeEventListener('blur', this.onWindowBlurModifier);
    }

    this.monogramTex?.dispose();
    this.monogramTex = null;
    this.plaqueTex?.dispose();
    this.plaqueTex = null;
    this.runtime.dispose();
  }
}

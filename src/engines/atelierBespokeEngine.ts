import { convertFromUsd, formatMoney } from './currency';
import { computeBrewsterAngleDeg, getGlareEnvironment } from './glareOpticsEngine';
import { REFRACTIVE_INDEX_SPECS, TITANIUM_RIM_DEPTH_MM } from './prescriptionOpticalEngine';
import type { Currency, Locale } from '../types/commerce';
import type {
  AnthropometricRxResult,
  AtelierEditionConfig,
  AtelierFrameMaterialId,
  AtelierFrameMaterialSpec,
  AtelierLensOpticId,
  AtelierLensOpticSpec,
  AtelierPartCraftSpec,
  AtelierPartId,
  BespokeBomSummary,
  BespokeEditionComparisonSlot,
  BomLineItem,
  EditionReserveRequest,
  EditionReserveResponse,
  EngravingStyleId,
  LensOpticalSpectrumReport,
  LensSpectralSample,
  NumberedEditionSlot,
} from '../types/atelierWorkbench';

function roundHalfAway(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  const sign = val < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(val) * factor + 1e-12)) / factor;
}

function round1(v: number): number {
  return roundHalfAway(v, 1);
}

function round2(v: number): number {
  return roundHalfAway(v, 2);
}

function round3(v: number): number {
  return roundHalfAway(v, 3);
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const u = clamp(t, 0, 1);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const toHex = (c: number) => Math.round(clamp(c, 0, 255)).toString(16).padStart(2, '0');
  return `#${toHex(lerp(r1, r2, u))}${toHex(lerp(g1, g2, u))}${toHex(lerp(b1, b2, u))}`.toUpperCase();
}

export const ATELIER_FRAME_MATERIALS: readonly AtelierFrameMaterialSpec[] = [
  {
    id: 'japanese-titanium',
    code: 'TI-G5-SABAE',
    label: { en: 'Japanese Beta-Titanium', vi: 'Beta-Titan Nhật Bản' },
    shortLabel: { en: 'Japanese Titanium', vi: 'Titan Nhật' },
    origin: { en: 'Sabae, Fukui Prefecture, Japan', vi: 'Sabae, Tỉnh Fukui, Nhật Bản' },
    alloySpec: {
      en: 'CNC-milled 4mm Grade-5 Ti-6Al-4V billet · Hypoallergenic hand-brushed satin',
      vi: 'Phay CNC từ phôi Ti-6Al-4V Cấp 5 dày 4mm · Đánh xước satin thủ công',
    },
    densityGcm3: 4.43,
    chassisMassG: 11.2,
    hardwareMassG: 3.8,
    nosepadMassG: 1.2,
    basePriceUsd: 580,
    swatchHex: '#C5C3BC',
    secondaryHex: '#8E8C86',
    metalness: 0.94,
    roughness: 0.24,
    isTranslucentAcetate: false,
  },
  {
    id: 'mazzucchelli-tortoise',
    code: 'AC-MAZZ-1849',
    label: { en: 'Mazzucchelli Tortoiseshell', vi: 'Đồi Mồi Mazzucchelli' },
    shortLabel: { en: 'Tortoiseshell', vi: 'Đồi Mồi Ý' },
    origin: { en: 'Castiglione Olona, Lombardy, Italy', vi: 'Castiglione Olona, Lombardy, Ý' },
    alloySpec: {
      en: '18-week cured Havana cotton-cellulose acetate · Exposed filigree Beta-Ti core-wire',
      vi: 'Acetate bông hữu cơ ủ 18 tuần họa tiết Havana · Lõi dây Beta-Titan lộ vân chạm khắc',
    },
    densityGcm3: 1.31,
    chassisMassG: 16.4,
    hardwareMassG: 4.6,
    nosepadMassG: 1.0,
    basePriceUsd: 620,
    swatchHex: '#6E3C1C',
    secondaryHex: '#C68238',
    metalness: 0.14,
    roughness: 0.16,
    isTranslucentAcetate: true,
  },
  {
    id: 'smoked-horn',
    code: 'HRN-MIL-NAT',
    label: { en: 'Smoked Water Buffalo Horn', vi: 'Sừng Trâu Khói Tự Nhiên' },
    shortLabel: { en: 'Smoked Horn', vi: 'Sừng Khói' },
    origin: { en: 'Via Montenapoleone Bespoke Atelier, Milan', vi: 'Atelier Via Montenapoleone, Milan' },
    alloySpec: {
      en: 'Hand-carved mineral-veined ethical natural horn · Featherweight thermal warmth',
      vi: 'Chạm khắc thủ công từ sừng khoáng khói tự nhiên · Siêu nhẹ và ấm da',
    },
    densityGcm3: 1.28,
    chassisMassG: 14.8,
    hardwareMassG: 4.2,
    nosepadMassG: 1.0,
    basePriceUsd: 840,
    swatchHex: '#3B342E',
    secondaryHex: '#7A6E61',
    metalness: 0.08,
    roughness: 0.28,
    isTranslucentAcetate: true,
  },
  {
    id: 'champagne-gold',
    code: 'AU-18K-PVD',
    label: { en: 'Brushed Champagne Gold', vi: 'Vàng Champagne 18K' },
    shortLabel: { en: 'Champagne Gold', vi: 'Vàng 18K' },
    origin: { en: 'Sabae Milling + Milanese PVD Vault', vi: 'Phay Sabae + Mạ PVD Milan' },
    alloySpec: {
      en: '18K Champagne Gold micron-PVD over Grade-5 Titanium · Hand-burnished bevels',
      vi: 'Phủ PVD Vàng Champagne 18K trên lõi Titan Cấp 5 · Vát cạnh đánh bóng tay',
    },
    densityGcm3: 4.65,
    chassisMassG: 12.6,
    hardwareMassG: 4.0,
    nosepadMassG: 1.2,
    basePriceUsd: 720,
    swatchHex: '#D8B774',
    secondaryHex: '#A78443',
    metalness: 0.96,
    roughness: 0.19,
    isTranslucentAcetate: false,
  },
] as const;

export const ATELIER_LENS_OPTICS: readonly AtelierLensOpticSpec[] = [
  {
    id: 'zeiss-polarized',
    code: 'ZS-POL-AMB',
    label: { en: 'Zeiss Polarized Amber Drive', vi: 'Zeiss Phân Cực Hổ Phách' },
    shortLabel: { en: 'Zeiss Polarized', vi: 'Zeiss Phân Cực' },
    coatingNote: {
      en: 'Vertical PVA dichroic polarizer (99.4% horizontal glare cut) + 7-layer rear DuraVision AR',
      vi: 'Màng phân cực dọc PVA (khử 99.4% lóa ngang) + 7 lớp phủ chống phản quang DuraVision mặt sau',
    },
    swatchHex: '#B86A2A',
    bottomHex: '#7D4114',
    arSheenHex: '#F2C078',
    causticHex: '#D9863B',
    surchargeUsd: 110,
    isPolarized: true,
    isPhotochromic: false,
    isGradient: false,
    baseVltPct: 24.0,
    baseGlareCutPct: 99.4,
    baseHevCutPct: 78.0,
    surfaceReflectancePct: 0.4,
  },
  {
    id: 'photochromic-uv',
    code: 'ZS-PHOT-UV11',
    label: { en: 'Photochromic UV Adaptive', vi: 'Đổi Màu Quang Điện UV' },
    shortLabel: { en: 'Photochromic UV', vi: 'Đổi Màu UV' },
    coatingNote: {
      en: 'Silver-halide UV400 transition smoothly adapts from 91.5% crystal indoor to 13.5% alpine eclipse',
      vi: 'Công nghệ bạc-halide đổi màu tự động từ 91.5% trong suốt trong nhà xuống 13.5% dưới nắng gắt',
    },
    swatchHex: '#928372',
    bottomHex: '#25211F',
    arSheenHex: '#9CDDC6',
    causticHex: '#8E7459',
    surchargeUsd: 135,
    isPolarized: false,
    isPhotochromic: true,
    isGradient: false,
    baseVltPct: 52.0,
    baseGlareCutPct: 68.0,
    baseHevCutPct: 62.0,
    surfaceReflectancePct: 0.5,
  },
  {
    id: 'blue-cut-ar',
    code: 'ZS-DV-HEV420',
    label: { en: 'Blue-Cut DuraVision AR', vi: 'Lọc Xanh DuraVision AR' },
    shortLabel: { en: 'Blue-Cut AR', vi: 'Lọc Xanh AR' },
    coatingNote: {
      en: 'Zeiss DuraVision BlueGuard attenuates 92.5% HEV 415-455nm with 0.35% cobalt-emerald AR sheen',
      vi: 'Zeiss DuraVision BlueGuard lọc 92.5% tia HEV 415-455nm với ánh phủ AR xanh lam-ngọc 0.35%',
    },
    swatchHex: '#DCE5F2',
    bottomHex: '#CEDAE8',
    arSheenHex: '#5FA6FF',
    causticHex: '#A7C6F0',
    surchargeUsd: 80,
    isPolarized: false,
    isPhotochromic: false,
    isGradient: false,
    baseVltPct: 89.4,
    baseGlareCutPct: 38.0,
    baseHevCutPct: 92.5,
    surfaceReflectancePct: 0.35,
  },
  {
    id: 'gradient-amber',
    code: 'MIL-GRAD-SUN',
    label: { en: 'Gradient Amber Milano', vi: 'Hổ Phách Chuyển Sắc Milan' },
    shortLabel: { en: 'Gradient Amber', vi: 'Chuyển Sắc Hổ Phách' },
    coatingNote: {
      en: 'Hand-dipped bi-tonal espresso crown fading into warm cognac-champagne lower reading zone',
      vi: 'Nhuộm thủ công chuyển sắc từ nâu espresso phía trên xuống cognac ấm phía dưới đọc sách',
    },
    swatchHex: '#3A2315',
    bottomHex: '#D89652',
    arSheenHex: '#E8B874',
    causticHex: '#C97F3A',
    surchargeUsd: 95,
    isPolarized: false,
    isPhotochromic: false,
    isGradient: true,
    baseVltPct: 31.5,
    baseGlareCutPct: 86.5,
    baseHevCutPct: 74.0,
    surfaceReflectancePct: 0.45,
  },
] as const;

export const ENGRAVING_SURCHARGE_USD: Readonly<Record<EngravingStyleId, number>> = {
  none: 0,
  'micro-laser': 45,
  'gold-18k-inlay': 95,
};

export const ATELIER_PART_SPECS: Readonly<Record<AtelierPartId, AtelierPartCraftSpec>> = {
  'frame-front': {
    id: 'frame-front',
    code: 'PART 01 · CHASSIS',
    label: { en: 'Sculpted Beveled Front Frame', vi: 'Mặt Gọng Vát Cạnh Điêu Khắc' },
    subtitle: {
      en: 'Zero-solder architectural 4mm chamfered rim & integrated optical groove',
      vi: 'Vành gọng 4mm vát cạnh không mối hàn với rãnh âm cố định tròng',
    },
    tolerance: '+/- 0.02 mm CNC 5-Axis',
    origin: { en: 'Sabae Milling Vault · Japan', vi: 'Xưởng Phay CNC Sabae · Nhật Bản' },
    craftNote: {
      en: 'Milled from a single billet with 6-degree pantoscopic wrap curvature and hand-chamfered specular brow bevels.',
      vi: 'Phay nguyên khối với độ ôm 6 độ pantoscopic và đường vát đỉnh mày đánh bóng thủ công.',
    },
    recommendedCamera: 'hero',
    linkedTab: 'configurator',
    massSharePct: 52,
  },
  'lens-left': {
    id: 'lens-left',
    code: 'PART 02 · OS OPTIC',
    label: { en: 'Left Meniscus Optical Lens (OS)', vi: 'Tròng Quang Học Meniscus Trái (OS)' },
    subtitle: {
      en: '6-base toric aspheric optics with 7-layer anti-reflective & UV400 dielectric stack',
      vi: 'Tròng phi cầu cong 6-base phủ 7 lớp điện môi chống phản quang & UV400',
    },
    tolerance: '+/- 0.01 D Optical Power',
    origin: { en: 'Zeiss Vision Precision Lab · Germany', vi: 'Phòng Quang Học Zeiss · Đức' },
    craftNote: {
      en: 'Diamond-turned meniscus surface calibrated to your Vertex Distance and Pupillary Distance to neutralize marginal astigmatism.',
      vi: 'Tiện kim cương mặt cong meniscus hiệu chuẩn theo khoảng cách đỉnh mắt và PD giúp triệt tiêu méo hình rìa.',
    },
    recommendedCamera: 'polarization-rig',
    linkedTab: 'spectral-lab',
    massSharePct: 16,
  },
  'lens-right': {
    id: 'lens-right',
    code: 'PART 03 · OD OPTIC',
    label: { en: 'Right Meniscus Optical Lens (OD)', vi: 'Tròng Quang Học Meniscus Phải (OD)' },
    subtitle: {
      en: 'Matched polarized dichroic film & hydrophobic oleophobic crystal finish',
      vi: 'Màng phân cực đồng bộ và lớp phủ kỵ nước chống bám vân tay pha lê',
    },
    tolerance: '+/- 0.01 D Optical Power',
    origin: { en: 'Zeiss Vision Precision Lab · Germany', vi: 'Phòng Quang Học Zeiss · Đức' },
    craftNote: {
      en: 'Interference AR stack drops surface reflectance from 7.8% uncoated CR-39 down to 0.35-0.45% with subtle spectral iridescence.',
      vi: 'Lớp giao thoa AR giảm phản xạ bề mặt từ 7.8% xuống 0.35-0.45% kèm ánh xà cừ quang phổ tinh tế.',
    },
    recommendedCamera: 'polarization-rig',
    linkedTab: 'spectral-lab',
    massSharePct: 16,
  },
  'hinge-assembly': {
    id: 'hinge-assembly',
    code: 'PART 04 · 5-BARREL HINGE',
    label: { en: 'Machined 5-Barrel Titanium Hinges', vi: 'Bản Lề 5 Khớp Titan Phay CNC' },
    subtitle: {
      en: 'Interleaved 5-knuckle barrels, threaded micro-screws & twin structural rivets',
      vi: '5 khớp lồng ghép chính xác, ốc vi mô có rãnh và đinh tán kép gia cường',
    },
    tolerance: '+/- 0.008 mm Axial Play',
    origin: { en: 'Sabae Micro-Horology Workshop', vi: 'Xưởng Cơ Khí Vi Mô Sabae' },
    craftNote: {
      en: 'Torque-calibrated 5-barrel titanium knuckles deliver a damped horological detent click across 25,000+ open-close cycles.',
      vi: 'Bản lề 5 khớp cân chỉnh lực mô-men mang lại tiếng đóng mở êm chắc chuẩn đồng hồ cơ suốt hơn 25,000 chu kỳ.',
    },
    recommendedCamera: 'macro-hinge',
    linkedTab: 'part-inspector',
    massSharePct: 7,
  },
  'nose-bridge': {
    id: 'nose-bridge',
    code: 'PART 05 · BRIDGE & PADS',
    label: { en: 'Sculpted Arch Bridge & Aero Nosepads', vi: 'Cầu Kính Vòm & Đệm Mũi Titan' },
    subtitle: {
      en: 'Double-chamfer architectural arch with gooseneck Beta-Titanium pad arms',
      vi: 'Cầu kính vòm vát kép kết hợp tay đệm mũi cổ ngỗng Beta-Titan',
    },
    tolerance: '+/- 0.1 mm Bridge Span',
    origin: { en: 'Milan Ergonomic Fit Studio', vi: 'Studio Công Thái Học Milan' },
    craftNote: {
      en: 'Distributes frame mass evenly across the nasal crest while holding exact vertex distance (10-16 mm) without slipping.',
      vi: 'Phân bổ trọng lượng gọng đều trên sống mũi, giữ chuẩn xác khoảng cách đỉnh mắt (10-16 mm) không trượt.',
    },
    recommendedCamera: 'exploded',
    linkedTab: 'fit-rx-cad',
    massSharePct: 3,
  },
  'temple-arm': {
    id: 'temple-arm',
    code: 'PART 06 · TEMPLE & MONOGRAM',
    label: { en: 'Contoured Temples, Core-Wire & Monogram', vi: 'Càng Kính Công Thái Học & Khắc Tên' },
    subtitle: {
      en: 'Anatomically tapered ear-drop, filigree Beta-Ti core-wire & inner laser signature',
      vi: 'Độ cong ôm vành tai công thái học, lõi Beta-Titan chạm khắc & chữ ký laser mặt trong',
    },
    tolerance: '0.12 mm Laser Kerf',
    origin: { en: 'Via Montenapoleone Engraving Bench', vi: 'Bàn Khắc Laser Via Montenapoleone' },
    craftNote: {
      en: 'Counter-weighted paddle tips shift the center of gravity rearward, cutting nasal bridge pressure by 34%.',
      vi: 'Đuôi càng đối trọng dịch chuyển trọng tâm về sau, giảm 34% áp lực lên sống mũi khi đeo cả ngày.',
    },
    recommendedCamera: 'temple-profile',
    linkedTab: 'configurator',
    massSharePct: 6,
  },
};

export const DEFAULT_ATELIER_CONFIG: AtelierEditionConfig = {
  frameMaterialId: 'japanese-titanium',
  lensOpticId: 'zeiss-polarized',
  uvIndex: 6,
  analyzerAngleDeg: 90,
  glareEnvironmentId: 'mediterranean-ocean',
  engravingStyle: 'micro-laser',
  monogramText: 'T.V.T',
  bridgeMm: 20,
  lensWidthMm: 51,
  templeLengthMm: 145,
  pdMm: 64,
  vertexDistanceMm: 12,
  odSphereD: -2.5,
  odCylD: -0.5,
  odAxisDeg: 175,
  osSphereD: -2.25,
  osCylD: -0.25,
  osAxisDeg: 10,
  refractiveIndexId: 'high-167',
  selectedSerialNumber: 8,
};

export function getFrameMaterialSpec(id: AtelierFrameMaterialId): AtelierFrameMaterialSpec {
  return ATELIER_FRAME_MATERIALS.find((m) => m.id === id) ?? ATELIER_FRAME_MATERIALS[0];
}

export function getLensOpticSpec(id: AtelierLensOpticId): AtelierLensOpticSpec {
  return ATELIER_LENS_OPTICS.find((l) => l.id === id) ?? ATELIER_LENS_OPTICS[0];
}

export function sanitizeAtelierMonogram(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9.\- ]/g, '')
    .trim();
  return cleaned.slice(0, 12);
}

/**
 * Vertex distance compensation formula (standard spectacle vertex distance = 12 mm):
 *   F_eff = F / (1 - d * F), where d = (vertexDistanceMm - 12) / 1000 meters.
 */
export function computeVertexCompensatedPower(rawPowerD: number, vertexDistanceMm: number): number {
  const safePower = clamp(rawPowerD, -12, 8);
  if (Math.abs(safePower) < 1e-6) return 0;
  const dMeters = (clamp(vertexDistanceMm, 8, 20) - 12.0) / 1000.0;
  const denom = 1.0 - dMeters * safePower;
  if (Math.abs(denom) < 0.25) return round2(safePower);
  return round2(safePower / denom);
}

/**
 * Full 2D/3D Anthropometric Fit + Vertex-Compensated Diopter Lens-Edge Thickness Physics.
 * Shared 1:1 with .NET 10 MaisonVera.Domain.Atelier.AtelierBespokeEngine via golden_vectors.json.
 */
export function computeAnthropometricRxPhysics(config: AtelierEditionConfig): AnthropometricRxResult {
  const lensWidthMm = clamp(config.lensWidthMm, 44, 60);
  const bridgeMm = clamp(config.bridgeMm, 16, 26);
  const templeLengthMm = clamp(config.templeLengthMm, 134, 156);
  const pdMm = clamp(config.pdMm, 54, 74);
  const vertexDistanceMm = clamp(config.vertexDistanceMm, 10, 16);

  const framePdMm = round1(lensWidthMm + bridgeMm);
  const decentrationPerEyeMm = round2(Math.max(0, (framePdMm - pdMm) / 2.0));
  const effectiveSemiDiameterMm = round2(
    clamp(lensWidthMm / 2.0 + decentrationPerEyeMm * 0.45, 22.0, 33.0)
  );

  const odM2 = config.odSphereD + config.odCylD;
  const odRawDominantD = round2(Math.abs(odM2) >= Math.abs(config.odSphereD) ? odM2 : config.odSphereD);
  const osM2 = config.osSphereD + config.osCylD;
  const osRawDominantD = round2(Math.abs(osM2) >= Math.abs(config.osSphereD) ? osM2 : config.osSphereD);

  const odVertexCompensatedD = computeVertexCompensatedPower(odRawDominantD, vertexDistanceMm);
  const osVertexCompensatedD = computeVertexCompensatedPower(osRawDominantD, vertexDistanceMm);
  const peakPowerSigned =
    Math.abs(odVertexCompensatedD) >= Math.abs(osVertexCompensatedD)
      ? odVertexCompensatedD
      : osVertexCompensatedD;
  const peakCompensatedAbsD = round2(Math.abs(peakPowerSigned));

  const indexSpec =
    REFRACTIVE_INDEX_SPECS.find((s) => s.id === config.refractiveIndexId) ?? REFRACTIVE_INDEX_SPECS[2];
  const cr39Spec = REFRACTIVE_INDEX_SPECS[0];

  const computeThicknessForIndex = (
    signedPower: number,
    spec: (typeof REFRACTIVE_INDEX_SPECS)[number]
  ) => {
    const absP = Math.abs(signedPower);
    let centerMm = spec.minCenterThicknessMm;
    let edgeMm = spec.minCenterThicknessMm;
    if (absP >= 1e-6) {
      const rMm = (1000.0 * (spec.refractiveIndex - 1.0)) / absP;
      const hEff = Math.min(effectiveSemiDiameterMm, rMm * 0.98);
      const sag = (rMm - Math.sqrt(rMm * rMm - hEff * hEff)) * spec.asphericFactor;
      if (signedPower < 0) {
        centerMm = round2(spec.minCenterThicknessMm);
        edgeMm = round2(spec.minCenterThicknessMm + sag);
      } else {
        edgeMm = round2(spec.minEdgeThicknessMm);
        centerMm = round2(spec.minEdgeThicknessMm + sag);
      }
    }
    const avgT = (centerMm + edgeMm) / 2.0;
    const volumeCm3 = (Math.PI * effectiveSemiDiameterMm * effectiveSemiDiameterMm * avgT) / 1000.0;
    const singleWeightG = round1(volumeCm3 * spec.densityGcm3);
    return { centerMm, edgeMm, singleWeightG };
  };

  const odActive = computeThicknessForIndex(odVertexCompensatedD, indexSpec);
  const osActive = computeThicknessForIndex(osVertexCompensatedD, indexSpec);
  const odCr39 = computeThicknessForIndex(odVertexCompensatedD, cr39Spec);
  const osCr39 = computeThicknessForIndex(osVertexCompensatedD, cr39Spec);

  const centerThicknessMm = Math.max(odActive.centerMm, osActive.centerMm);
  const edgeThicknessMm = Math.max(odActive.edgeMm, osActive.edgeMm);
  const cr39EdgeThicknessMm = Math.max(odCr39.edgeMm, osCr39.edgeMm);
  const edgeThinningPctVs150 =
    cr39EdgeThicknessMm > 0
      ? round1(((cr39EdgeThicknessMm - edgeThicknessMm) / cr39EdgeThicknessMm) * 100.0)
      : 0;
  const fits4mmRim = edgeThicknessMm <= TITANIUM_RIM_DEPTH_MM + 0.05;
  const pairLensWeightG = round1(odActive.singleWeightG + osActive.singleWeightG);

  const prenticePrismDelta = round2((decentrationPerEyeMm / 10.0) * peakCompensatedAbsD);
  const withinAnsiZ80 = prenticePrismDelta <= 0.67 + 1e-6;

  // Anthropometric ergonomic fit score (penalizes excessive decentration, extreme vertex shift, or temple mismatch)
  const idealTempleMm = 140 + (pdMm - 60) * 0.7;
  const templeClearanceMm = round1(templeLengthMm - idealTempleMm);
  const decPenalty = Math.max(0, decentrationPerEyeMm - 2.0) * 4.2;
  const vertexPenalty = Math.abs(vertexDistanceMm - 12.0) * 1.4;
  const templePenalty = Math.max(0, Math.abs(templeClearanceMm) - 3.5) * 1.8;
  const fitScore = Math.round(clamp(100.0 - decPenalty - vertexPenalty - templePenalty, 62, 100));

  return {
    framePdMm,
    decentrationPerEyeMm,
    effectiveSemiDiameterMm,
    vertexShiftMm: round1(vertexDistanceMm - 12.0),
    odRawDominantD,
    osRawDominantD,
    odVertexCompensatedD,
    osVertexCompensatedD,
    peakCompensatedAbsD,
    centerThicknessMm,
    edgeThicknessMm,
    cr39EdgeThicknessMm,
    edgeThinningPctVs150,
    fits4mmRim,
    pairLensWeightG,
    prenticePrismDelta,
    withinAnsiZ80,
    fitScore,
    templeClearanceMm,
  };
}

/**
 * 380-780 nm Spectral Transmittance & Malus's Law Glare Attenuation Lab (41 samples, 10nm step),
 * synchronized 1:1 to OpticalLensSpectralGLSL shader uniforms and .NET 10 AtelierBespokeEngine.
 */
export function computeLensOpticalSpectrum(
  lensOpticId: AtelierLensOpticId,
  rawUvIndex: number,
  rawAnalyzerAngleDeg = 90,
  glareEnvId: AtelierEditionConfig['glareEnvironmentId'] = 'mediterranean-ocean'
): LensOpticalSpectrumReport {
  const spec = getLensOpticSpec(lensOpticId);
  const uvIndex = round1(clamp(rawUvIndex, 0, 11));
  const analyzerAngleDeg = round1(clamp(rawAnalyzerAngleDeg, 0, 90));
  const env = getGlareEnvironment(glareEnvId);
  const brewsterAngleDeg = computeBrewsterAngleDeg(env.refractiveIndexN2);

  const thetaRad = (analyzerAngleDeg * Math.PI) / 180.0;
  const cosTheta = Math.cos(thetaRad);
  const malusCosSquared = round3(cosTheta * cosTheta);

  const uvActivation = Math.pow(uvIndex / 11.0, 0.82);

  const evalSingleWavelength = (wl: number, mode: AtelierLensOpticId | 'baseline-ar'): number => {
    if (wl <= 390) return 0.1;
    if (wl === 400) return mode === 'blue-cut-ar' ? 0.2 : 0.4;

    const uvRamp = 1.0 / (1.0 + Math.exp(-(wl - 408.0) / 4.2));
    const baseAr = 98.4 * uvRamp;
    if (mode === 'baseline-ar') {
      return round1(clamp(baseAr, 0.2, 98.8));
    }
    if (mode === 'blue-cut-ar') {
      const hevNotch = 58.0 * Math.exp(-Math.pow((wl - 432.0) / 19.5, 2.0));
      const violetCut = 34.0 * Math.exp(-Math.pow((wl - 410.0) / 10.5, 2.0));
      return round1(clamp(baseAr - hevNotch - violetCut, 0.2, 97.8));
    }
    if (mode === 'zeiss-polarized') {
      // High-contrast amber drive curve: deep blue cut, warm peak 580-660nm
      const warmWindow = 29.0 * (1.0 / (1.0 + Math.exp(-(wl - 540.0) / 26.0)));
      const amberBoost = 6.5 * Math.exp(-Math.pow((wl - 605.0) / 44.0, 2.0));
      return round1(clamp((warmWindow + amberBoost + 3.0) * uvRamp, 0.1, 40.0));
    }
    if (mode === 'gradient-amber') {
      // Mid-point gradient transmittance: stronger amber-red warmth
      const warmCurve = 38.0 * (1.0 / (1.0 + Math.exp(-(wl - 525.0) / 30.0)));
      return round1(clamp((warmCurve + 5.5) * uvRamp, 0.1, 48.0));
    }
    // Photochromic UV: dynamically scales between indoor crystal (91.5%) and dark neutral eclipse (13.5%)
    const neutralScale = lerp(0.93, 0.14, uvActivation);
    const blueDip = (12.0 + 26.0 * uvActivation) * Math.exp(-Math.pow((wl - 438.0) / 28.0, 2.0));
    return round1(clamp(baseAr * neutralScale - blueDip * 0.25, 0.1, 93.0));
  };

  const samples: LensSpectralSample[] = [];
  for (let wl = 380; wl <= 780; wl += 10) {
    samples.push({
      wavelengthNm: wl,
      baselineArPct: evalSingleWavelength(wl, 'baseline-ar'),
      transmittancePct: evalSingleWavelength(wl, lensOpticId),
    });
  }

  const uvBand = samples.filter((s) => s.wavelengthNm <= 400);
  const uv400BlockPercent = round1(
    100.0 - uvBand.reduce((acc, s) => acc + s.transmittancePct, 0) / uvBand.length
  );

  const hevBand = samples.filter((s) => s.wavelengthNm >= 410 && s.wavelengthNm <= 450);
  const hevBlueCutPercent = round1(
    100.0 - hevBand.reduce((acc, s) => acc + s.transmittancePct, 0) / hevBand.length
  );

  let vltPercent = spec.baseVltPct;
  let glareAttenuationPercent = spec.baseGlareCutPct;
  let filterCategory: LensOpticalSpectrumReport['filterCategory'] = 'CAT 2';
  let shaderTopHex = spec.swatchHex;
  let shaderBottomHex = spec.bottomHex;
  let shaderArSheenHex = spec.arSheenHex;
  let shaderCausticHex = spec.causticHex;
  let shaderOpacity = 0.72;

  if (lensOpticId === 'zeiss-polarized') {
    const rMin = 1.0 - env.polarizedPeakAttenuationPercent / 100.0;
    const rMax = 1.0 - env.polarizedParallelAttenuationPercent / 100.0;
    const residual = rMin + (rMax - rMin) * malusCosSquared;
    glareAttenuationPercent = round1((1.0 - residual) * 100.0);
    vltPercent = 24.0;
    filterCategory = 'CAT 2';
    shaderOpacity = 0.78;
  } else if (lensOpticId === 'photochromic-uv') {
    vltPercent = round1(lerp(91.5, 13.5, uvActivation));
    glareAttenuationPercent = round1(lerp(22.0, 94.5, uvActivation));
    filterCategory =
      uvIndex <= 1.5 ? 'CAT 0' : uvIndex <= 4.5 ? 'CAT 1' : uvIndex <= 7.5 ? 'CAT 2' : 'CAT 3';
    shaderTopHex =
      uvActivation < 0.5
        ? lerpHex('#DDE4EB', '#7A624B', uvActivation * 2.0)
        : lerpHex('#7A624B', '#1B1A1E', (uvActivation - 0.5) * 2.0);
    shaderBottomHex =
      uvActivation < 0.5
        ? lerpHex('#CBD5DE', '#5E4936', uvActivation * 2.0)
        : lerpHex('#5E4936', '#101014', (uvActivation - 0.5) * 2.0);
    shaderArSheenHex = lerpHex('#84E2C1', '#D6AA6E', uvActivation);
    shaderCausticHex = lerpHex('#CBD8D5', '#684C32', uvActivation);
    shaderOpacity = round2(lerp(0.32, 0.9, uvActivation));
  } else if (lensOpticId === 'blue-cut-ar') {
    vltPercent = 89.4;
    glareAttenuationPercent = round1(env.arAttenuationPercent * 0.82);
    filterCategory = 'CAT 0';
    shaderOpacity = 0.34;
  } else {
    // gradient-amber
    vltPercent = 31.5;
    glareAttenuationPercent = round1(82.0 + 6.5 * (1.0 - malusCosSquared));
    filterCategory = 'CAT 2';
    shaderOpacity = 0.74;
  }

  return {
    lensOpticId,
    uvIndex,
    analyzerAngleDeg,
    brewsterAngleDeg,
    malusCosSquared,
    vltPercent,
    glareAttenuationPercent,
    uv400BlockPercent,
    hevBlueCutPercent,
    surfaceReflectancePercent: spec.surfaceReflectancePct,
    filterCategory,
    shaderTopHex,
    shaderBottomHex,
    shaderArSheenHex,
    shaderCausticHex,
    shaderOpacity,
    samples,
  };
}

/**
 * Live Itemized Bill of Materials (BOM) & Weight in Grams calculator.
 * Scales frame mass realistically with millimeter geometry (lens width, bridge, temple length).
 */
export function computeBespokeBomAndWeight(config: AtelierEditionConfig): BespokeBomSummary {
  const mat = getFrameMaterialSpec(config.frameMaterialId);
  const lens = getLensOpticSpec(config.lensOpticId);
  const rx = computeAnthropometricRxPhysics(config);
  const indexSpec =
    REFRACTIVE_INDEX_SPECS.find((s) => s.id === config.refractiveIndexId) ?? REFRACTIVE_INDEX_SPECS[2];

  // Geometric scaling factor relative to 51-20-145 flagship reference
  const sizeScale =
    1.0 +
    (clamp(config.lensWidthMm, 44, 60) - 51.0) * 0.012 +
    (clamp(config.bridgeMm, 16, 26) - 20.0) * 0.008 +
    (clamp(config.templeLengthMm, 134, 156) - 145.0) * 0.006;

  const frameChassisMassG = round1(mat.chassisMassG * sizeScale);
  const hardwareMassG = round1(mat.hardwareMassG + mat.nosepadMassG);
  const lensPairMassG = rx.pairLensWeightG;
  const totalMassGrams = round1(frameChassisMassG + hardwareMassG + lensPairMassG);

  const engravingUsd = ENGRAVING_SURCHARGE_USD[config.engravingStyle];
  const sanitizedMonogram =
    config.engravingStyle === 'none' ? '' : sanitizeAtelierMonogram(config.monogramText);

  const lines: BomLineItem[] = [
    {
      id: 'chassis',
      label: { en: `Chassis · ${mat.shortLabel.en}`, vi: `Khung Gọng · ${mat.shortLabel.vi}` },
      detail: mat.alloySpec,
      massGrams: frameChassisMassG,
      priceUsd: mat.basePriceUsd,
    },
    {
      id: 'hardware',
      label: {
        en: '5-Barrel Titanium Hinges & Aero Nosepads',
        vi: 'Bản Lề 5 Khớp Titan & Đệm Mũi Công Thái Học',
      },
      detail: {
        en: 'Interleaved 5-knuckle barrels, slotted micro-screws & gooseneck pad arms',
        vi: '5 khớp lồng ghép CNC, ốc vi mô và tay đệm mũi cổ ngỗng',
      },
      massGrams: hardwareMassG,
      priceUsd: 0,
    },
    {
      id: 'lens-optics',
      label: { en: `Optics · ${lens.shortLabel.en}`, vi: `Tròng Quang Học · ${lens.shortLabel.vi}` },
      detail: lens.coatingNote,
      massGrams: lensPairMassG,
      priceUsd: lens.surchargeUsd,
    },
    {
      id: 'rx-index',
      label: {
        en: `Aspheric Index ${indexSpec.code} Milling`,
        vi: `Mài Phi Cầu Chiết Suất ${indexSpec.code}`,
      },
      detail: {
        en: `Vertex ${config.vertexDistanceMm}mm · Peak Edge ${rx.edgeThicknessMm.toFixed(2)}mm · Abbe ${indexSpec.abbeValue}`,
        vi: `Đỉnh mắt ${config.vertexDistanceMm}mm · Viền ${rx.edgeThicknessMm.toFixed(2)}mm · Abbe ${indexSpec.abbeValue}`,
      },
      massGrams: 0,
      priceUsd: indexSpec.surchargeUsd,
    },
    {
      id: 'engraving',
      label: {
        en:
          config.engravingStyle === 'gold-18k-inlay'
            ? '18K Champagne Gold Temple Inlay'
            : config.engravingStyle === 'micro-laser'
            ? 'Inner-Temple Micro-Laser Monogram'
            : 'Unmarked Inner Temple',
        vi:
          config.engravingStyle === 'gold-18k-inlay'
            ? 'Khảm Vàng Champagne 18K Càng Kính'
            : config.engravingStyle === 'micro-laser'
            ? 'Khắc Laser Vi Mô Mặt Trong Càng'
            : 'Không Khắc Chữ Ký',
      },
      detail: {
        en: sanitizedMonogram ? `Engraving stamp: "${sanitizedMonogram}"` : 'Standard Sabae hallmark only',
        vi: sanitizedMonogram ? `Nội dung khắc: "${sanitizedMonogram}"` : 'Chỉ giữ dấu triện Sabae chuẩn',
      },
      massGrams: 0,
      priceUsd: engravingUsd,
    },
  ];

  const totalUsd = lines.reduce((sum, item) => sum + item.priceUsd, 0);
  const blueprintCode = `${Math.round(config.lensWidthMm)}-${Math.round(config.bridgeMm)}-${Math.round(config.templeLengthMm)}`;

  return {
    lines,
    totalMassGrams,
    frameChassisMassG,
    hardwareMassG,
    lensPairMassG,
    totalUsd,
    totalEur: convertFromUsd(totalUsd, 'EUR'),
    totalGbp: convertFromUsd(totalUsd, 'GBP'),
    totalVnd: convertFromUsd(totalUsd, 'VND'),
    sanitizedMonogram,
    blueprintCode,
  };
}

export function formatSerialCode(serialNumber: number): string {
  const n = Math.round(clamp(serialNumber, 1, 50));
  return `MV-MIL-${String(n).padStart(2, '0')}/50`;
}

export const INITIAL_RESERVED_SERIALS: readonly {
  readonly serialNumber: number;
  readonly lockId: string;
  readonly clientMask: string;
  readonly frameMaterialId: AtelierFrameMaterialId;
  readonly lensOpticId: AtelierLensOpticId;
  readonly reservedAtIso: string;
}[] = [
  { serialNumber: 1, lockId: 'MVL-2026-0001', clientMask: 'L. Visconti · Milano', frameMaterialId: 'champagne-gold', lensOpticId: 'zeiss-polarized', reservedAtIso: '2026-11-12T09:30:00Z' },
  { serialNumber: 2, lockId: 'MVL-2026-0002', clientMask: 'K. Takahashi · Tokyo', frameMaterialId: 'japanese-titanium', lensOpticId: 'blue-cut-ar', reservedAtIso: '2026-11-14T11:15:00Z' },
  { serialNumber: 3, lockId: 'MVL-2026-0003', clientMask: 'E. Laurent · Paris', frameMaterialId: 'mazzucchelli-tortoise', lensOpticId: 'gradient-amber', reservedAtIso: '2026-11-18T14:20:00Z' },
  { serialNumber: 7, lockId: 'MVL-2026-0007', clientMask: 'M. Bellini · Como', frameMaterialId: 'smoked-horn', lensOpticId: 'zeiss-polarized', reservedAtIso: '2026-11-21T16:45:00Z' },
  { serialNumber: 12, lockId: 'MVL-2026-0012', clientMask: 'A. Sterling · London', frameMaterialId: 'japanese-titanium', lensOpticId: 'photochromic-uv', reservedAtIso: '2026-11-24T10:05:00Z' },
  { serialNumber: 18, lockId: 'MVL-2026-0018', clientMask: 'N. Minh · Saigon', frameMaterialId: 'champagne-gold', lensOpticId: 'gradient-amber', reservedAtIso: '2026-11-26T08:50:00Z' },
  { serialNumber: 24, lockId: 'MVL-2026-0024', clientMask: 'S. Lindqvist · Zurich', frameMaterialId: 'mazzucchelli-tortoise', lensOpticId: 'blue-cut-ar', reservedAtIso: '2026-11-29T13:10:00Z' },
  { serialNumber: 33, lockId: 'MVL-2026-0033', clientMask: 'C. Moreau · Geneva', frameMaterialId: 'smoked-horn', lensOpticId: 'photochromic-uv', reservedAtIso: '2026-12-01T15:00:00Z' },
];

/**
 * Deterministic in-browser Mirror of .NET 10 Numbered Atelier Edition Reservation Lock
 * enforcing exact 201 Created / 200 Idempotent Replay / 409 Conflict semantics.
 */
export class AtelierEditionReservationTwin {
  private readonly slots = new Map<number, NumberedEditionSlot>();
  private readonly byIdempotencyKey = new Map<
    string,
    { fingerprint: string; response: EditionReserveResponse }
  >();

  public constructor() {
    for (let i = 1; i <= 50; i++) {
      this.slots.set(i, {
        serialNumber: i,
        serialCode: formatSerialCode(i),
        status: 'available',
      });
    }
    for (const seed of INITIAL_RESERVED_SERIALS) {
      this.slots.set(seed.serialNumber, {
        serialNumber: seed.serialNumber,
        serialCode: formatSerialCode(seed.serialNumber),
        status: 'reserved',
        lockId: seed.lockId,
        clientMask: seed.clientMask,
        frameMaterialId: seed.frameMaterialId,
        lensOpticId: seed.lensOpticId,
        reservedAtIso: seed.reservedAtIso,
      });
    }
  }

  public listSlots(): NumberedEditionSlot[] {
    return Array.from(this.slots.values()).sort((a, b) => a.serialNumber - b.serialNumber);
  }

  public getSlot(serialNumber: number): NumberedEditionSlot | undefined {
    return this.slots.get(serialNumber);
  }

  public tryReserve(req: EditionReserveRequest): EditionReserveResponse {
    const serial = Math.round(req.serialNumber);
    if (!Number.isInteger(serial) || serial < 1 || serial > 50) {
      return {
        httpStatus: 400,
        status: 'VALIDATION_ERROR',
        message: 'Serial number must be between 1 and 50 for the Via Montenapoleone Edition.',
        apiMode: 'deterministic-twin',
      };
    }

    const name = req.clientName.trim();
    const email = req.clientEmail.trim().toLowerCase();
    const key = req.idempotencyKey.trim();

    if (name.length < 2) {
      return {
        httpStatus: 400,
        status: 'VALIDATION_ERROR',
        message: 'Collector full name must be at least 2 characters.',
        apiMode: 'deterministic-twin',
      };
    }
    if (!email.includes('@') || email.length < 5) {
      return {
        httpStatus: 400,
        status: 'VALIDATION_ERROR',
        message: 'A valid collector email address is required.',
        apiMode: 'deterministic-twin',
      };
    }
    if (key.length < 6) {
      return {
        httpStatus: 400,
        status: 'VALIDATION_ERROR',
        message: 'Idempotency-Key must be at least 6 characters.',
        apiMode: 'deterministic-twin',
      };
    }

    const fingerprint = `${serial}|${email}|${req.config.frameMaterialId}|${req.config.lensOpticId}`;
    const prev = this.byIdempotencyKey.get(key);
    if (prev) {
      if (prev.fingerprint !== fingerprint) {
        return {
          httpStatus: 409,
          status: 'CONFLICT_409',
          message: `HTTP 409 Conflict: Idempotency-Key '${key}' is bound to a different edition serial or collector payload.`,
          apiMode: 'deterministic-twin',
        };
      }
      return {
        ...prev.response,
        httpStatus: 200,
        status: 'IDEMPOTENT_REPLAY',
        message: `HTTP 200 Idempotent Replay: ${formatSerialCode(serial)} remains locked under ${prev.response.certificateId}.`,
      };
    }

    const current = this.slots.get(serial);
    if (current && current.status === 'reserved') {
      return {
        httpStatus: 409,
        status: 'CONFLICT_409',
        message: `HTTP 409 Conflict: Serial ${current.serialCode} is already locked in the Milanese Vault (${current.lockId ?? 'ARCHIVED'}). Select an available edition number.`,
        slot: current,
        apiMode: 'deterministic-twin',
      };
    }

    const bom = computeBespokeBomAndWeight(req.config);
    const nameParts = name.split(/\s+/);
    const maskedName =
      nameParts.length > 1
        ? `${nameParts[0][0]}. ${nameParts[nameParts.length - 1]}`
        : name;
    const lockId = `MVL-2026-${String(serial).padStart(2, '0')}${String(Math.abs(hashString(key)) % 90 + 10)}`;
    const certId = `CERT-${formatSerialCode(serial).replace('/', '-')}-${lockId.slice(-4)}`;

    const lockedSlot: NumberedEditionSlot = {
      serialNumber: serial,
      serialCode: formatSerialCode(serial),
      status: 'reserved',
      lockId,
      clientMask: `${maskedName} · Private Client`,
      frameMaterialId: req.config.frameMaterialId,
      lensOpticId: req.config.lensOpticId,
      reservedAtIso: new Date().toISOString(),
      currency: req.currency,
      grandTotalUsd: bom.totalUsd,
    };

    this.slots.set(serial, lockedSlot);
    const created: EditionReserveResponse = {
      httpStatus: 201,
      status: 'CREATED',
      message: `HTTP 201 Created: Serial ${lockedSlot.serialCode} locked for ${name} (${certId}).`,
      certificateId: certId,
      slot: lockedSlot,
      apiMode: 'deterministic-twin',
    };
    this.byIdempotencyKey.set(key, { fingerprint, response: created });
    return created;
  }
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

/**
 * Seeds 3 curated contrasting bespoke editions so the Side-by-Side Comparator
 * starts immediately rich and interactive, while allowing live replacement/addition.
 */
export function createInitialComparisonSlots(): BespokeEditionComparisonSlot[] {
  const presets: { id: string; name: string; patch: Partial<AtelierEditionConfig> }[] = [
    {
      id: 'cmp-sabae-monolith',
      name: 'I. Sabae Titanium Drive',
      patch: {
        frameMaterialId: 'japanese-titanium',
        lensOpticId: 'zeiss-polarized',
        refractiveIndexId: 'high-167',
        selectedSerialNumber: 8,
      },
    },
    {
      id: 'cmp-milano-havana',
      name: 'II. Milano Havana Studio',
      patch: {
        frameMaterialId: 'mazzucchelli-tortoise',
        lensOpticId: 'blue-cut-ar',
        refractiveIndexId: 'high-167',
        selectedSerialNumber: 14,
      },
    },
    {
      id: 'cmp-montenapoleone-horn',
      name: 'III. Smoked Horn Eclipse',
      patch: {
        frameMaterialId: 'smoked-horn',
        lensOpticId: 'photochromic-uv',
        uvIndex: 9,
        refractiveIndexId: 'ultra-174',
        selectedSerialNumber: 21,
      },
    },
  ];

  return presets.map((p) => {
    const cfg: AtelierEditionConfig = { ...DEFAULT_ATELIER_CONFIG, ...p.patch };
    const bom = computeBespokeBomAndWeight(cfg);
    const rx = computeAnthropometricRxPhysics(cfg);
    const spec = computeLensOpticalSpectrum(cfg.lensOpticId, cfg.uvIndex, cfg.analyzerAngleDeg, cfg.glareEnvironmentId);
    return {
      slotId: p.id,
      name: p.name,
      savedAtIso: '2026-12-04T12:00:00Z',
      config: cfg,
      totalMassGrams: bom.totalMassGrams,
      totalUsd: bom.totalUsd,
      vltPercent: spec.vltPercent,
      glareAttenuationPercent: spec.glareAttenuationPercent,
      edgeThicknessMm: rx.edgeThicknessMm,
      fitScore: rx.fitScore,
    };
  });
}

export function buildComparisonSlotFromConfig(
  config: AtelierEditionConfig,
  customName?: string
): BespokeEditionComparisonSlot {
  const mat = getFrameMaterialSpec(config.frameMaterialId);
  const lens = getLensOpticSpec(config.lensOpticId);
  const bom = computeBespokeBomAndWeight(config);
  const rx = computeAnthropometricRxPhysics(config);
  const spec = computeLensOpticalSpectrum(
    config.lensOpticId,
    config.uvIndex,
    config.analyzerAngleDeg,
    config.glareEnvironmentId
  );

  return {
    slotId: `cmp-${config.frameMaterialId}-${config.lensOpticId}-${config.selectedSerialNumber}`,
    name: customName ?? `${mat.shortLabel.en} / ${lens.shortLabel.en}`,
    savedAtIso: new Date().toISOString(),
    config: { ...config },
    totalMassGrams: bom.totalMassGrams,
    totalUsd: bom.totalUsd,
    vltPercent: spec.vltPercent,
    glareAttenuationPercent: spec.glareAttenuationPercent,
    edgeThicknessMm: rx.edgeThicknessMm,
    fitScore: rx.fitScore,
  };
}

export function buildAtelierDossierJson(
  config: AtelierEditionConfig,
  currency: Currency,
  certificateId?: string,
  clientName?: string
): string {
  const mat = getFrameMaterialSpec(config.frameMaterialId);
  const lens = getLensOpticSpec(config.lensOpticId);
  const bom = computeBespokeBomAndWeight(config);
  const rx = computeAnthropometricRxPhysics(config);
  const spectrum = computeLensOpticalSpectrum(
    config.lensOpticId,
    config.uvIndex,
    config.analyzerAngleDeg,
    config.glareEnvironmentId
  );

  return JSON.stringify(
    {
      house: 'MAISON VERA MILANO · VIA MONTENAPOLEONE',
      certificateId: certificateId ?? `DRAFT-${formatSerialCode(config.selectedSerialNumber).replace('/', '-')}`,
      editionSerial: formatSerialCode(config.selectedSerialNumber),
      collector: clientName || 'Private Atelier Client',
      currency,
      formattedTotal: formatMoney(bom.totalUsd, currency),
      material: { id: mat.id, code: mat.code, name: mat.label.en, origin: mat.origin.en },
      lensOptics: {
        id: lens.id,
        code: lens.code,
        name: lens.label.en,
        vltPercent: spectrum.vltPercent,
        glareAttenuationPercent: spectrum.glareAttenuationPercent,
        uv400BlockPercent: spectrum.uv400BlockPercent,
        hevBlueCutPercent: spectrum.hevBlueCutPercent,
        filterCategory: spectrum.filterCategory,
      },
      anthropometry: {
        blueprintCode: bom.blueprintCode,
        lensWidthMm: config.lensWidthMm,
        bridgeMm: config.bridgeMm,
        templeLengthMm: config.templeLengthMm,
        pdMm: config.pdMm,
        vertexDistanceMm: config.vertexDistanceMm,
        odCompensatedD: rx.odVertexCompensatedD,
        osCompensatedD: rx.osVertexCompensatedD,
        peakEdgeThicknessMm: rx.edgeThicknessMm,
        fits4mmRim: rx.fits4mmRim,
        prenticePrismDelta: rx.prenticePrismDelta,
        fitScore: rx.fitScore,
      },
      bom: {
        totalMassGrams: bom.totalMassGrams,
        totalUsd: bom.totalUsd,
        totalEur: bom.totalEur,
        totalGbp: bom.totalGbp,
        totalVnd: bom.totalVnd,
        sanitizedMonogram: bom.sanitizedMonogram,
        lines: bom.lines.map((l) => ({
          id: l.id,
          item: l.label.en,
          massGrams: l.massGrams,
          priceUsd: l.priceUsd,
        })),
      },
    },
    null,
    2
  );
}

export function buildAtelierDossierMarkdown(
  config: AtelierEditionConfig,
  currency: Currency,
  locale: Locale,
  certificateId?: string,
  clientName?: string
): string {
  const mat = getFrameMaterialSpec(config.frameMaterialId);
  const lens = getLensOpticSpec(config.lensOpticId);
  const bom = computeBespokeBomAndWeight(config);
  const rx = computeAnthropometricRxPhysics(config);
  const spectrum = computeLensOpticalSpectrum(
    config.lensOpticId,
    config.uvIndex,
    config.analyzerAngleDeg,
    config.glareEnvironmentId
  );

  const lines = [
    `# MAISON VERA — Certificate of Authenticity & Bespoke Commission`,
    ``,
    `- **Atelier:** Via Montenapoleone, Milano / Sabae Milling Vault, Japan`,
    `- **Edition Serial:** \`${formatSerialCode(config.selectedSerialNumber)}\``,
    `- **Certificate Ref:** \`${certificateId ?? 'BESPOKE-DRAFT'}\``,
    `- **Collector:** ${clientName || 'Private Atelier Client'}`,
    `- **Valuation (${currency}):** **${formatMoney(bom.totalUsd, currency)}** (\`EUR €${bom.totalEur} | USD $${bom.totalUsd} | GBP £${bom.totalGbp} | VND ${bom.totalVnd.toLocaleString('en-US')} ₫\`)`,
    ``,
    `## 1. Materiality & Itemized Bill of Materials`,
    `| Component | Specification | Mass (g) | Valuation (${currency}) |`,
    `| :--- | :--- | ---: | ---: |`,
    ...bom.lines.map(
      (item) =>
        `| ${item.label[locale]} | ${item.detail[locale]} | ${item.massGrams.toFixed(1)} g | ${formatMoney(item.priceUsd, currency)} |`
    ),
    `| **TOTAL** | **${mat.code} / ${lens.code}** | **${bom.totalMassGrams.toFixed(1)} g** | **${formatMoney(bom.totalUsd, currency)}** |`,
    ``,
    `## 2. Anthropometric Fit & Vertex-Compensated Optical Rx`,
    `- **CAD Blueprint:** \`${bom.blueprintCode} mm\` (Lens ${config.lensWidthMm} mm · Bridge ${config.bridgeMm} mm · Temple ${config.templeLengthMm} mm)`,
    `- **Pupillary Distance (PD):** ${config.pdMm} mm · **Vertex Distance:** ${config.vertexDistanceMm} mm`,
    `- **Effective Power (OD / OS):** ${rx.odVertexCompensatedD.toFixed(2)} D / ${rx.osVertexCompensatedD.toFixed(2)} D`,
    `- **Peak Lens Edge Thickness:** ${rx.edgeThicknessMm.toFixed(2)} mm (${rx.edgeThinningPctVs150.toFixed(1)}% thinner vs CR-39 1.50 · Flush 4mm Rim: ${rx.fits4mmRim ? 'PASS' : 'STEP-UP'})`,
    `- **Prentice Prism:** ${rx.prenticePrismDelta.toFixed(2)}Δ (${rx.withinAnsiZ80 ? 'ANSI Z80.1 PASS' : 'SABAE CENTRATION'}) · **Fit Score:** ${rx.fitScore}%`,
    ``,
    `## 3. Spectral Optics & Polarization Attenuation (380-780 nm)`,
    `- **Visible Light Transmittance (VLT):** ${spectrum.vltPercent.toFixed(1)}% (${spectrum.filterCategory})`,
    `- **Horizontal Glare Attenuation:** -${spectrum.glareAttenuationPercent.toFixed(1)}% (Brewster ${spectrum.brewsterAngleDeg.toFixed(1)} deg · Analyzer ${spectrum.analyzerAngleDeg.toFixed(0)} deg)`,
    `- **UV400 Shielding:** ${spectrum.uv400BlockPercent.toFixed(1)}% · **HEV Blue-Cut (410-450 nm):** ${spectrum.hevBlueCutPercent.toFixed(1)}%`,
  ];

  return lines.join('\n');
}

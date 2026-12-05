import type { Currency, Locale, LocalizedText, RefractiveIndexId } from './commerce';

export type AtelierFrameMaterialId =
  | 'japanese-titanium'
  | 'mazzucchelli-tortoise'
  | 'smoked-horn'
  | 'champagne-gold';

export type AtelierLensOpticId =
  | 'zeiss-polarized'
  | 'photochromic-uv'
  | 'blue-cut-ar'
  | 'gradient-amber';

export type AtelierCameraMode =
  | 'hero'
  | 'macro-hinge'
  | 'exploded'
  | 'polarization-rig'
  | 'evening-spotlight'
  | 'temple-profile';

export type AtelierLightingPreset =
  | 'milan-daylight'
  | 'golden-atelier'
  | 'evening-spotlight';

export type AtelierPartId =
  | 'frame-front'
  | 'lens-left'
  | 'lens-right'
  | 'hinge-assembly'
  | 'nose-bridge'
  | 'temple-arm';

export type WorkbenchTabId =
  | 'part-inspector'
  | 'configurator'
  | 'fit-rx-cad'
  | 'spectral-lab'
  | 'comparator'
  | 'edition-reserve';

export type EngravingStyleId = 'none' | 'micro-laser' | 'gold-18k-inlay';

export type ApiConnectionMode = 'live' | 'deterministic-twin';

export interface AtelierFrameMaterialSpec {
  readonly id: AtelierFrameMaterialId;
  readonly code: string;
  readonly label: LocalizedText;
  readonly shortLabel: LocalizedText;
  readonly origin: LocalizedText;
  readonly alloySpec: LocalizedText;
  readonly densityGcm3: number;
  readonly chassisMassG: number;
  readonly hardwareMassG: number;
  readonly nosepadMassG: number;
  readonly basePriceUsd: number;
  readonly swatchHex: string;
  readonly secondaryHex: string;
  readonly metalness: number;
  readonly roughness: number;
  readonly isTranslucentAcetate: boolean;
}

export interface AtelierLensOpticSpec {
  readonly id: AtelierLensOpticId;
  readonly code: string;
  readonly label: LocalizedText;
  readonly shortLabel: LocalizedText;
  readonly coatingNote: LocalizedText;
  readonly swatchHex: string;
  readonly bottomHex: string;
  readonly arSheenHex: string;
  readonly causticHex: string;
  readonly surchargeUsd: number;
  readonly isPolarized: boolean;
  readonly isPhotochromic: boolean;
  readonly isGradient: boolean;
  readonly baseVltPct: number;
  readonly baseGlareCutPct: number;
  readonly baseHevCutPct: number;
  readonly surfaceReflectancePct: number;
}

export interface AtelierPartCraftSpec {
  readonly id: AtelierPartId;
  readonly code: string;
  readonly label: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly tolerance: string;
  readonly origin: LocalizedText;
  readonly craftNote: LocalizedText;
  readonly recommendedCamera: AtelierCameraMode;
  readonly linkedTab: WorkbenchTabId;
  readonly massSharePct: number;
}

export interface AtelierEditionConfig {
  readonly frameMaterialId: AtelierFrameMaterialId;
  readonly lensOpticId: AtelierLensOpticId;
  readonly uvIndex: number; // 0..11
  readonly analyzerAngleDeg: number; // 0..90 (Malus polarizer angle)
  readonly glareEnvironmentId: 'mediterranean-ocean' | 'rain-night-highway' | 'alpine-snow';
  readonly engravingStyle: EngravingStyleId;
  readonly monogramText: string;
  readonly bridgeMm: number; // 17..24
  readonly lensWidthMm: number; // 46..56
  readonly templeLengthMm: number; // 138..152
  readonly pdMm: number; // 54..74
  readonly vertexDistanceMm: number; // 10..16 (standard 12mm)
  readonly odSphereD: number; // -10..+6
  readonly odCylD: number; // -4..0
  readonly odAxisDeg: number; // 0..180
  readonly osSphereD: number;
  readonly osCylD: number;
  readonly osAxisDeg: number;
  readonly refractiveIndexId: RefractiveIndexId;
  readonly selectedSerialNumber: number; // 1..50
}

export interface BomLineItem {
  readonly id: string;
  readonly label: LocalizedText;
  readonly detail: LocalizedText;
  readonly massGrams: number;
  readonly priceUsd: number;
}

export interface BespokeBomSummary {
  readonly lines: readonly BomLineItem[];
  readonly totalMassGrams: number;
  readonly frameChassisMassG: number;
  readonly hardwareMassG: number;
  readonly lensPairMassG: number;
  readonly totalUsd: number;
  readonly totalEur: number;
  readonly totalGbp: number;
  readonly totalVnd: number;
  readonly sanitizedMonogram: string;
  readonly blueprintCode: string;
}

export interface AnthropometricRxResult {
  readonly framePdMm: number;
  readonly decentrationPerEyeMm: number;
  readonly effectiveSemiDiameterMm: number;
  readonly vertexShiftMm: number;
  readonly odRawDominantD: number;
  readonly osRawDominantD: number;
  readonly odVertexCompensatedD: number;
  readonly osVertexCompensatedD: number;
  readonly peakCompensatedAbsD: number;
  readonly centerThicknessMm: number;
  readonly edgeThicknessMm: number;
  readonly cr39EdgeThicknessMm: number;
  readonly edgeThinningPctVs150: number;
  readonly fits4mmRim: boolean;
  readonly pairLensWeightG: number;
  readonly prenticePrismDelta: number;
  readonly withinAnsiZ80: boolean;
  readonly fitScore: number;
  readonly templeClearanceMm: number;
}

export interface LensSpectralSample {
  readonly wavelengthNm: number;
  readonly transmittancePct: number;
  readonly baselineArPct: number;
}

export interface LensOpticalSpectrumReport {
  readonly lensOpticId: AtelierLensOpticId;
  readonly uvIndex: number;
  readonly analyzerAngleDeg: number;
  readonly brewsterAngleDeg: number;
  readonly malusCosSquared: number;
  readonly vltPercent: number;
  readonly glareAttenuationPercent: number;
  readonly uv400BlockPercent: number;
  readonly hevBlueCutPercent: number;
  readonly surfaceReflectancePercent: number;
  readonly filterCategory: 'CAT 0' | 'CAT 1' | 'CAT 2' | 'CAT 3';
  readonly shaderTopHex: string;
  readonly shaderBottomHex: string;
  readonly shaderArSheenHex: string;
  readonly shaderCausticHex: string;
  readonly shaderOpacity: number;
  readonly samples: readonly LensSpectralSample[];
}

export interface BespokeEditionComparisonSlot {
  readonly slotId: string;
  readonly name: string;
  readonly savedAtIso: string;
  readonly config: AtelierEditionConfig;
  readonly totalMassGrams: number;
  readonly totalUsd: number;
  readonly vltPercent: number;
  readonly glareAttenuationPercent: number;
  readonly edgeThicknessMm: number;
  readonly fitScore: number;
}

export interface NumberedEditionSlot {
  readonly serialNumber: number; // 1..50
  readonly serialCode: string; // e.g. MV-MIL-07/50
  readonly status: 'available' | 'reserved';
  readonly lockId?: string;
  readonly clientMask?: string;
  readonly frameMaterialId?: AtelierFrameMaterialId;
  readonly lensOpticId?: AtelierLensOpticId;
  readonly reservedAtIso?: string;
  readonly currency?: Currency;
  readonly grandTotalUsd?: number;
}

export interface EditionReserveRequest {
  readonly serialNumber: number;
  readonly clientName: string;
  readonly clientEmail: string;
  readonly currency: Currency;
  readonly idempotencyKey: string;
  readonly config: AtelierEditionConfig;
}

export interface EditionReserveResponse {
  readonly httpStatus: 201 | 200 | 409 | 400;
  readonly status: 'CREATED' | 'IDEMPOTENT_REPLAY' | 'CONFLICT_409' | 'VALIDATION_ERROR';
  readonly message: string;
  readonly certificateId?: string;
  readonly slot?: NumberedEditionSlot;
  readonly apiMode: ApiConnectionMode;
}

export interface MeasurementRuler2D {
  readonly id: string;
  readonly startMm: readonly [number, number];
  readonly endMm: readonly [number, number];
  readonly distanceMm: number;
}

export interface AtelierStudioTelemetry {
  readonly locale: Locale;
  readonly currency: Currency;
  readonly apiMode: ApiConnectionMode;
}

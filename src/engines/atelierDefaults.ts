import type { AtelierEditionConfig } from '../types/atelierWorkbench';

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

export function formatSerialCode(serialNumber: number): string {
  const clamped = Number.isFinite(serialNumber)
    ? Math.max(1, Math.min(50, serialNumber))
    : 1;
  const n = Math.round(clamped);
  return `MV-MIL-${String(n).padStart(2, '0')}/50`;
}

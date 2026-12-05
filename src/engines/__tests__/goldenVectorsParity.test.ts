import { describe, expect, it } from 'vitest';
import goldenVectors from '../../../tests/golden_vectors.json';
import {
  AtelierEditionReservationTwin,
  buildAtelierDossierJson,
  buildAtelierDossierMarkdown,
  buildComparisonSlotFromConfig,
  computeAnthropometricRxPhysics,
  computeBespokeBomAndWeight,
  computeLensOpticalSpectrum,
  computeVertexCompensatedPower,
  createInitialComparisonSlots,
  DEFAULT_ATELIER_CONFIG,
  formatSerialCode,
} from '../atelierBespokeEngine';
import { convertFromUsd, formatMoney } from '../currency';
import { detectApiConnectionMode } from '../apiClient';
import type { Currency, RefractiveIndexId } from '../../types/commerce';
import type {
  AtelierEditionConfig,
  AtelierFrameMaterialId,
  AtelierLensOpticId,
  EngravingStyleId,
} from '../../types/atelierWorkbench';

describe('Wave 11 shared golden_vectors.json cross-language parity (TS <-> .NET 10)', () => {
  it('matches all multi-currency EUR/USD/VND/GBP conversion vectors exactly', () => {
    for (const vec of goldenVectors.currencyVectors) {
      expect(convertFromUsd(vec.amountUsd, vec.currency as Currency)).toBe(vec.expectedAmount);
    }
    expect(formatMoney(875, 'EUR')).toBe('€805');
    expect(formatMoney(875, 'GBP')).toBe('£691.25');
    expect(formatMoney(875, 'USD')).toBe('$875');
    expect(formatMoney(875, 'VND')).toBe('22,225,000 ₫');
  });

  it.each(goldenVectors.anthropometricRxVectors)(
    'matches anthropometric Rx, vertex compensation, sagitta edge thickness, BOM & mass vector: $id',
    (vec) => {
      const cfg: AtelierEditionConfig = {
        ...DEFAULT_ATELIER_CONFIG,
        frameMaterialId: vec.input.frameMaterialId as AtelierFrameMaterialId,
        lensOpticId: vec.input.lensOpticId as AtelierLensOpticId,
        engravingStyle: vec.input.engravingStyle as EngravingStyleId,
        monogramText: vec.input.monogramText,
        lensWidthMm: vec.input.lensWidthMm,
        bridgeMm: vec.input.bridgeMm,
        templeLengthMm: vec.input.templeLengthMm,
        pdMm: vec.input.pdMm,
        vertexDistanceMm: vec.input.vertexDistanceMm,
        odSphereD: vec.input.odSphereD,
        odCylD: vec.input.odCylD,
        osSphereD: vec.input.osSphereD,
        osCylD: vec.input.osCylD,
        refractiveIndexId: vec.input.refractiveIndexId as RefractiveIndexId,
      };

      const rx = computeAnthropometricRxPhysics(cfg);
      const bom = computeBespokeBomAndWeight(cfg);

      expect(rx.framePdMm).toBe(vec.expected.framePdMm);
      expect(rx.decentrationPerEyeMm).toBe(vec.expected.decentrationPerEyeMm);
      expect(rx.effectiveSemiDiameterMm).toBe(vec.expected.effectiveSemiDiameterMm);
      expect(rx.odVertexCompensatedD).toBe(vec.expected.odVertexCompensatedD);
      expect(rx.osVertexCompensatedD).toBe(vec.expected.osVertexCompensatedD);
      expect(rx.centerThicknessMm).toBe(vec.expected.centerThicknessMm);
      expect(rx.edgeThicknessMm).toBe(vec.expected.edgeThicknessMm);
      expect(rx.pairLensWeightG).toBe(vec.expected.pairLensWeightG);
      expect(rx.prenticePrismDelta).toBe(vec.expected.prenticePrismDelta);
      expect(rx.withinAnsiZ80).toBe(vec.expected.withinAnsiZ80);
      expect(rx.fits4mmRim).toBe(vec.expected.fits4mmRim);
      expect(bom.totalUsd).toBe(vec.expected.totalUsd);
      expect(bom.totalMassGrams).toBe(vec.expected.totalMassGrams);
    }
  );

  it.each(goldenVectors.spectralOpticsVectors)(
    'matches 380-780nm spectral transmittance & Malus polarization vector: $id',
    (vec) => {
      const report = computeLensOpticalSpectrum(
        vec.lensOpticId as AtelierLensOpticId,
        vec.uvIndex,
        vec.analyzerAngleDeg,
        vec.glareEnvironmentId as AtelierEditionConfig['glareEnvironmentId']
      );

      expect(report.vltPercent).toBe(vec.expectedVltPercent);
      expect(report.glareAttenuationPercent).toBe(vec.expectedGlareAttenuationPercent);
      expect(report.malusCosSquared).toBe(vec.expectedMalusCosSquared);
      expect(report.brewsterAngleDeg).toBe(vec.expectedBrewsterAngleDeg);
      expect(report.filterCategory).toBe(vec.expectedFilterCategory);
      expect(report.samples).toHaveLength(vec.expectedSampleCount);
      expect(report.samples[0].wavelengthNm).toBe(380);
      expect(report.samples[40].wavelengthNm).toBe(780);
      expect(report.uv400BlockPercent).toBeGreaterThanOrEqual(99.5);
    }
  );

  it('enforces exact 201 Created -> 200 Idempotent Replay -> 409 Conflict serial lock protocol', () => {
    const twin = new AtelierEditionReservationTwin();
    const { preLockedSerial, openSerial, expectedCreatedHttpStatus, expectedReplayHttpStatus, expectedConflictHttpStatus } =
      goldenVectors.editionSerialLockProtocol;

    // 1. Pre-locked archival serial immediately yields 409 Conflict
    const preConflict = twin.tryReserve({
      serialNumber: preLockedSerial,
      clientName: 'Contending Collector',
      clientEmail: 'collector@milan.it',
      currency: 'EUR',
      idempotencyKey: 'idem-prelocked-007',
      config: DEFAULT_ATELIER_CONFIG,
    });
    expect(preConflict.httpStatus).toBe(expectedConflictHttpStatus);
    expect(preConflict.status).toBe('CONFLICT_409');

    // 2. Open serial reserves cleanly with 201 Created
    const created = twin.tryReserve({
      serialNumber: openSerial,
      clientName: 'Truong Van Tinh',
      clientEmail: 'tinh@maisonvera.it',
      currency: 'EUR',
      idempotencyKey: 'idem-open-019-alpha',
      config: DEFAULT_ATELIER_CONFIG,
    });
    expect(created.httpStatus).toBe(expectedCreatedHttpStatus);
    expect(created.status).toBe('CREATED');
    expect(created.slot?.serialCode).toBe(formatSerialCode(openSerial));

    // 3. Same Idempotency-Key + payload returns 200 Idempotent Replay
    const replay = twin.tryReserve({
      serialNumber: openSerial,
      clientName: 'Truong Van Tinh',
      clientEmail: 'tinh@maisonvera.it',
      currency: 'EUR',
      idempotencyKey: 'idem-open-019-alpha',
      config: DEFAULT_ATELIER_CONFIG,
    });
    expect(replay.httpStatus).toBe(expectedReplayHttpStatus);
    expect(replay.status).toBe('IDEMPOTENT_REPLAY');

    // 4. Contending buyer attempting same serial with different key triggers 409 Conflict
    const contend = twin.tryReserve({
      serialNumber: openSerial,
      clientName: 'Second Buyer',
      clientEmail: 'second@paris.fr',
      currency: 'GBP',
      idempotencyKey: 'idem-open-019-beta',
      config: DEFAULT_ATELIER_CONFIG,
    });
    expect(contend.httpStatus).toBe(expectedConflictHttpStatus);
    expect(contend.status).toBe('CONFLICT_409');
  });

  it('verifies vertex compensation, 3-edition comparator, JSON/MD exports & deterministic-twin default', () => {
    expect(computeVertexCompensatedPower(-6.0, 12)).toBe(-6.0);
    expect(computeVertexCompensatedPower(-6.0, 15)).toBe(-5.89);
    expect(computeVertexCompensatedPower(5.0, 15)).toBe(5.08);

    const slots = createInitialComparisonSlots();
    expect(slots).toHaveLength(3);
    const custom = buildComparisonSlotFromConfig(DEFAULT_ATELIER_CONFIG, 'Custom Gold');
    expect(custom.name).toBe('Custom Gold');
    expect(custom.totalMassGrams).toBeGreaterThan(20);

    const jsonDoc = JSON.parse(buildAtelierDossierJson(DEFAULT_ATELIER_CONFIG, 'EUR', 'CERT-08'));
    expect(jsonDoc.editionSerial).toBe('MV-MIL-08/50');
    expect(jsonDoc.bom.totalUsd).toBe(875);

    const mdDoc = buildAtelierDossierMarkdown(DEFAULT_ATELIER_CONFIG, 'GBP', 'en', 'CERT-08');
    expect(mdDoc).toContain('MAISON VERA');
    expect(mdDoc).toContain('MV-MIL-08/50');
    expect(mdDoc).toContain('£691.25');

    expect(detectApiConnectionMode()).toBe('deterministic-twin');
  });
});

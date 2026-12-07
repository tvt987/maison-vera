import React, { useDeferredValue, useMemo } from 'react';
import { Award, Check, Columns3, Eye, Ruler, ShieldCheck } from 'lucide-react';
import {
  computeAnthropometricRxPhysics,
  computeBespokeBomAndWeight,
  computeLensOpticalSpectrum,
  formatSerialCode,
  getFrameMaterialSpec,
  getLensOpticSpec,
} from '../engines/atelierBespokeEngine';
import { formatMoney } from '../engines/currency';
import type {
  AtelierCameraMode,
  AtelierEditionConfig,
  BespokeEditionComparisonSlot,
} from '../types/atelierWorkbench';
import type { Currency, Locale } from '../types/commerce';
import { AtelierCadBlueprintSvg } from './AtelierCadBlueprintSvg';
import { AtelierSpectralSvg } from './AtelierSpectralSvg';

interface AtelierDeepLabsBandProps {
  config: AtelierEditionConfig;
  locale: Locale;
  currency: Currency;
  comparisonSlots: readonly BespokeEditionComparisonSlot[];
  onLoadComparisonSlot: (slot: BespokeEditionComparisonSlot) => void;
  onSaveComparisonSlot: (idx: number) => void;
  onCameraModeChange: (mode: AtelierCameraMode) => void;
  onOpenCertificate: () => void;
}

/**
 * Below-the-fold full-width Milanese Technical & Collector Workbench Band
 * synced live 1:1 with the persistent full-bleed 3D Vitrine Stage above.
 */
export const AtelierDeepLabsBand: React.FC<AtelierDeepLabsBandProps> = ({
  config,
  locale,
  currency,
  comparisonSlots,
  onLoadComparisonSlot,
  onSaveComparisonSlot,
  onCameraModeChange,
  onOpenCertificate,
}) => {
  const deferredConfig = useDeferredValue(config);
  const rx = useMemo(() => computeAnthropometricRxPhysics(deferredConfig), [deferredConfig]);
  const bom = useMemo(() => computeBespokeBomAndWeight(deferredConfig), [deferredConfig]);
  const spectrum = useMemo(
    () =>
      computeLensOpticalSpectrum(
        deferredConfig.lensOpticId,
        deferredConfig.uvIndex,
        deferredConfig.analyzerAngleDeg,
        deferredConfig.glareEnvironmentId
      ),
    [
      deferredConfig.lensOpticId,
      deferredConfig.uvIndex,
      deferredConfig.analyzerAngleDeg,
      deferredConfig.glareEnvironmentId,
    ]
  );

  const lightestMass = Math.min(...comparisonSlots.map((s) => s.totalMassGrams));
  const bestGlare = Math.max(...comparisonSlots.map((s) => s.glareAttenuationPercent));
  const thinnestEdge = Math.min(...comparisonSlots.map((s) => s.edgeThicknessMm));

  return (
    <section
      id="atelier-engineering-dossier"
      className="border-t border-[#DFC082]/25 bg-[#110F0D] px-4 py-10 text-[#F7F3EB] sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1440px] space-y-10">
        {/* Band 1: Full-Width Technical CAD Blueprint + 380-780nm Spectral Lab */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="border border-white/12 bg-[#161412] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#E5C98E]">
                  <Ruler size={12} />
                  <span>
                    {locale === 'en'
                      ? 'SABAE MILLIMETER CAD & VERTEX RX PHYSICS'
                      : 'BẢN VẼ CAD SABAE & VẬT LÝ QUANG HỌC ĐỈNH MẮT'}
                  </span>
                </div>
                <h2 className="mt-1 font-serif-editorial text-2xl text-[#FAF7F2]">
                  {locale === 'en'
                    ? 'Anthropometric Fit & Lens-Edge Sagitta Studio'
                    : 'Phân Tích Công Thái Học & Độ Dày Viền Tròng'}
                </h2>
              </div>
              <span className="border border-[#E5C98E]/40 bg-[#231D15] px-2.5 py-1 font-mono-tech text-[10px] text-[#F5DCAA]">
                {bom.blueprintCode} mm · FIT {rx.fitScore}%
              </span>
            </div>

            <AtelierCadBlueprintSvg config={config} rx={rx} locale={locale} />

            <div className="mt-3 grid grid-cols-2 gap-2 font-mono-tech text-[10px] sm:grid-cols-4">
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">VERTEX F_EFF</div>
                <div className="mt-0.5 text-xs font-semibold text-[#FAF7F2]">
                  {rx.odVertexCompensatedD.toFixed(2)} D
                </div>
              </div>
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">EDGE THINNING</div>
                <div className="mt-0.5 text-xs font-semibold text-[#6EDBB5]">
                  -{rx.edgeThinningPctVs150.toFixed(1)}%
                </div>
              </div>
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">PRENTICE PRISM</div>
                <div className="mt-0.5 text-xs font-semibold text-[#E5C98E]">
                  {rx.prenticePrismDelta.toFixed(2)}Δ
                </div>
              </div>
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">TOTAL MASS</div>
                <div className="mt-0.5 text-xs font-semibold text-[#FAF7F2]">
                  {bom.totalMassGrams.toFixed(1)} g
                </div>
              </div>
            </div>
          </div>

          <div className="border border-white/12 bg-[#161412] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#E5C98E]">
                  <ShieldCheck size={12} />
                  <span>
                    {locale === 'en'
                      ? 'ZEISS SPECTROPHOTOMETRY & BREWSTER GLARE LAB'
                      : 'QUANG PHỔ KẾ ZEISS & PHÒNG PHÂN CỰC BREWSTER'}
                  </span>
                </div>
                <h2 className="mt-1 font-serif-editorial text-2xl text-[#FAF7F2]">
                  {locale === 'en'
                    ? '380-780 nm Transmittance & Polarization Curve'
                    : 'Đường Cong Truyền Sáng 380-780 nm & Khử Chói'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCameraModeChange('polarization-rig');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 border border-[#E5C98E]/60 bg-[#251E15] px-2.5 py-1 font-mono-tech text-[9.5px] uppercase text-[#F5DCAA] hover:bg-[#E5C98E] hover:text-[#12100E]"
              >
                <Eye size={11} />
                <span>{locale === 'en' ? '3D Polarizer Rig' : 'Bàn Phân Cực 3D'}</span>
              </button>
            </div>

            <AtelierSpectralSvg spectrum={spectrum} locale={locale} />

            <div className="mt-3 grid grid-cols-2 gap-2 font-mono-tech text-[10px] sm:grid-cols-4">
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">VLT CATEGORY</div>
                <div className="mt-0.5 text-xs font-semibold text-[#FAF7F2]">
                  {spectrum.vltPercent.toFixed(1)}% · {spectrum.filterCategory}
                </div>
              </div>
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">GLARE CUT</div>
                <div className="mt-0.5 text-xs font-semibold text-[#E5C98E]">
                  -{spectrum.glareAttenuationPercent.toFixed(1)}%
                </div>
              </div>
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">BREWSTER θ_B</div>
                <div className="mt-0.5 text-xs font-semibold text-[#FAF7F2]">
                  {spectrum.brewsterAngleDeg.toFixed(1)}°
                </div>
              </div>
              <div className="border border-white/10 bg-[#100E0C] p-2.5">
                <div className="text-[8.5px] text-[#B8AFA0]">AR REFL</div>
                <div className="mt-0.5 text-xs font-semibold text-[#6EDBB5]">
                  {spectrum.surfaceReflectancePercent.toFixed(2)}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Band 2: Full 3-Bespoke-Edition Side-by-Side Comparison Table */}
        <div className="border border-white/12 bg-[#161412] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#E5C98E]">
                <Columns3 size={12} />
                <span>
                  {locale === 'en'
                    ? 'SIDE-BY-SIDE COLLECTOR BENCHMARK'
                    : 'SO SÁNH TRỰC QUAN 3 PHIÊN BẢN CHẾ TÁC'}
                </span>
              </div>
              <h2 className="mt-1 font-serif-editorial text-2xl text-[#FAF7F2]">
                {locale === 'en'
                  ? '3-Bespoke-Edition Atelier Comparator'
                  : 'Bảng Đối Chiếu 3 Cấu Hình Bespoke'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenCertificate}
              className="inline-flex items-center gap-1.5 border border-[#E5C98E] bg-[#E5C98E] px-3.5 py-2 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-[#12100E] hover:opacity-90"
            >
              <Award size={12} />
              <span>
                {locale === 'en'
                  ? 'Generate Branded A4 Certificate PDF'
                  : 'Xuất Chứng Nhận A4 PDF'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {comparisonSlots.map((slot, idx) => {
              const mat = getFrameMaterialSpec(slot.config.frameMaterialId);
              const lens = getLensOpticSpec(slot.config.lensOpticId);
              const isLightest = slot.totalMassGrams <= lightestMass + 0.05;
              const isBestGlare = slot.glareAttenuationPercent >= bestGlare - 0.05;
              const isThinnest = slot.edgeThicknessMm <= thinnestEdge + 0.02;

              return (
                <div key={slot.slotId + idx} className="flex flex-col justify-between border border-white/14 bg-[#12100E] p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#E5C98E]">
                          {formatSerialCode(slot.config.selectedSerialNumber)}
                        </span>
                        <h3 className="font-serif-editorial text-xl text-[#FAF7F2]">{slot.name}</h3>
                      </div>
                      <span className="font-mono-tech text-sm font-semibold text-[#E5C98E]">
                        {formatMoney(slot.totalUsd, currency)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1 font-mono-tech text-[8.5px] uppercase">
                      {isLightest && (
                        <span className="inline-flex items-center gap-1 border border-[#6EDBB5]/50 bg-[#142921] px-1.5 py-0.5 text-[#8AEBC8]">
                          <Check size={9} /> LIGHTEST
                        </span>
                      )}
                      {isBestGlare && (
                        <span className="inline-flex items-center gap-1 border border-[#E5C98E]/50 bg-[#292116] px-1.5 py-0.5 text-[#F5DCAA]">
                          <Check size={9} /> MAX GLARE CUT
                        </span>
                      )}
                      {isThinnest && (
                        <span className="inline-flex items-center gap-1 border border-[#8BC0FF]/50 bg-[#142030] px-1.5 py-0.5 text-[#A8D0FF]">
                          <Check size={9} /> THINNEST EDGE
                        </span>
                      )}
                    </div>

                    <dl className="mt-3 space-y-1.5 border-t border-white/10 pt-3 font-mono-tech text-[10px]">
                      <div className="flex justify-between">
                        <dt className="text-[#B8AFA0]">CHASSIS</dt>
                        <dd className="text-[#FAF7F2]">{mat.shortLabel[locale]}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#B8AFA0]">OPTICS</dt>
                        <dd className="text-[#FAF7F2]">{lens.shortLabel[locale]}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#B8AFA0]">TOTAL MASS</dt>
                        <dd className="text-[#FAF7F2]">{slot.totalMassGrams.toFixed(1)} g</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#B8AFA0]">VLT / GLARE CUT</dt>
                        <dd className="text-[#E5C98E]">
                          {slot.vltPercent.toFixed(1)}% / -{slot.glareAttenuationPercent.toFixed(1)}%
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#B8AFA0]">LENS EDGE / FIT</dt>
                        <dd className="text-[#FAF7F2]">
                          {slot.edgeThicknessMm.toFixed(2)} mm · {slot.fitScore}%
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex gap-2 font-mono-tech text-[9.5px] uppercase">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadComparisonSlot(slot);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex-1 border border-[#E5C98E] bg-[#E5C98E] py-1.5 font-semibold text-[#12100E] hover:opacity-90"
                    >
                      {locale === 'en' ? 'Inspect in 3D' : 'Xem Trên 3D'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveComparisonSlot(idx)}
                      className="border border-white/20 bg-[#191614] px-2.5 py-1.5 text-[#DFD8CC] hover:border-[#E5C98E]"
                    >
                      {locale === 'en' ? 'Overwrite' : 'Cập Nhật'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

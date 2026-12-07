import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Columns3,
  Crosshair,
  Download,
  FileCode,
  FileText,
  Lock,
  Ruler,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  ATELIER_FRAME_MATERIALS,
  ATELIER_LENS_OPTICS,
  ATELIER_PART_SPECS,
  buildAtelierDossierJson,
  buildAtelierDossierMarkdown,
  computeAnthropometricRxPhysics,
  computeBespokeBomAndWeight,
  computeLensOpticalSpectrum,
  formatSerialCode,
  getFrameMaterialSpec,
  getLensOpticSpec,
  sanitizeAtelierMonogram,
} from '../engines/atelierBespokeEngine';
import { formatMoney, SUPPORTED_CURRENCIES } from '../engines/currency';
import { GLARE_ENVIRONMENTS } from '../engines/glareOpticsEngine';
import { REFRACTIVE_INDEX_SPECS } from '../engines/prescriptionOpticalEngine';
import type {
  ApiConnectionMode,
  AtelierCameraMode,
  AtelierEditionConfig,
  AtelierPartId,
  BespokeEditionComparisonSlot,
  EditionReserveResponse,
  EngravingStyleId,
  NumberedEditionSlot,
  WorkbenchTabId,
} from '../types/atelierWorkbench';
import type { Currency, Locale, RefractiveIndexId } from '../types/commerce';
import { AtelierCadBlueprintSvg } from './AtelierCadBlueprintSvg';
import { AtelierSpectralSvg } from './AtelierSpectralSvg';

export interface AtelierInspectorRailProps {
  config: AtelierEditionConfig;
  activeTab: WorkbenchTabId;
  selectedPart: AtelierPartId;
  locale: Locale;
  currency: Currency;
  apiMode: ApiConnectionMode;
  comparisonSlots: readonly BespokeEditionComparisonSlot[];
  editionSlots: readonly NumberedEditionSlot[];
  lastReservation: EditionReserveResponse | null;
  clientName: string;
  clientEmail: string;
  onClientNameChange: (v: string) => void;
  onClientEmailChange: (v: string) => void;
  onTabChange: (tab: WorkbenchTabId) => void;
  onConfigPatch: (patch: Partial<AtelierEditionConfig>) => void;
  onPartSelect: (partId: AtelierPartId) => void;
  onCameraModeChange: (mode: AtelierCameraMode) => void;
  onCurrencyChange: (c: Currency) => void;
  onSaveComparisonSlot: (slotIndex: number) => void;
  onLoadComparisonSlot: (slot: BespokeEditionComparisonSlot) => void;
  onReserveSerial: (serialNumber: number, overrideKey?: string, overrideEmail?: string) => void;
  onOpenCertificate: () => void;
  onCollapse: () => void;
}

const INSPECTOR_TABS: readonly {
  id: WorkbenchTabId;
  labelEn: string;
  labelVi: string;
  Icon: React.FC<{ size?: number; className?: string }>;
}[] = [
  { id: 'configurator', labelEn: 'Bespoke', labelVi: 'Chế Tác', Icon: Sliders },
  { id: 'part-inspector', labelEn: '3D Parts', labelVi: 'Chi Tiết', Icon: Crosshair },
  { id: 'fit-rx-cad', labelEn: 'Fit & Rx', labelVi: 'CAD & Rx', Icon: Ruler },
  { id: 'spectral-lab', labelEn: 'Spectrum', labelVi: 'Quang Phổ', Icon: Activity },
  { id: 'comparator', labelEn: 'Compare', labelVi: 'So Sánh', Icon: Columns3 },
  { id: 'edition-reserve', labelEn: 'Reserve', labelVi: 'Đặt Số', Icon: Lock },
];

const ALL_PART_IDS: readonly AtelierPartId[] = [
  'frame-front',
  'lens-left',
  'lens-right',
  'hinge-assembly',
  'nose-bridge',
  'temple-arm',
];

function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AtelierInspectorRail: React.FC<AtelierInspectorRailProps> = ({
  config,
  activeTab,
  selectedPart,
  locale,
  currency,
  apiMode,
  comparisonSlots,
  editionSlots,
  lastReservation,
  clientName,
  clientEmail,
  onClientNameChange,
  onClientEmailChange,
  onTabChange,
  onConfigPatch,
  onPartSelect,
  onCameraModeChange,
  onCurrencyChange,
  onSaveComparisonSlot,
  onLoadComparisonSlot,
  onReserveSerial,
  onOpenCertificate,
  onCollapse,
}) => {
  const [reservingBusy, setReservingBusy] = useState(false);
  const deferredConfig = useDeferredValue(config);

  const bom = useMemo(() => computeBespokeBomAndWeight(deferredConfig), [deferredConfig]);
  const rx = useMemo(() => computeAnthropometricRxPhysics(deferredConfig), [deferredConfig]);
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
  const partSpec = ATELIER_PART_SPECS[selectedPart];
  const serialCode = formatSerialCode(deferredConfig.selectedSerialNumber);
  const selectedVaultSlot = editionSlots.find((s) => s.serialNumber === deferredConfig.selectedSerialNumber);

  const handleReserveAction = (serial: number, contendingBuyer = false) => {
    setReservingBusy(true);
    try {
      const key = contendingBuyer
        ? `contend-${serial}-${Date.now()}`
        : `mv-lock-${serial}-${clientEmail.trim().toLowerCase()}`;
      const email = contendingBuyer ? 'contending.buyer@milan-vault.it' : clientEmail;
      onReserveSerial(serial, key, email);
    } finally {
      setReservingBusy(false);
    }
  };

  return (
    <aside
      data-testid="atelier-inspector-rail"
      aria-label={locale === 'en' ? 'Atelier Bespoke Inspector Workbench' : 'Bảng Điều Khiển Chế Tác Atelier'}
      className="flex h-full w-full flex-col border-t border-[#DFC082]/25 bg-[#12100E]/96 text-[#F7F3EB] lg:w-[396px] lg:shrink-0 lg:border-l lg:border-t-0"
    >
      {/* Top Rail Header + Collapse Control */}
      <div className="flex items-center justify-between border-b border-white/12 px-3.5 py-2.5">
        <div>
          <div className="font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[#E5C98E]">
            {locale === 'en' ? 'MILANESE ATELIER WORKBENCH' : 'BÀN CHẾ TÁC MILAN'}
          </div>
          <div className="font-serif-editorial text-base text-[#FAF7F2]">
            {serialCode} · {formatMoney(bom.totalUsd, currency)}
          </div>
        </div>
        <button
          type="button"
          data-testid="collapse-inspector-btn"
          onClick={onCollapse}
          className="hidden items-center gap-1 border border-white/18 bg-[#1E1A17] px-2 py-1 font-mono-tech text-[9px] uppercase tracking-[0.12em] text-[#DDD5C7] hover:border-[#E5C98E] hover:text-[#E5C98E] lg:inline-flex"
          title={locale === 'en' ? 'Collapse Inspector Rail' : 'Thu gọn thanh công cụ'}
        >
          <span>{locale === 'en' ? 'Hide' : 'Ẩn'}</span>
          <ChevronRight size={11} />
        </button>
      </div>

      {/* 6 Deep Module Navigation Tabs (High Contrast >= 7:1) */}
      <div
        role="tablist"
        aria-label="Atelier Workbench Modules"
        className="grid grid-cols-3 gap-1 border-b border-white/12 bg-[#0D0C0A] p-1.5"
      >
        {INSPECTOR_TABS.map(({ id, labelEn, labelVi, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`inspector-tab-${id}`}
              onClick={() => onTabChange(id)}
              className={`inline-flex items-center justify-center gap-1 border px-1.5 py-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] transition-colors ${
                active
                  ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                  : 'border-white/12 bg-[#1A1714] text-[#EAE4D9] hover:border-[#E5C98E]/60 hover:text-[#E5C98E]'
              }`}
            >
              <Icon size={11} />
              <span className="truncate">{locale === 'en' ? labelEn : labelVi}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Module Content Body */}
      <div className="flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3">
        {/* ================= MODULE 2: BESPOKE MATERIAL, OPTICS, MONOGRAM & BOM ================= */}
        {activeTab === 'configurator' && (
          <div data-testid="module-configurator" className="space-y-3.5">
            {/* Frame Material Selector */}
            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[9.5px] uppercase tracking-[0.16em]">
                <span className="text-[#CFC7BA]">
                  {locale === 'en' ? 'Frame Architecture' : 'Chất Liệu Khung Gọng'}
                </span>
                <span className="text-[#E5C98E]">{getFrameMaterialSpec(config.frameMaterialId).code}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {ATELIER_FRAME_MATERIALS.map((mat) => {
                  const selected = config.frameMaterialId === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      data-testid={`mat-${mat.id}`}
                      onClick={() => onConfigPatch({ frameMaterialId: mat.id })}
                      className={`flex items-center gap-2 border p-2 text-left transition-colors ${
                        selected
                          ? 'border-[#E5C98E] bg-[#262018] text-[#FAF7F2]'
                          : 'border-white/14 bg-[#191614] text-[#DFD8CC] hover:border-white/35'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                        style={{
                          background: `linear-gradient(135deg, ${mat.swatchHex}, ${mat.secondaryHex})`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-medium">{mat.shortLabel[locale]}</div>
                        <div className="font-mono-tech text-[9px] text-[#CFC7BA]">
                          {mat.chassisMassG.toFixed(1)}g · {formatMoney(mat.basePriceUsd, currency)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Zeiss Lens Optics Selector */}
            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[9.5px] uppercase tracking-[0.16em]">
                <span className="text-[#CFC7BA]">
                  {locale === 'en' ? 'Zeiss Optical Lens System' : 'Hệ Tròng Quang Học Zeiss'}
                </span>
                <span className="text-[#E5C98E]">VLT {spectrum.vltPercent.toFixed(1)}%</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {ATELIER_LENS_OPTICS.map((lens) => {
                  const selected = config.lensOpticId === lens.id;
                  return (
                    <button
                      key={lens.id}
                      type="button"
                      data-testid={`lens-${lens.id}`}
                      onClick={() => onConfigPatch({ lensOpticId: lens.id })}
                      className={`flex items-center gap-2 border p-2 text-left transition-colors ${
                        selected
                          ? 'border-[#E5C98E] bg-[#262018] text-[#FAF7F2]'
                          : 'border-white/14 bg-[#191614] text-[#DFD8CC] hover:border-white/35'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                        style={{
                          background: `linear-gradient(180deg, ${lens.swatchHex}, ${lens.bottomHex})`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-medium">{lens.shortLabel[locale]}</div>
                        <div className="font-mono-tech text-[9px] text-[#CFC7BA]">
                          +{formatMoney(lens.surchargeUsd, currency)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {config.lensOpticId === 'photochromic-uv' && (
                <div className="mt-2 border border-[#E5C98E]/40 bg-[#1B1712] p-2.5">
                  <div className="mb-1 flex justify-between font-mono-tech text-[9.5px] uppercase">
                    <span className="text-[#E5C98E]">
                      {locale === 'en' ? 'UV Sunlight Index' : 'Cường Độ Nắng UV'}
                    </span>
                    <span>
                      UV {config.uvIndex}/11 · {spectrum.filterCategory}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={11}
                    step={1}
                    data-testid="config-uv-slider"
                    value={config.uvIndex}
                    onChange={(e) => onConfigPatch({ uvIndex: Number(e.target.value) })}
                    className="w-full accent-[#E5C98E]"
                  />
                </div>
              )}
            </div>

            {/* Inner-Temple Laser Monogram Engraving */}
            <div className="border border-white/14 bg-[#181512] p-2.5">
              <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[9.5px] uppercase tracking-[0.14em]">
                <span className="text-[#CFC7BA]">
                  {locale === 'en' ? 'Inner-Temple Laser Monogram' : 'Khắc Laser Mặt Trong Càng'}
                </span>
                <button
                  type="button"
                  onClick={() => onCameraModeChange('macro-hinge')}
                  className="text-[#E5C98E] underline-offset-2 hover:underline"
                >
                  {locale === 'en' ? 'View Macro' : 'Xem Cận Cảnh'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'none', en: 'None', vi: 'Không' },
                    { id: 'micro-laser', en: `Laser +${formatMoney(45, currency)}`, vi: `Laser +${formatMoney(45, currency)}` },
                    { id: 'gold-18k-inlay', en: `18K +${formatMoney(95, currency)}`, vi: `Vàng +${formatMoney(95, currency)}` },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    data-testid={`engraving-${st.id}`}
                    onClick={() => onConfigPatch({ engravingStyle: st.id as EngravingStyleId })}
                    className={`border py-1 font-mono-tech text-[9px] uppercase ${
                      config.engravingStyle === st.id
                        ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                        : 'border-white/15 bg-[#12100E] text-[#DFD8CC]'
                    }`}
                  >
                    {locale === 'en' ? st.en : st.vi}
                  </button>
                ))}
              </div>
              {config.engravingStyle !== 'none' && (
                <input
                  type="text"
                  maxLength={12}
                  data-testid="monogram-text-input"
                  value={config.monogramText}
                  onChange={(e) =>
                    onConfigPatch({ monogramText: sanitizeAtelierMonogram(e.target.value) })
                  }
                  placeholder="T.V.T"
                  aria-label="Inner temple laser monogram text"
                  className="mt-2 w-full border border-white/20 bg-[#0E0D0B] px-2.5 py-1.5 font-mono-tech text-xs uppercase tracking-[0.2em] text-[#FAF7F2] focus:border-[#E5C98E] focus:outline-none"
                />
              )}
            </div>

            {/* Live Itemized BOM & Total Mass in Grams */}
            <div data-testid="live-bom-card" className="border border-[#DFC082]/30 bg-[#171411] p-2.5">
              <div className="mb-2 flex items-center justify-between border-b border-white/12 pb-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.14em]">
                <span className="text-[#E5C98E]">
                  {locale === 'en' ? 'Itemized BOM & Mass' : 'Vật Tư Chi Tiết & Trọng Lượng'}
                </span>
                <span data-testid="bom-total-mass" className="text-[#FAF7F2]">
                  {bom.totalMassGrams.toFixed(1)} g
                </span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                {bom.lines.map((line) => (
                  <div key={line.id} className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[#E5DFD5]">{line.label[locale]}</span>
                    <span className="shrink-0 font-mono-tech text-[10px] text-[#CFC7BA]">
                      {line.massGrams > 0 ? `${line.massGrams.toFixed(1)}g · ` : ''}
                      <strong className="text-[#FAF7F2]">{formatMoney(line.priceUsd, currency)}</strong>
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2 font-mono-tech text-xs">
                <span className="uppercase tracking-[0.14em] text-[#CFC7BA]">
                  {locale === 'en' ? 'Atelier Total' : 'Tổng Chế Tác'}
                </span>
                <span data-testid="bom-grand-total" className="font-semibold text-[#E5C98E]">
                  {formatMoney(bom.totalUsd, currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODULE 1: DIRECT 3D RAYCAST COMPONENT PICKING INSPECTOR ================= */}
        {activeTab === 'part-inspector' && (
          <div data-testid="module-part-inspector" className="space-y-3">
            <p className="text-[11.5px] leading-relaxed text-[#DDD5C7]">
              {locale === 'en'
                ? 'Click directly on any sculpted 3D eyewear sub-assembly in the vitrine or select a component below to inspect Sabae/Milan tolerances.'
                : 'Nhấn trực tiếp vào bất kỳ bộ phận nào của kính trên sân khấu 3D hoặc chọn bên dưới để kiểm tra dung sai chế tác.'}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_PART_IDS.map((pid) => {
                const sp = ATELIER_PART_SPECS[pid];
                const active = selectedPart === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    data-testid={`pick-part-${pid}`}
                    onClick={() => {
                      onPartSelect(pid);
                      onCameraModeChange(sp.recommendedCamera);
                    }}
                    className={`border px-2 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#E5C98E] bg-[#282118] text-[#FAF7F2]'
                        : 'border-white/14 bg-[#191614] text-[#DFD8CC] hover:border-white/35'
                    }`}
                  >
                    <div className="font-mono-tech text-[8.5px] uppercase tracking-[0.14em] text-[#E5C98E]">
                      {sp.code}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-medium">{sp.label[locale]}</div>
                  </button>
                );
              })}
            </div>

            <div className="border border-[#DFC082]/40 bg-[#191511] p-3 space-y-2">
              <div className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[#E5C98E]">
                {partSpec.code}
              </div>
              <h3 className="font-serif-editorial text-xl text-[#FAF7F2]">{partSpec.label[locale]}</h3>
              <p className="text-[11.5px] leading-relaxed text-[#E2DBD0]">{partSpec.craftNote[locale]}</p>
              <div className="grid grid-cols-2 gap-2 border-t border-white/12 pt-2 font-mono-tech text-[9.5px]">
                <div>
                  <span className="block text-[#B8AFA0]">TOLERANCE</span>
                  <span className="text-[#FAF7F2]">{partSpec.tolerance}</span>
                </div>
                <div>
                  <span className="block text-[#B8AFA0]">MASS SHARE</span>
                  <span className="text-[#E5C98E]">
                    {((bom.totalMassGrams * partSpec.massSharePct) / 100).toFixed(1)} g ({partSpec.massSharePct}%)
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="block text-[#B8AFA0]">ORIGIN</span>
                  <span className="text-[#FAF7F2]">{partSpec.origin[locale]}</span>
                </div>
              </div>
              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onCameraModeChange(partSpec.recommendedCamera)}
                  className="flex-1 border border-[#E5C98E] bg-[#E5C98E] py-1.5 font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#12100E]"
                >
                  {locale === 'en' ? 'Focus 3D Camera' : 'Soi Cận Cảnh 3D'}
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange(partSpec.linkedTab)}
                  className="flex-1 border border-white/25 bg-[#12100E] py-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] text-[#FAF7F2] hover:border-[#E5C98E]"
                >
                  {locale === 'en' ? 'Configure Spec' : 'Tùy Biến Thông Số'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODULE 3: 2D/3D ANTHROPOMETRIC FIT & OPTICAL RX STUDIO ================= */}
        {activeTab === 'fit-rx-cad' && (
          <div data-testid="module-fit-rx-cad" className="space-y-3">
            <AtelierCadBlueprintSvg config={config} rx={rx} locale={locale} compact />

            {/* Anthropometric Sliders */}
            <div className="grid grid-cols-2 gap-2.5 border border-white/14 bg-[#181512] p-2.5 font-mono-tech text-[9.5px]">
              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#CFC7BA]">LENS W</span>
                  <span className="text-[#E5C98E]">{config.lensWidthMm} mm</span>
                </div>
                <input
                  type="range"
                  min={46}
                  max={56}
                  step={1}
                  data-testid="cad-lens-width-slider"
                  value={config.lensWidthMm}
                  onChange={(e) => onConfigPatch({ lensWidthMm: Number(e.target.value) })}
                  className="w-full accent-[#E5C98E]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#CFC7BA]">BRIDGE</span>
                  <span className="text-[#E5C98E]">{config.bridgeMm} mm</span>
                </div>
                <input
                  type="range"
                  min={17}
                  max={24}
                  step={1}
                  data-testid="cad-bridge-slider"
                  value={config.bridgeMm}
                  onChange={(e) => onConfigPatch({ bridgeMm: Number(e.target.value) })}
                  className="w-full accent-[#E5C98E]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#CFC7BA]">TEMPLE</span>
                  <span className="text-[#E5C98E]">{config.templeLengthMm} mm</span>
                </div>
                <input
                  type="range"
                  min={138}
                  max={152}
                  step={1}
                  data-testid="cad-temple-slider"
                  value={config.templeLengthMm}
                  onChange={(e) => onConfigPatch({ templeLengthMm: Number(e.target.value) })}
                  className="w-full accent-[#E5C98E]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#CFC7BA]">PD</span>
                  <span className="text-[#E5C98E]">{config.pdMm} mm</span>
                </div>
                <input
                  type="range"
                  min={54}
                  max={74}
                  step={0.5}
                  data-testid="cad-pd-slider"
                  value={config.pdMm}
                  onChange={(e) => onConfigPatch({ pdMm: Number(e.target.value) })}
                  className="w-full accent-[#E5C98E]"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#CFC7BA]">
                    {locale === 'en' ? 'VERTEX DISTANCE (Ref 12mm)' : 'KHOẢNG ĐỈNH MẮT (Chuẩn 12mm)'}
                  </span>
                  <span className="text-[#E5C98E]">
                    {config.vertexDistanceMm} mm (F_eff {rx.odVertexCompensatedD.toFixed(2)} D)
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={16}
                  step={1}
                  data-testid="cad-vertex-slider"
                  value={config.vertexDistanceMm}
                  onChange={(e) => onConfigPatch({ vertexDistanceMm: Number(e.target.value) })}
                  className="w-full accent-[#E5C98E]"
                />
              </label>
            </div>

            {/* Diopter & Refractive Index Controls */}
            <div className="space-y-2 border border-white/14 bg-[#181512] p-2.5 font-mono-tech text-[9.5px]">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[#CFC7BA]">OD SPH: {config.odSphereD.toFixed(2)} D</span>
                  <input
                    type="range"
                    min={-8}
                    max={4}
                    step={0.25}
                    data-testid="rx-od-sphere-slider"
                    value={config.odSphereD}
                    onChange={(e) => onConfigPatch({ odSphereD: Number(e.target.value) })}
                    className="w-full accent-[#E5C98E]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#CFC7BA]">OS SPH: {config.osSphereD.toFixed(2)} D</span>
                  <input
                    type="range"
                    min={-8}
                    max={4}
                    step={0.25}
                    data-testid="rx-os-sphere-slider"
                    value={config.osSphereD}
                    onChange={(e) => onConfigPatch({ osSphereD: Number(e.target.value) })}
                    className="w-full accent-[#E5C98E]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {REFRACTIVE_INDEX_SPECS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    data-testid={`rx-index-${sp.id}`}
                    onClick={() => onConfigPatch({ refractiveIndexId: sp.id as RefractiveIndexId })}
                    className={`border py-1 text-center ${
                      config.refractiveIndexId === sp.id
                        ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                        : 'border-white/15 bg-[#12100E] text-[#DFD8CC]'
                    }`}
                  >
                    n={sp.code}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 border-t border-white/12 pt-2 text-center">
                <div className="bg-[#110F0D] p-1.5">
                  <div className="text-[8px] text-[#B8AFA0]">EDGE MM</div>
                  <div className="text-xs font-semibold text-[#E5C98E]">
                    {rx.edgeThicknessMm.toFixed(2)}
                  </div>
                </div>
                <div className="bg-[#110F0D] p-1.5">
                  <div className="text-[8px] text-[#B8AFA0]">PRISM Δ</div>
                  <div className="text-xs font-semibold text-[#FAF7F2]">
                    {rx.prenticePrismDelta.toFixed(2)}Δ
                  </div>
                </div>
                <div className="bg-[#110F0D] p-1.5">
                  <div className="text-[8px] text-[#B8AFA0]">FIT SCORE</div>
                  <div className="text-xs font-semibold text-[#6EDBB5]">{rx.fitScore}%</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODULE 4: LIVE OPTICAL SPECTRAL & GLARE LAB ================= */}
        {activeTab === 'spectral-lab' && (
          <div data-testid="module-spectral-lab" className="space-y-3">
            <AtelierSpectralSvg spectrum={spectrum} locale={locale} compact />

            {/* Synced Malus Polarizer & Brewster Environment Controls */}
            <div className="space-y-2.5 border border-white/14 bg-[#181512] p-2.5 font-mono-tech text-[9.5px]">
              <div className="flex items-center justify-between">
                <span className="uppercase text-[#CFC7BA]">
                  {locale === 'en' ? 'Malus Polarizer Angle' : 'Góc Phân Cực Malus'}
                </span>
                <span className="text-[#E5C98E]">
                  {config.analyzerAngleDeg.toFixed(0)}° (cos²θ = {spectrum.malusCosSquared.toFixed(2)})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                data-testid="spectral-malus-slider"
                value={config.analyzerAngleDeg}
                onChange={(e) => onConfigPatch({ analyzerAngleDeg: Number(e.target.value) })}
                className="w-full accent-[#E5C98E]"
              />

              <div className="grid grid-cols-3 gap-1">
                {GLARE_ENVIRONMENTS.map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onConfigPatch({ glareEnvironmentId: env.id })}
                    className={`border px-1.5 py-1 text-[8.5px] uppercase ${
                      config.glareEnvironmentId === env.id
                        ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                        : 'border-white/15 bg-[#12100E] text-[#DFD8CC]'
                    }`}
                  >
                    {env.shortLabel[locale]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 border-t border-white/12 pt-2 text-center">
                <div className="bg-[#110F0D] p-1.5">
                  <div className="text-[8px] text-[#B8AFA0]">GLARE CUT</div>
                  <div className="text-xs font-semibold text-[#E5C98E]">
                    -{spectrum.glareAttenuationPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-[#110F0D] p-1.5">
                  <div className="text-[8px] text-[#B8AFA0]">UV400</div>
                  <div className="text-xs font-semibold text-[#6EDBB5]">
                    {spectrum.uv400BlockPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-[#110F0D] p-1.5">
                  <div className="text-[8px] text-[#B8AFA0]">HEV BLUE</div>
                  <div className="text-xs font-semibold text-[#8BC0FF]">
                    {spectrum.hevBlueCutPercent.toFixed(1)}%
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="jump-polarization-rig-btn"
                onClick={() => onCameraModeChange('polarization-rig')}
                className="flex w-full items-center justify-center gap-1.5 border border-[#E5C98E] bg-[#292218] py-1.5 uppercase tracking-[0.14em] text-[#F5DCAA] hover:bg-[#E5C98E] hover:text-[#12100E]"
              >
                <Sparkles size={11} />
                <span>
                  {locale === 'en'
                    ? 'Inspect in 3D Polarization Rig'
                    : 'Kiểm Chứng Trên Bàn Phân Cực 3D'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ================= MODULE 5: 3-BESPOKE-EDITION SIDE-BY-SIDE COMPARATOR ================= */}
        {activeTab === 'comparator' && (
          <div data-testid="module-comparator" className="space-y-2.5">
            <div className="flex items-center justify-between font-mono-tech text-[9.5px] uppercase tracking-[0.14em]">
              <span className="text-[#CFC7BA]">
                {locale === 'en' ? '3-Edition Side-by-Side Matrix' : 'So Sánh 3 Phiên Bản Chế Tác'}
              </span>
              <span className="text-[#E5C98E]">3 / 3</span>
            </div>

            <div className="space-y-2">
              {comparisonSlots.map((slot, idx) => {
                const mat = getFrameMaterialSpec(slot.config.frameMaterialId);
                const lens = getLensOpticSpec(slot.config.lensOpticId);
                return (
                  <div
                    key={slot.slotId + idx}
                    data-testid={`compare-slot-${idx}`}
                    className="border border-white/15 bg-[#191614] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-serif-editorial text-sm font-medium text-[#FAF7F2]">
                        {slot.name}
                      </span>
                      <span className="font-mono-tech text-[10.5px] font-semibold text-[#E5C98E]">
                        {formatMoney(slot.totalUsd, currency)}
                      </span>
                    </div>
                    <div className="mt-1 font-mono-tech text-[9px] text-[#CFC7BA]">
                      {mat.shortLabel[locale]} · {lens.shortLabel[locale]} · {formatSerialCode(slot.config.selectedSerialNumber)}
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1 border-t border-white/10 pt-1.5 text-center font-mono-tech text-[9px]">
                      <div>
                        <span className="block text-[#9D9587]">MASS</span>
                        <span>{slot.totalMassGrams.toFixed(1)}g</span>
                      </div>
                      <div>
                        <span className="block text-[#9D9587]">VLT</span>
                        <span>{slot.vltPercent.toFixed(0)}%</span>
                      </div>
                      <div>
                        <span className="block text-[#9D9587]">GLARE</span>
                        <span className="text-[#E5C98E]">-{slot.glareAttenuationPercent.toFixed(0)}%</span>
                      </div>
                      <div>
                        <span className="block text-[#9D9587]">EDGE</span>
                        <span>{slot.edgeThicknessMm.toFixed(2)}mm</span>
                      </div>
                    </div>
                    <div className="mt-2 flex gap-1.5 font-mono-tech text-[8.5px] uppercase">
                      <button
                        type="button"
                        onClick={() => onLoadComparisonSlot(slot)}
                        className="flex-1 border border-[#E5C98E]/70 bg-[#251F17] py-1 text-[#F5DCAA] hover:bg-[#E5C98E] hover:text-[#12100E]"
                      >
                        {locale === 'en' ? 'Load in 3D' : 'Nạp Lên 3D'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveComparisonSlot(idx)}
                        className="flex-1 border border-white/18 bg-[#12100E] py-1 text-[#DDD5C7] hover:border-white/40"
                      >
                        {locale === 'en' ? `Save Current -> #${idx + 1}` : `Lưu Hiện Tại -> #${idx + 1}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= MODULE 6: MULTI-CURRENCY NUMBERED EDITION RESERVATION (409 LOCK) + A4 PDF ================= */}
        {activeTab === 'edition-reserve' && (
          <div data-testid="module-edition-reserve" className="space-y-3">
            {/* Multi-Currency Toggle Bar (EUR / USD / VND / GBP) */}
            <div className="flex items-center justify-between gap-1 border border-white/14 bg-[#181512] p-1.5">
              {SUPPORTED_CURRENCIES.map((cur) => (
                <button
                  key={cur}
                  type="button"
                  data-testid={`reserve-currency-${cur}`}
                  onClick={() => onCurrencyChange(cur)}
                  className={`flex-1 py-1 font-mono-tech text-[9.5px] uppercase ${
                    currency === cur
                      ? 'bg-[#E5C98E] font-semibold text-[#12100E]'
                      : 'text-[#DDD5C7] hover:text-[#E5C98E]'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>

            {/* 50-Serial Numbered Vault Selector (Compact 10x5 Matrix) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
                <span className="text-[#CFC7BA]">
                  {locale === 'en' ? 'Select Numbered Serial (1-50)' : 'Chọn Số Thứ Tự Phiên Bản (1-50)'}
                </span>
                <span className="text-[#E5C98E]">
                  {apiMode === 'live' ? 'LIVE .NET 10 API' : 'DETERMINISTIC TWIN'}
                </span>
              </div>
              <div className="grid grid-cols-10 gap-1">
                {editionSlots.map((slot) => {
                  const isSelected = slot.serialNumber === config.selectedSerialNumber;
                  const isLocked = slot.status === 'reserved';
                  return (
                    <button
                      key={slot.serialNumber}
                      type="button"
                      data-testid={`serial-btn-${slot.serialNumber}`}
                      onClick={() => onConfigPatch({ selectedSerialNumber: slot.serialNumber })}
                      title={`${slot.serialCode} — ${isLocked ? `LOCKED (${slot.clientMask})` : 'AVAILABLE'}`}
                      className={`h-6 border font-mono-tech text-[9px] transition-colors ${
                        isSelected
                          ? 'border-[#E5C98E] bg-[#E5C98E] font-bold text-[#12100E]'
                          : isLocked
                          ? 'border-[#9E4B33]/60 bg-[#321914] text-[#F1A38A]'
                          : 'border-white/15 bg-[#1B1815] text-[#EDE7DC] hover:border-[#E5C98E]'
                      }`}
                    >
                      {String(slot.serialNumber).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 flex justify-between font-mono-tech text-[8.5px] text-[#B8AFA0]">
                <span>{serialCode}: {selectedVaultSlot?.status === 'reserved' ? `LOCKED (${selectedVaultSlot.clientMask})` : 'OPEN FOR LOCK'}</span>
                <span>{editionSlots.filter((s) => s.status === 'available').length}/50 OPEN</span>
              </div>
            </div>

            {/* Collector Reservation Inputs */}
            <div className="space-y-2 border border-white/14 bg-[#181512] p-2.5">
              <input
                type="text"
                data-testid="reserve-name-input"
                value={clientName}
                onChange={(e) => onClientNameChange(e.target.value)}
                placeholder={locale === 'en' ? 'Collector Full Name' : 'Họ Tên Khách Hàng'}
                className="w-full border border-white/18 bg-[#0E0D0B] px-2.5 py-1.5 text-xs text-[#FAF7F2] focus:border-[#E5C98E] focus:outline-none"
              />
              <input
                type="email"
                data-testid="reserve-email-input"
                value={clientEmail}
                onChange={(e) => onClientEmailChange(e.target.value)}
                placeholder="collector@milan.it"
                className="w-full border border-white/18 bg-[#0E0D0B] px-2.5 py-1.5 text-xs text-[#FAF7F2] focus:border-[#E5C98E] focus:outline-none"
              />

              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={reservingBusy}
                  data-testid="lock-edition-btn"
                  onClick={() => handleReserveAction(config.selectedSerialNumber, false)}
                  className="flex flex-1 items-center justify-center gap-1.5 border border-[#E5C98E] bg-[#E5C98E] py-2 font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#12100E] hover:opacity-90"
                >
                  <Lock size={11} />
                  <span>
                    {locale === 'en'
                      ? `Lock ${serialCode}`
                      : `Khóa Số ${serialCode}`}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={reservingBusy}
                  data-testid="test-409-conflict-btn"
                  onClick={() => handleReserveAction(7, true)}
                  className="border border-[#D1704F]/70 bg-[#2C1712] px-2.5 py-2 font-mono-tech text-[9px] uppercase text-[#F5B097] hover:bg-[#3E2018]"
                  title="Simulate contending buyer hitting HTTP 409 Conflict on locked serial #07"
                >
                  409 Test
                </button>
              </div>
            </div>

            {/* HTTP 201 / 200 / 409 Status Feedback Card */}
            {lastReservation && (
              <div
                data-testid="reservation-status-banner"
                className={`border p-2.5 text-[11px] ${
                  lastReservation.httpStatus === 409 || lastReservation.httpStatus === 400
                    ? 'border-[#D96B4F] bg-[#2E1611] text-[#FFD3C4]'
                    : 'border-[#5FC29D] bg-[#13261F] text-[#D7F7EA]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-mono-tech text-[9.5px] font-semibold uppercase">
                  {lastReservation.httpStatus === 409 ? (
                    <AlertTriangle size={12} />
                  ) : (
                    <CheckCircle2 size={12} />
                  )}
                  <span>
                    HTTP {lastReservation.httpStatus} · {lastReservation.status}
                  </span>
                </div>
                <p className="mt-1 leading-snug">{lastReservation.message}</p>
              </div>
            )}

            {/* 1-Click Branded A4 Certificate PDF + JSON / MD Export */}
            <div className="space-y-1.5 border-t border-white/12 pt-2">
              <button
                type="button"
                data-testid="open-a4-certificate-btn"
                onClick={onOpenCertificate}
                className="flex w-full items-center justify-center gap-1.5 border border-[#E5C98E] bg-[#251E15] py-2 font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#F5DCAA] hover:bg-[#E5C98E] hover:text-[#12100E]"
              >
                <Award size={12} />
                <span>
                  {locale === 'en'
                    ? 'A4 Certificate & Bespoke Order PDF'
                    : 'Chứng Nhận A4 & Đơn Đặt PDF'}
                </span>
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="quick-export-json-btn"
                  onClick={() =>
                    downloadTextFile(
                      `maison-vera-${serialCode.replace('/', '-')}.json`,
                      buildAtelierDossierJson(
                        config,
                        currency,
                        lastReservation?.certificateId,
                        clientName
                      ),
                      'application/json;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1 border border-white/18 bg-[#191614] py-1.5 font-mono-tech text-[9px] uppercase text-[#EAE4D9] hover:border-[#E5C98E]"
                >
                  <FileCode size={11} />
                  <span>JSON Dossier</span>
                </button>
                <button
                  type="button"
                  data-testid="quick-export-md-btn"
                  onClick={() =>
                    downloadTextFile(
                      `maison-vera-${serialCode.replace('/', '-')}.md`,
                      buildAtelierDossierMarkdown(
                        config,
                        currency,
                        locale,
                        lastReservation?.certificateId,
                        clientName
                      ),
                      'text/markdown;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1 border border-white/18 bg-[#191614] py-1.5 font-mono-tech text-[9px] uppercase text-[#EAE4D9] hover:border-[#E5C98E]"
                >
                  <FileText size={11} />
                  <span>Markdown Spec</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Persistent Compact Footer Action Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-white/12 bg-[#0E0D0B] px-3.5 py-2.5">
        <div className="font-mono-tech text-[10px]">
          <div className="text-[#CFC7BA]">{bom.totalMassGrams.toFixed(1)} g · {bom.blueprintCode}</div>
          <div className="font-semibold text-[#E5C98E]">{formatMoney(bom.totalUsd, currency)}</div>
        </div>
        <button
          type="button"
          data-testid="footer-reserve-cta"
          onClick={() => {
            if (activeTab !== 'edition-reserve') {
              onTabChange('edition-reserve');
            } else {
              onOpenCertificate();
            }
          }}
          className="inline-flex items-center gap-1.5 border border-[#E5C98E] bg-[#E5C98E] px-3 py-1.5 font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#12100E] hover:opacity-90"
        >
          <Download size={11} />
          <span>
            {activeTab === 'edition-reserve'
              ? locale === 'en'
                ? 'A4 Certificate'
                : 'Chứng Nhận A4'
              : locale === 'en'
              ? 'Reserve Edition'
              : 'Đặt Phiên Bản'}
          </span>
        </button>
      </div>
    </aside>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Crosshair,
  Eye,
  Layers,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AtelierVitrine3DEngine } from '../engines/atelierVitrine3dEngine';
import {
  ATELIER_PART_SPECS,
  computeBespokeBomAndWeight,
  computeLensOpticalSpectrum,
  formatSerialCode,
  getFrameMaterialSpec,
  getLensOpticSpec,
} from '../engines/atelierBespokeEngine';
import {
  getOpticianPhaseSpec,
  OPTICIAN_PHASES,
  type OpticianPhaseId,
} from '../engines/atelierOpticianDirector';
import type { ProjectedCalloutPin, TvtStageMetrics } from '../graphics';
import type {
  AtelierCameraMode,
  AtelierEditionConfig,
  AtelierLightingPreset,
  AtelierPartId,
} from '../types/atelierWorkbench';
import type { Locale } from '../types/commerce';

export interface AtelierVitrine3DStageProps {
  config: AtelierEditionConfig;
  cameraMode: AtelierCameraMode;
  lightingPreset: AtelierLightingPreset;
  explodedAmount: number;
  selectedPart: AtelierPartId;
  locale: Locale;
  onCameraModeChange: (mode: AtelierCameraMode) => void;
  onLightingPresetChange: (preset: AtelierLightingPreset) => void;
  onExplodedChange: (val: number) => void;
  onPartSelect: (partId: AtelierPartId) => void;
  onPartHover?: (partId: AtelierPartId | null) => void;
}

const CAMERA_MODES: readonly {
  id: AtelierCameraMode;
  labelEn: string;
  labelVi: string;
  shortEn: string;
  shortVi: string;
}[] = [
  { id: 'hero', labelEn: 'Boutique Hero 3/4', labelVi: 'Góc Chính 3/4', shortEn: 'Hero 3/4', shortVi: 'Chính 3/4' },
  { id: 'macro-hinge', labelEn: 'Macro Hinge & Engraving', labelVi: 'Cận Cảnh Bản Lề', shortEn: 'Macro Hinge', shortVi: 'Bản Lề' },
  { id: 'exploded', labelEn: 'Exploded Craftsmanship', labelVi: 'Tách Lớp Kỹ Thuật', shortEn: 'Exploded', shortVi: 'Tách Lớp' },
  { id: 'polarization-rig', labelEn: 'Polarization Test Rig', labelVi: 'Bàn Thử Phân Cực', shortEn: 'Polarizer Rig', shortVi: 'Phân Cực' },
  { id: 'evening-spotlight', labelEn: 'Evening Spotlight', labelVi: 'Ánh Đèn Đêm Salon', shortEn: 'Evening', shortVi: 'Đèn Đêm' },
  { id: 'temple-profile', labelEn: 'Side Temple Profile', labelVi: 'Mặt Bên Càng Kính', shortEn: 'Side Profile', shortVi: 'Mặt Bên' },
];

export const AtelierVitrine3DStage: React.FC<AtelierVitrine3DStageProps> = ({
  config,
  cameraMode,
  lightingPreset,
  explodedAmount,
  selectedPart,
  locale,
  onCameraModeChange,
  onLightingPresetChange,
  onExplodedChange,
  onPartSelect,
  onPartHover,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AtelierVitrine3DEngine | null>(null);
  const [pins, setPins] = useState<ProjectedCalloutPin[]>([]);
  const [hoveredPart, setHoveredPart] = useState<AtelierPartId | null>(null);
  const [metrics, setMetrics] = useState<TvtStageMetrics | null>(null);
  const [opticianPhase, setOpticianPhase] = useState<OpticianPhaseId>('pd-fitting');
  const [autoCycle, setAutoCycle] = useState<boolean>(true);

  const bom = computeBespokeBomAndWeight(config);
  const spectrum = computeLensOpticalSpectrum(
    config.lensOpticId,
    config.uvIndex,
    config.analyzerAngleDeg,
    config.glareEnvironmentId
  );
  const activeMat = getFrameMaterialSpec(config.frameMaterialId);
  const activeLens = getLensOpticSpec(config.lensOpticId);
  const activePartSpec = ATELIER_PART_SPECS[hoveredPart ?? selectedPart];
  const activePhaseSpec = getOpticianPhaseSpec(opticianPhase);

  // Mount persistent WebGL2 Three.js Vitrine Engine ONCE (never unmounts on tab switch!)
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const engine = new AtelierVitrine3DEngine(el, config, {
      onPartHover: (part) => {
        setHoveredPart(part);
        onPartHover?.(part);
      },
      onPartSelect: (part) => {
        onPartSelect(part);
      },
      onProjectedPins: (nextPins) => {
        setPins(nextPins);
      },
      onMetricsUpdate: (m) => {
        setMetrics(m);
      },
      onOpticianPhaseChange: (phase, nextAuto) => {
        setOpticianPhase(phase);
        setAutoCycle(nextAuto);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mount engine once for persistent zero-unmount WebGL lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig(config);
  }, [config]);

  useEffect(() => {
    engineRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    engineRef.current?.setLightingPreset(lightingPreset);
  }, [lightingPreset]);

  useEffect(() => {
    engineRef.current?.setExplodedAmount(explodedAmount);
  }, [explodedAmount]);

  useEffect(() => {
    engineRef.current?.setSelectedPart(selectedPart);
  }, [selectedPart]);

  useEffect(() => {
    engineRef.current?.setLocale(locale);
  }, [locale]);

  const handleSelectOpticianPhase = (phase: OpticianPhaseId) => {
    setOpticianPhase(phase);
    setAutoCycle(false);
    engineRef.current?.setOpticianPhase(phase, true);
  };

  const handleToggleAutoCycle = () => {
    setAutoCycle((prev) => {
      const next = !prev;
      engineRef.current?.setOpticianAutoCycle(next);
      return next;
    });
  };

  return (
    <div
      data-testid="atelier-vitrine-3d-stage"
      className="relative flex h-full w-full flex-col overflow-hidden bg-[#181512]"
    >
      {/* Full-Bleed Live WebGL Canvas Mount + Floating Overlays */}
      <div className="relative min-h-[300px] w-full flex-1 sm:min-h-[380px] lg:min-h-[500px]">
        <div
          ref={hostRef}
          className="h-full w-full"
          aria-label="Maison Vera Milanese 3D Eyewear Flagship Vitrine"
        />

        {/* Hover-Only Precision 3D-to-2D Callout Pin (Zero Overlapping Label Soup) */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {pins.map((pin) => (
            <React.Fragment key={pin.id}>
              <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
                <line
                  x1={pin.anchorX}
                  y1={pin.anchorY}
                  x2={pin.cardX}
                  y2={pin.cardY + pin.heightPx * 0.5}
                  stroke="#DFC082"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
                <circle cx={pin.anchorX} cy={pin.anchorY} r="4" fill="#DFC082" stroke="#12100E" strokeWidth="1.5" />
              </svg>
              <div
                style={{
                  transform: `translate3d(${Math.round(pin.cardX)}px, ${Math.round(pin.cardY)}px, 0)`,
                  width: `${pin.widthPx}px`,
                }}
                className="absolute left-0 top-0 border border-[#DFC082]/60 bg-[#12100E]/92 px-2.5 py-1.5 text-[#F7F3EB] shadow-xl"
              >
                <div className="font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[#DFC082]">
                  {pin.badge}
                </div>
                <div className="truncate text-[11px] font-medium text-[#FAF7F2]">{pin.title}</div>
                {pin.subtitle && (
                  <div className="font-mono-tech text-[9px] text-[#CFC7BA]">{pin.subtitle}</div>
                )}
              </div>
            </React.Fragment>
          ))}
        </div>

        {/* Top-Left Minimal Milanese Edition & Optical HUD Badge (>= 7:1 Contrast) */}
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-col gap-1.5 sm:left-4 sm:top-4">
          <div className="border border-[#DFC082]/35 bg-[#12100E]/92 px-3 py-2 text-[#F7F3EB] shadow-lg">
            <div className="flex items-center gap-2 font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[#E5C98E]">
              <span>VIA MONTENAPOLEONE · MILANO</span>
              <span className="opacity-40">|</span>
              <span>{formatSerialCode(config.selectedSerialNumber)}</span>
              <span className="opacity-40">|</span>
              <span data-testid="hud-lighting-mood-label">
                {lightingPreset === 'evening-spotlight'
                  ? locale === 'en'
                    ? 'NIGHT'
                    : 'ĐÊM SALON'
                  : lightingPreset === 'golden-atelier'
                  ? locale === 'en'
                    ? 'GOLDEN'
                    : 'HOÀNG HÔN'
                  : locale === 'en'
                  ? 'DAYLIGHT'
                  : 'BAN NGÀY'}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="font-serif-editorial text-lg font-medium tracking-wide text-[#FAF7F2]">
                {activeMat.shortLabel[locale]}
              </span>
              <span className="font-mono-tech text-[10px] text-[#D4CCC0]">
                / {activeLens.shortLabel[locale]}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-t border-white/12 pt-1 font-mono-tech text-[9.5px] text-[#E8E2D7]">
              <span>VLT {spectrum.vltPercent.toFixed(1)}%</span>
              <span className="opacity-35">·</span>
              <span className="text-[#E5C98E]">GLARE -{spectrum.glareAttenuationPercent.toFixed(1)}%</span>
              <span className="opacity-35">·</span>
              <span>{bom.totalMassGrams.toFixed(1)} g</span>
              <span className="opacity-35">·</span>
              <span>{bom.blueprintCode} mm</span>
            </div>
          </div>

          {/* Active 3D Raycast Component Pill */}
          <div
            data-testid="active-3d-part-pill"
            className="hidden w-fit items-center gap-1.5 border border-white/15 bg-[#12100E]/92 px-2.5 py-1 font-mono-tech text-[9.5px] text-[#F2ECE2] sm:inline-flex"
          >
            <Crosshair size={11} className="text-[#E5C98E]" />
            <span className="uppercase tracking-[0.14em] text-[#E5C98E]">
              {hoveredPart
                ? locale === 'en'
                  ? 'HOVER'
                  : 'RÊ CHUỘT'
                : locale === 'en'
                ? 'PICKED'
                : 'ĐANG CHỌN'}
            </span>
            <span className="max-w-[200px] truncate text-[#FAF7F2]">
              {activePartSpec.label[locale]}
            </span>
          </div>
        </div>

        {/* Top-Right Compact Telemetry & Reset Action (Hidden on tiny screens to keep viewport clean) */}
        <div className="absolute right-3 top-3 z-20 hidden items-center gap-1.5 sm:flex sm:right-4 sm:top-4">
          {metrics && (
            <div className="border border-white/15 bg-[#12100E]/92 px-2.5 py-1.5 font-mono-tech text-[9px] uppercase tracking-[0.12em] text-[#DDD5C7]">
              <span>{(metrics.totalTriangles / 1000).toFixed(1)}k TRI</span>
              <span className="mx-1.5 opacity-35">|</span>
              <span>{metrics.activeCustomShaders} GLSL</span>
              <span className="mx-1.5 opacity-35">|</span>
              <span className="text-[#E5C98E]">PMREM IBL</span>
            </div>
          )}
          <button
            type="button"
            data-testid="reset-3d-view-btn"
            onClick={() => {
              onCameraModeChange('hero');
              onLightingPresetChange('milan-daylight');
              onExplodedChange(0);
              engineRef.current?.resetView();
            }}
            className="inline-flex items-center gap-1 border border-white/20 bg-[#12100E]/92 px-2.5 py-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#F7F3EB] transition-colors hover:border-[#E5C98E] hover:text-[#E5C98E]"
            title={locale === 'en' ? 'Reset 3D Vitrine Camera' : 'Đặt lại góc máy 3D'}
          >
            <RotateCcw size={11} />
            <span>{locale === 'en' ? 'Reset' : 'Đặt Lại'}</span>
          </button>
        </div>

        {/* Bottom-Left Subtle Maître Lunetier Active Session Caption Pill (Desktop / Tablet) */}
        <div
          data-testid="optician-phase-caption"
          className="pointer-events-none absolute bottom-3 left-3 z-20 hidden max-w-[440px] border-l-2 border-[#E5C98E] bg-[#12100E]/90 px-3 py-1.5 text-[#F7F3EB] shadow-lg sm:block sm:left-4"
        >
          <div className="flex items-center gap-2 whitespace-nowrap font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[#E5C98E]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5C98E]" />
            <span>MAÎTRE LUNETIER</span>
            <span className="opacity-35">·</span>
            <span>{activePhaseSpec.badge}</span>
            <span className="opacity-35">·</span>
            <span className="text-[#FAF7F2]">{activePhaseSpec.opticalMetric[locale]}</span>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[#E8E2D7]">
            {activePhaseSpec.subtitle[locale]}
          </div>
        </div>
      </div>

      {/* Parisian Salon Fitting Bar: 4 Interactive Optician Choreography Phases + Auto-Cycle */}
      <div
        data-testid="parisian-salon-fitting-bar"
        className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFC082]/28 bg-[#171411]/98 px-3 py-1.5 text-[#F7F3EB] sm:px-4"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1.5 font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[#E5C98E]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                autoCycle ? 'bg-[#6EDBB5]' : 'bg-[#E5C98E]'
              }`}
            />
            <span>{locale === 'en' ? 'SALON FITTING' : 'PHIÊN ĐO KÍNH'}</span>
          </span>

          <div
            role="group"
            aria-label={
              locale === 'en'
                ? 'Parisian Master Optician Session Phases'
                : 'Các Giai Đoạn Đo Kính Nghệ Nhân Paris'
            }
            className="flex flex-wrap items-center gap-1"
          >
            {OPTICIAN_PHASES.map((phase) => {
              const active = opticianPhase === phase.id;
              const PhaseIcon =
                phase.id === 'pd-fitting'
                  ? Ruler
                  : phase.id === 'uv-photochromic'
                  ? Sparkles
                  : phase.id === 'malus-glare'
                  ? Eye
                  : Award;
              return (
                <button
                  key={phase.id}
                  type="button"
                  data-testid={`optician-phase-${phase.id}`}
                  aria-pressed={active}
                  onClick={() => handleSelectOpticianPhase(phase.id)}
                  className={`inline-flex items-center gap-1 border px-2 py-1 font-mono-tech text-[9.5px] tracking-[0.06em] transition-colors ${
                    active
                      ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                      : 'border-white/16 bg-[#211C17] text-[#EDE7DC] hover:border-[#E5C98E]/75 hover:text-[#F5DCAA]'
                  }`}
                  title={phase.subtitle[locale]}
                >
                  <PhaseIcon size={10} />
                  <span className="hidden sm:inline">{phase.label[locale]}</span>
                  <span className="sm:hidden">{phase.shortLabel[locale]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden font-mono-tech text-[9px] uppercase tracking-[0.12em] text-[#C9C0B2] xl:inline">
            PD {config.pdMm} mm
          </span>
          <button
            type="button"
            data-testid="optician-autocycle-toggle"
            aria-pressed={autoCycle}
            onClick={handleToggleAutoCycle}
            className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] transition-colors ${
              autoCycle
                ? 'border-[#6EDBB5]/65 bg-[#152821] text-[#8AEBC8]'
                : 'border-white/18 bg-[#1E1A16] text-[#DDD5C7] hover:border-[#E5C98E] hover:text-[#E5C98E]'
            }`}
            title={
              locale === 'en'
                ? 'Toggle automatic Parisian optician choreography cycle'
                : 'Bật hoặc tắt tự động chuyển pha nghệ nhân'
            }
          >
            {autoCycle ? <Pause size={10} /> : <Play size={10} />}
            <span>{locale === 'en' ? 'Auto-Cycle' : 'Tự Động'}</span>
          </button>
        </div>
      </div>

      {/* Bottom Floating Camera, Lighting & Explode Dock (<= 54px desktop height, >= 7:1 contrast) */}
      <div
        data-testid="vitrine-bottom-dock"
        className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFC082]/25 bg-[#12100E]/96 px-3 py-2 text-[#F7F3EB] sm:px-4"
      >
        {/* 6 Camera Mode Buttons */}
        <div
          role="group"
          aria-label={locale === 'en' ? '6 Studio Camera Modes' : '6 Chế Độ Camera Studio'}
          className="flex flex-wrap items-center gap-1"
        >
          <span className="mr-1 hidden items-center gap-1 font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#CFC7BA] xl:inline-flex">
            <Camera size={11} className="text-[#E5C98E]" />
            {locale === 'en' ? 'CAM' : 'GÓC'}
          </span>
          {CAMERA_MODES.map((m) => {
            const active = cameraMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                data-testid={`cam-mode-${m.id}`}
                onClick={() => onCameraModeChange(m.id)}
                className={`border px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] transition-colors ${
                  active
                    ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                    : 'border-white/18 bg-[#1E1A17] text-[#F2ECE2] hover:border-[#E5C98E]/70 hover:text-[#E5C98E]'
                }`}
                title={locale === 'en' ? m.labelEn : m.labelVi}
              >
                {locale === 'en' ? m.shortEn : m.shortVi}
              </button>
            );
          })}
        </div>

        {/* Lighting Mood Presets + Explode Assembly Scrubber */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 border-r border-white/15 pr-2">
            {(
              [
                { id: 'milan-daylight', labelEn: 'Daylight', labelVi: 'Ban Ngày', Icon: Sun },
                { id: 'golden-atelier', labelEn: 'Golden', labelVi: 'Hoàng Hôn', Icon: Sparkles },
                { id: 'evening-spotlight', labelEn: 'Night', labelVi: 'Đêm Salon', Icon: Moon },
              ] as const
            ).map(({ id, labelEn, labelVi, Icon }) => {
              const active = lightingPreset === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`lighting-${id}`}
                  onClick={() => onLightingPresetChange(id)}
                  className={`inline-flex items-center gap-1 border px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] transition-colors ${
                    active
                      ? 'border-[#E5C98E] bg-[#2D251C] text-[#F5DCAA]'
                      : 'border-white/15 bg-[#1B1815] text-[#DDD5C7] hover:border-[#E5C98E]/60 hover:text-[#FAF7F2]'
                  }`}
                >
                  <Icon size={10} />
                  <span>{locale === 'en' ? labelEn : labelVi}</span>
                </button>
              );
            })}
          </div>

          {/* Live Explode Scrubber */}
          <label className="flex items-center gap-2 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] text-[#E8E2D7]">
            <Layers size={11} className="text-[#E5C98E]" />
            <span>{locale === 'en' ? 'Explode' : 'Tách'}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              data-testid="explode-slider"
              aria-label="Exploded craftsmanship assembly factor"
              value={Math.round(explodedAmount * 100)}
              onChange={(e) => onExplodedChange(Number(e.target.value) / 100)}
              className="h-1 w-20 accent-[#E5C98E] sm:w-24"
            />
            <span className="w-7 text-right text-[#E5C98E]">{Math.round(explodedAmount * 100)}%</span>
          </label>

          {/* Direct 3D Polarization Indicator when active */}
          {cameraMode === 'polarization-rig' && (
            <span className="hidden items-center gap-1 border border-[#E5C98E]/50 bg-[#2A2218] px-2 py-0.5 font-mono-tech text-[9px] text-[#F5DCAA] xl:inline-flex">
              <Eye size={10} />
              <span>MALUS {config.analyzerAngleDeg.toFixed(0)}°</span>
            </span>
          )}
          <span className="hidden items-center gap-1 font-mono-tech text-[9px] text-[#B8AFA0] 2xl:inline-flex">
            <SlidersHorizontal size={10} />
            <span>{locale === 'en' ? 'Click 3D Part' : 'Nhấn Chi Tiết 3D'}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

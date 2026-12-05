import React from 'react';
import type { LensOpticalSpectrumReport } from '../types/atelierWorkbench';
import type { Locale } from '../types/commerce';

interface AtelierSpectralSvgProps {
  spectrum: LensOpticalSpectrumReport;
  locale: Locale;
  compact?: boolean;
}

/**
 * Live 380-780 nm Optical Spectral Transmittance SVG Curve synchronized 1:1
 * with the active 3D OpticalLensSpectralGLSL shader and Malus polarization rig.
 */
export const AtelierSpectralSvg: React.FC<AtelierSpectralSvgProps> = ({
  spectrum,
  locale,
  compact = false,
}) => {
  const w = 440;
  const h = 188;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xForWl = (wl: number) => padL + ((wl - 380) / 400) * plotW;
  const yForPct = (pct: number) => padT + (1 - Math.max(0, Math.min(100, pct)) / 100) * plotH;

  const activePoints = spectrum.samples
    .map((s) => `${xForWl(s.wavelengthNm).toFixed(1)},${yForPct(s.transmittancePct).toFixed(1)}`)
    .join(' ');
  const baselinePoints = spectrum.samples
    .map((s) => `${xForWl(s.wavelengthNm).toFixed(1)},${yForPct(s.baselineArPct).toFixed(1)}`)
    .join(' ');

  const areaPath = [
    `M ${xForWl(380).toFixed(1)},${yForPct(0).toFixed(1)}`,
    ...spectrum.samples.map(
      (s) => `L ${xForWl(s.wavelengthNm).toFixed(1)},${yForPct(s.transmittancePct).toFixed(1)}`
    ),
    `L ${xForWl(780).toFixed(1)},${yForPct(0).toFixed(1)}`,
    'Z',
  ].join(' ');

  return (
    <div className="border border-white/15 bg-[#0F0E0D] p-2.5 text-[#F4EFE6]">
      <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#E5C98E]">
          {locale === 'en' ? '380-780 nm Spectral Transmittance' : 'Phổ Truyền Sáng 380-780 nm'}
        </span>
        <span className="text-[#CFC7BA]">
          VLT {spectrum.vltPercent.toFixed(1)}% · {spectrum.filterCategory}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        data-testid="spectral-transmittance-svg"
        className={`w-full border border-white/10 bg-[#141210] ${compact ? 'h-[155px]' : 'h-[210px]'}`}
      >
        <defs>
          <linearGradient id="mvVisSpectrumBar" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6B3FA0" />
            <stop offset="16%" stopColor="#3B6EE8" />
            <stop offset="34%" stopColor="#28C2B8" />
            <stop offset="52%" stopColor="#5EC956" />
            <stop offset="70%" stopColor="#E8C242" />
            <stop offset="86%" stopColor="#E66B2C" />
            <stop offset="100%" stopColor="#A62323" />
          </linearGradient>
          <linearGradient id="mvCurveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={spectrum.shaderArSheenHex} stopOpacity="0.45" />
            <stop offset="100%" stopColor={spectrum.shaderTopHex} stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* UV400 Cutoff Band (380-400nm) & HEV Blue Band (415-455nm) */}
        <rect
          x={xForWl(380)}
          y={padT}
          width={xForWl(400) - xForWl(380)}
          height={plotH}
          fill="rgba(147, 94, 214, 0.16)"
        />
        <rect
          x={xForWl(415)}
          y={padT}
          width={xForWl(455) - xForWl(415)}
          height={plotH}
          fill="rgba(76, 148, 255, 0.14)"
        />

        {/* Horizontal % Gridlines */}
        {[0, 25, 50, 75, 100].map((pct) => {
          const y = yForPct(pct);
          return (
            <g key={pct}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fill="#B8AFA0" fontSize="8" fontFamily="JetBrains Mono, monospace">
                {pct}
              </text>
            </g>
          );
        })}

        {/* Baseline Clear AR reference curve */}
        <polyline
          points={baselinePoints}
          fill="none"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="1.1"
          strokeDasharray="3 3"
        />

        {/* Active 3D Lens Spectral Curve Fill + Stroke */}
        <path d={areaPath} fill="url(#mvCurveFill)" />
        <polyline
          points={activePoints}
          fill="none"
          stroke="#E5C98E"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Visible Spectrum Reference Strip along X-axis */}
        <rect x={padL} y={padT + plotH + 3} width={plotW} height="5" fill="url(#mvVisSpectrumBar)" opacity="0.85" />

        {/* Wavelength Axis Ticks */}
        {[380, 420, 500, 580, 660, 740, 780].map((wl) => (
          <text
            key={wl}
            x={xForWl(wl)}
            y={h - 6}
            textAnchor="middle"
            fill="#CFC7BA"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
          >
            {wl}
          </text>
        ))}

        {/* Band labels */}
        <text x={xForWl(390)} y={padT + 10} textAnchor="middle" fill="#C9A8FF" fontSize="7.2" fontFamily="JetBrains Mono, monospace">
          UV400
        </text>
        <text x={xForWl(435)} y={padT + 10} textAnchor="middle" fill="#8BC0FF" fontSize="7.2" fontFamily="JetBrains Mono, monospace">
          HEV BLUE
        </text>
      </svg>
    </div>
  );
};

import React, { useRef, useState } from 'react';
import { Ruler, Trash2 } from 'lucide-react';
import { TITANIUM_RIM_DEPTH_MM } from '../engines/prescriptionOpticalEngine';
import type {
  AnthropometricRxResult,
  AtelierEditionConfig,
  MeasurementRuler2D,
} from '../types/atelierWorkbench';
import type { Locale } from '../types/commerce';

interface AtelierCadBlueprintSvgProps {
  config: AtelierEditionConfig;
  rx: AnthropometricRxResult;
  locale: Locale;
  compact?: boolean;
}

/**
 * Interactive 2D Technical Eyewear CAD Blueprint + Click-Drag Millimeter Measurement Ruler
 * + Live Diopter Meniscus Lens-Edge Cross-Section Thickness Visualizer.
 */
export const AtelierCadBlueprintSvg: React.FC<AtelierCadBlueprintSvgProps> = ({
  config,
  rx,
  locale,
  compact = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [rulers, setRulers] = useState<MeasurementRuler2D[]>([
    {
      id: 'default-pd-ruler',
      startMm: [-config.pdMm / 2, 0],
      endMm: [config.pdMm / 2, 0],
      distanceMm: config.pdMm,
    },
  ]);
  const [draftStart, setDraftStart] = useState<readonly [number, number] | null>(null);
  const [draftEnd, setDraftEnd] = useState<readonly [number, number] | null>(null);

  // Coordinate space: viewBox 0..480 x 0..240; scale 2.6 px per mm around center (240, 108)
  const cx = 240;
  const cy = 104;
  const pxPerMm = 2.65;

  const toSvg = (mmX: number, mmY: number): [number, number] => [
    cx + mmX * pxPerMm,
    cy - mmY * pxPerMm,
  ];

  const clientToMm = (clientX: number, clientY: number): readonly [number, number] => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 480;
    const vy = ((clientY - rect.top) / Math.max(rect.height, 1)) * 240;
    return [
      Math.round(((vx - cx) / pxPerMm) * 10) / 10,
      Math.round(((cy - vy) / pxPerMm) * 10) / 10,
    ];
  };

  const lensW = config.lensWidthMm;
  const lensH = Math.round(lensW * 0.82 * 10) / 10;
  const bridge = config.bridgeMm;
  const totalFrontMm = Math.round((lensW * 2 + bridge + 16) * 10) / 10;

  const leftCenterMmX = -(bridge / 2 + lensW / 2);
  const rightCenterMmX = bridge / 2 + lensW / 2;
  const leftPupilMmX = -config.pdMm / 2;
  const rightPupilMmX = config.pdMm / 2;

  const makePantoPath = (centerMmX: number, wMm: number, hMm: number) => {
    const hw = (wMm / 2) * pxPerMm;
    const hh = (hMm / 2) * pxPerMm;
    const [sx, sy] = toSvg(centerMmX, 0);
    return [
      `M ${(sx - hw * 0.78).toFixed(1)},${(sy - hh * 0.94).toFixed(1)}`,
      `Q ${sx.toFixed(1)},${(sy - hh * 1.04).toFixed(1)} ${(sx + hw * 0.78).toFixed(1)},${(sy - hh * 0.94).toFixed(1)}`,
      `Q ${(sx + hw * 1.04).toFixed(1)},${(sy - hh * 0.52).toFixed(1)} ${(sx + hw * 0.96).toFixed(1)},${(sy + hh * 0.16).toFixed(1)}`,
      `Q ${(sx + hw * 0.82).toFixed(1)},${(sy + hh * 1.02).toFixed(1)} ${sx.toFixed(1)},${(sy + hh * 1.02).toFixed(1)}`,
      `Q ${(sx - hw * 0.82).toFixed(1)},${(sy + hh * 1.02).toFixed(1)} ${(sx - hw * 0.96).toFixed(1)},${(sy + hh * 0.16).toFixed(1)}`,
      `Q ${(sx - hw * 1.04).toFixed(1)},${(sy - hh * 0.52).toFixed(1)} ${(sx - hw * 0.78).toFixed(1)},${(sy - hh * 0.94).toFixed(1)}`,
      'Z',
    ].join(' ');
  };

  // Lens Cross-Section Meniscus Thickness Profile (Bottom-Right Inset Box)
  const crossScale = 5.4;
  const edgeHalfPx = Math.min(28, (rx.edgeThicknessMm * crossScale) / 2);
  const centerHalfPx = Math.min(24, (rx.centerThicknessMm * crossScale) / 2);
  const rimHalfPx = (TITANIUM_RIM_DEPTH_MM * crossScale) / 2;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = clientToMm(e.clientX, e.clientY);
    setDraftStart(pt);
    setDraftEnd(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draftStart) return;
    setDraftEnd(clientToMm(e.clientX, e.clientY));
  };

  const handlePointerUp = () => {
    if (draftStart && draftEnd) {
      const dist = Math.round(
        Math.hypot(draftEnd[0] - draftStart[0], draftEnd[1] - draftStart[1]) * 10
      ) / 10;
      if (dist >= 2.0) {
        setRulers((prev) => [
          ...prev.slice(-2),
          {
            id: `ruler-${Date.now()}`,
            startMm: draftStart,
            endMm: draftEnd,
            distanceMm: dist,
          },
        ]);
      }
    }
    setDraftStart(null);
    setDraftEnd(null);
  };

  const allRulers = [
    ...rulers,
    ...(draftStart && draftEnd
      ? [
          {
            id: 'draft',
            startMm: draftStart,
            endMm: draftEnd,
            distanceMm:
              Math.round(
                Math.hypot(draftEnd[0] - draftStart[0], draftEnd[1] - draftStart[1]) * 10
              ) / 10,
          },
        ]
      : []),
  ];

  return (
    <div className="border border-white/15 bg-[#0F0E0D] p-2.5 text-[#F4EFE6]">
      <div className="mb-1.5 flex items-center justify-between gap-2 font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="inline-flex items-center gap-1.5 text-[#E5C98E]">
          <Ruler size={11} />
          {locale === 'en'
            ? '2D CAD Blueprint · Drag to Measure (mm)'
            : 'Bản Vẽ CAD 2D · Kéo Thước Đo (mm)'}
        </span>
        {rulers.length > 0 && (
          <button
            type="button"
            data-testid="clear-cad-rulers-btn"
            onClick={() => setRulers([])}
            className="inline-flex items-center gap-1 border border-white/20 px-1.5 py-0.5 text-[8.5px] text-[#D8CFC2] hover:border-[#E5C98E] hover:text-[#E5C98E]"
          >
            <Trash2 size={9} />
            <span>{locale === 'en' ? 'Clear' : 'Xóa'}</span>
          </button>
        )}
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 480 240"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        data-testid="cad-blueprint-svg"
        className={`w-full cursor-crosshair select-none border border-white/10 bg-[#141210] ${
          compact ? 'h-[170px]' : 'h-[230px]'
        }`}
      >
        <defs>
          <pattern id="mvCadGrid" width="26.5" height="26.5" patternUnits="userSpaceOnUse">
            <path
              d="M 26.5 0 L 0 0 0 26.5"
              fill="none"
              stroke="rgba(229,201,142,0.09)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect x="0" y="0" width="480" height="240" fill="url(#mvCadGrid)" />

        {/* Center optical axes */}
        <line x1="240" y1="14" x2="240" y2="188" stroke="rgba(229,201,142,0.22)" strokeDasharray="4 4" strokeWidth="0.8" />
        <line x1="20" y1={cy} x2="365" y2={cy} stroke="rgba(229,201,142,0.18)" strokeDasharray="4 4" strokeWidth="0.8" />

        {/* Outer sculpted front rim silhouette */}
        <path
          d={makePantoPath(leftCenterMmX, lensW + 7.5, lensH + 7.5)}
          fill="rgba(229,201,142,0.08)"
          stroke="#E5C98E"
          strokeWidth="1.6"
        />
        <path
          d={makePantoPath(rightCenterMmX, lensW + 7.5, lensH + 7.5)}
          fill="rgba(229,201,142,0.08)"
          stroke="#E5C98E"
          strokeWidth="1.6"
        />

        {/* Inner optical aperture */}
        <path
          d={makePantoPath(leftCenterMmX, lensW, lensH)}
          fill="rgba(184,106,42,0.14)"
          stroke="#F5F0E6"
          strokeWidth="1.0"
          strokeDasharray="3 2"
        />
        <path
          d={makePantoPath(rightCenterMmX, lensW, lensH)}
          fill="rgba(184,106,42,0.14)"
          stroke="#F5F0E6"
          strokeWidth="1.0"
          strokeDasharray="3 2"
        />

        {/* Keyhole Arch Bridge Bar */}
        <path
          d={`M ${toSvg(-bridge / 2 - 2, 10).join(',')} Q ${cx},${cy - 36} ${toSvg(bridge / 2 + 2, 10).join(',')}`}
          fill="none"
          stroke="#E5C98E"
          strokeWidth="2.4"
        />

        {/* Pupil Optical Centers (OD & OS) */}
        {[
          { x: leftPupilMmX, label: 'OD' },
          { x: rightPupilMmX, label: 'OS' },
        ].map((p) => {
          const [px, py] = toSvg(p.x, 0);
          return (
            <g key={p.label}>
              <circle cx={px} cy={py} r="5.5" fill="none" stroke="#6EDBB5" strokeWidth="1.2" />
              <circle cx={px} cy={py} r="1.8" fill="#6EDBB5" />
              <text x={px} y={py - 10} textAnchor="middle" fill="#6EDBB5" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                {p.label}
              </text>
            </g>
          );
        })}

        {/* Dimension Annotations: Total Width, Lens Width, Bridge, Temple */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#E5C98E">
          <line
            x1={toSvg(-totalFrontMm / 2, 32)[0]}
            y1="26"
            x2={toSvg(totalFrontMm / 2, 32)[0]}
            y2="26"
            stroke="#E5C98E"
            strokeWidth="0.9"
          />
          <text x={cx} y="21" textAnchor="middle">
            FRONT {totalFrontMm.toFixed(1)} mm · BRIDGE {bridge} mm · LENS {lensW} mm · TEMPLE {config.templeLengthMm} mm
          </text>
          <text x="22" y="226" fill="#CFC7BA" fontSize="8.5">
            PD {config.pdMm} mm · DEC {rx.decentrationPerEyeMm.toFixed(1)} mm/EYE · VERTEX {config.vertexDistanceMm} mm
          </text>
        </g>

        {/* Cross-Section Lens Edge Thickness Inset (Right side x=376..470) */}
        <g transform="translate(374, 42)">
          <rect x="0" y="0" width="96" height="154" fill="#181512" stroke="rgba(229,201,142,0.3)" strokeWidth="0.9" />
          <text x="48" y="14" textAnchor="middle" fill="#E5C98E" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            EDGE PROFILE
          </text>
          {/* 4.0mm Titanium Rim Depth Reference Bracket */}
          <rect
            x={48 - rimHalfPx}
            y="26"
            width={rimHalfPx * 2}
            height="92"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeDasharray="2 2"
            strokeWidth="0.9"
          />
          {/* Meniscus Lens Cross-Section */}
          <path
            d={`M ${(48 - edgeHalfPx).toFixed(1)},28 Q ${(48 - centerHalfPx - 6).toFixed(1)},72 ${(48 - edgeHalfPx).toFixed(1)},116 L ${(48 + edgeHalfPx).toFixed(1)},116 Q ${(48 + centerHalfPx - 6).toFixed(1)},72 ${(48 + edgeHalfPx).toFixed(1)},28 Z`}
            fill={rx.fits4mmRim ? 'rgba(110,219,181,0.34)' : 'rgba(235,146,84,0.36)'}
            stroke={rx.fits4mmRim ? '#6EDBB5' : '#EB9254'}
            strokeWidth="1.4"
          />
          <text x="48" y="133" textAnchor="middle" fill="#FAF7F2" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {rx.edgeThicknessMm.toFixed(2)} mm
          </text>
          <text
            x="48"
            y="146"
            textAnchor="middle"
            fill={rx.fits4mmRim ? '#6EDBB5' : '#EB9254'}
            fontSize="7.2"
            fontFamily="JetBrains Mono, monospace"
          >
            {rx.fits4mmRim ? 'FLUSH 4mm RIM' : 'EXCEEDS 4mm'}
          </text>
        </g>

        {/* User Interactive Click-Drag Millimeter Rulers */}
        {allRulers.map((r) => {
          const [x1, y1] = toSvg(r.startMm[0], r.startMm[1]);
          const [x2, y2] = toSvg(r.endMm[0], r.endMm[1]);
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          return (
            <g key={r.id}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F3C978" strokeWidth="1.5" />
              <circle cx={x1} cy={y1} r="3" fill="#F3C978" />
              <circle cx={x2} cy={y2} r="3" fill="#F3C978" />
              <rect x={mx - 24} y={my - 14} width="48" height="13" rx="2" fill="#12100E" stroke="#F3C978" strokeWidth="0.8" />
              <text
                x={mx}
                y={my - 5}
                textAnchor="middle"
                fill="#F7F3EB"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                {r.distanceMm.toFixed(1)}mm
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

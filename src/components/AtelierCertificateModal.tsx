import React from 'react';
import { Award, Download, FileCode, FileText, Printer, X } from 'lucide-react';
import {
  buildAtelierDossierJson,
  buildAtelierDossierMarkdown,
  computeAnthropometricRxPhysics,
  computeBespokeBomAndWeight,
  computeLensOpticalSpectrum,
  formatSerialCode,
  getFrameMaterialSpec,
  getLensOpticSpec,
} from '../engines/atelierBespokeEngine';
import { formatMoney } from '../engines/currency';
import type { AtelierEditionConfig } from '../types/atelierWorkbench';
import type { Currency, Locale } from '../types/commerce';

interface AtelierCertificateModalProps {
  config: AtelierEditionConfig;
  currency: Currency;
  locale: Locale;
  certificateId: string;
  clientName: string;
  clientEmail: string;
  onClose: () => void;
}

function triggerFileDownload(filename: string, content: string, mime: string): void {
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

/**
 * Branded A4 Certificate of Authenticity & Bespoke Order PDF Modal
 * + 1-Click JSON and Markdown Technical Dossier Exporters.
 */
export const AtelierCertificateModal: React.FC<AtelierCertificateModalProps> = ({
  config,
  currency,
  locale,
  certificateId,
  clientName,
  clientEmail,
  onClose,
}) => {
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
  const serialCode = formatSerialCode(config.selectedSerialNumber);
  const issuedDate = new Date().toISOString().slice(0, 10);

  const handleDownloadJson = () => {
    const content = buildAtelierDossierJson(config, currency, certificateId, clientName);
    triggerFileDownload(
      `maison-vera-${serialCode.replace('/', '-')}.json`,
      content,
      'application/json;charset=utf-8'
    );
  };

  const handleDownloadMd = () => {
    const content = buildAtelierDossierMarkdown(config, currency, locale, certificateId, clientName);
    triggerFileDownload(
      `maison-vera-${serialCode.replace('/', '-')}.md`,
      content,
      'text/markdown;charset=utf-8'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Maison Vera Certificate of Authenticity"
      data-testid="certificate-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden border border-[#DFC082]/45 bg-[#FAF7F1] text-[#141210] shadow-2xl">
        {/* Non-print Action Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-black/15 bg-[#12100E] px-4 py-2.5 text-[#F7F3EB]">
          <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#E5C98E]">
            <Award size={14} />
            <span>
              {locale === 'en'
                ? 'A4 Certificate of Authenticity & Bespoke Order'
                : 'Chứng Nhận Chính Hãng A4 & Đơn Đặt Chế Tác'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="cert-print-pdf-btn"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 border border-[#E5C98E] bg-[#E5C98E] px-2.5 py-1 font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#12100E] hover:opacity-90"
            >
              <Printer size={12} />
              <span>{locale === 'en' ? 'Print / A4 PDF' : 'In / Xuất PDF A4'}</span>
            </button>
            <button
              type="button"
              data-testid="cert-export-json-btn"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1 border border-white/25 bg-[#1D1A17] px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] text-[#F7F3EB] hover:border-[#E5C98E]"
            >
              <FileCode size={11} />
              <span>JSON</span>
            </button>
            <button
              type="button"
              data-testid="cert-export-md-btn"
              onClick={handleDownloadMd}
              className="inline-flex items-center gap-1 border border-white/25 bg-[#1D1A17] px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] text-[#F7F3EB] hover:border-[#E5C98E]"
            >
              <FileText size={11} />
              <span>MD</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate"
              className="border border-white/25 p-1 text-[#D8CFC2] hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Printable Branded A4 Certificate Sheet */}
        <div id="printable-invoice" className="overflow-y-auto p-6 sm:p-10">
          <div className="border-2 border-[#1A1714] p-6 sm:p-8">
            <div className="border border-[#B69054] p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/15 pb-5">
                <div>
                  <p className="font-mono-tech text-[9.5px] uppercase tracking-[0.26em] text-[#8E5327]">
                    VIA MONTENAPOLEONE 18 · MILANO · SABAE VAULT
                  </p>
                  <h2 className="mt-1 font-serif-editorial text-4xl font-medium tracking-[0.18em] text-[#141210]">
                    MAISON VÉRA
                  </h2>
                  <p className="mt-1 font-serif-editorial text-lg italic text-[#5B5248]">
                    {locale === 'en'
                      ? 'Certificate of Authenticity & Haute-Eyewear Commission Dossier'
                      : 'Chứng Nhận Chính Hãng & Hồ Sơ Chế Tác Kính Haute-Eyewear'}
                  </p>
                </div>
                <div className="border border-[#1A1714] bg-[#F2ECE1] px-4 py-2.5 text-right font-mono-tech">
                  <div className="text-[9px] uppercase tracking-[0.18em] text-[#6A6055]">
                    NUMBERED EDITION
                  </div>
                  <div className="text-lg font-semibold text-[#141210]">{serialCode}</div>
                  <div className="text-[9px] text-[#8E5327]">{certificateId}</div>
                </div>
              </div>

              {/* Collector & Metallurgy Header */}
              <div className="mt-5 grid grid-cols-1 gap-4 border-b border-black/15 pb-5 sm:grid-cols-3">
                <div>
                  <div className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#6A6055]">
                    {locale === 'en' ? 'REGISTERED COLLECTOR' : 'CHỦ SỞ HỮU ĐĂNG KÝ'}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#141210]">
                    {clientName || 'Private Atelier Client'}
                  </div>
                  <div className="font-mono-tech text-[10px] text-[#5B5248]">
                    {clientEmail || 'concierge@maisonvera.it'}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#6A6055]">
                    {locale === 'en' ? 'CHASSIS & OPTICS' : 'VẬT LIỆU & QUANG HỌC'}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#141210]">{mat.label[locale]}</div>
                  <div className="font-mono-tech text-[10px] text-[#5B5248]">{lens.label[locale]}</div>
                </div>
                <div>
                  <div className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#6A6055]">
                    {locale === 'en' ? 'ISSUED & CAD STAMP' : 'NGÀY CẤP & MÃ CAD'}
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-semibold text-[#141210]">
                    {bom.blueprintCode} mm · {bom.totalMassGrams.toFixed(1)} g
                  </div>
                  <div className="font-mono-tech text-[10px] text-[#5B5248]">
                    {issuedDate} · {bom.sanitizedMonogram ? `MONO: ${bom.sanitizedMonogram}` : 'SABAE HALLMARK'}
                  </div>
                </div>
              </div>

              {/* Itemized BOM Table */}
              <div className="mt-5">
                <div className="mb-2 font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#6A6055]">
                  {locale === 'en' ? 'ITEMIZED BILL OF MATERIALS & MASS AUDIT' : 'BẢNG VẬT TƯ CHI TIẾT & TRỌNG LƯỢNG'}
                </div>
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-black/25 font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#5B5248]">
                      <th className="py-2">Component</th>
                      <th className="py-2">Specification</th>
                      <th className="py-2 text-right">Mass</th>
                      <th className="py-2 text-right">Valuation ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {bom.lines.map((line) => (
                      <tr key={line.id}>
                        <td className="py-2 font-medium text-[#141210]">{line.label[locale]}</td>
                        <td className="py-2 text-[11px] text-[#5B5248]">{line.detail[locale]}</td>
                        <td className="py-2 text-right font-mono-tech text-[11px]">
                          {line.massGrams.toFixed(1)} g
                        </td>
                        <td className="py-2 text-right font-mono-tech text-[11px] font-medium">
                          {formatMoney(line.priceUsd, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[#1A1714] font-mono-tech text-xs font-semibold">
                      <td colSpan={2} className="py-2.5 uppercase tracking-[0.12em]">
                        {locale === 'en' ? 'TOTAL COMMISSION VALUATION' : 'TỔNG GIÁ TRỊ CHẾ TÁC'}
                      </td>
                      <td className="py-2.5 text-right">{bom.totalMassGrams.toFixed(1)} g</td>
                      <td className="py-2.5 text-right text-[#8E5327]">
                        {formatMoney(bom.totalUsd, currency)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Optical Rx & Spectral Verification Footer */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-black/15 pt-4 font-mono-tech text-[10px] sm:grid-cols-4">
                <div className="bg-[#F2ECE1] p-2.5">
                  <div className="text-[8.5px] uppercase text-[#6A6055]">VLT / GLARE CUT</div>
                  <div className="mt-0.5 font-semibold text-[#141210]">
                    {spectrum.vltPercent.toFixed(1)}% / -{spectrum.glareAttenuationPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-[#F2ECE1] p-2.5">
                  <div className="text-[8.5px] uppercase text-[#6A6055]">UV400 / HEV CUT</div>
                  <div className="mt-0.5 font-semibold text-[#141210]">
                    {spectrum.uv400BlockPercent.toFixed(1)}% / {spectrum.hevBlueCutPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-[#F2ECE1] p-2.5">
                  <div className="text-[8.5px] uppercase text-[#6A6055]">VERTEX / EDGE MM</div>
                  <div className="mt-0.5 font-semibold text-[#141210]">
                    {config.vertexDistanceMm}mm / {rx.edgeThicknessMm.toFixed(2)}mm
                  </div>
                </div>
                <div className="bg-[#F2ECE1] p-2.5">
                  <div className="text-[8.5px] uppercase text-[#6A6055]">PRENTICE / FIT</div>
                  <div className="mt-0.5 font-semibold text-[#141210]">
                    {rx.prenticePrismDelta.toFixed(2)}Δ / {rx.fitScore}%
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between border-t border-black/15 pt-4 text-[10px] text-[#5B5248]">
                <div>
                  <div className="font-mono-tech uppercase tracking-[0.16em] text-[#141210]">
                    MAISON VÉRA OPTICAL ARCHIVE SEAL
                  </div>
                  <div>
                    EUR {formatMoney(bom.totalUsd, 'EUR')} · USD {formatMoney(bom.totalUsd, 'USD')} · GBP{' '}
                    {formatMoney(bom.totalUsd, 'GBP')} · VND {formatMoney(bom.totalUsd, 'VND')}
                  </div>
                </div>
                <div className="no-print inline-flex items-center gap-1 font-mono-tech text-[9.5px] text-[#8E5327]">
                  <Download size={11} />
                  <span>A4 PRINT READY</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

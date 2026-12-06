import React from 'react';
import { Award, PanelRightOpen, SlidersHorizontal } from 'lucide-react';
import { CURRENCY_META, SUPPORTED_CURRENCIES } from '../engines/currency';
import type { ApiConnectionMode, WorkbenchTabId } from '../types/atelierWorkbench';
import type { Currency, Locale } from '../types/commerce';

interface AtelierMastheadProps {
  locale: Locale;
  currency: Currency;
  apiMode: ApiConnectionMode;
  inspectorOpen: boolean;
  activeTab: WorkbenchTabId;
  onToggleLocale: () => void;
  onCycleCurrency: () => void;
  onOpenTab: (tab: WorkbenchTabId) => void;
  onToggleInspector: () => void;
  onOpenCertificate: () => void;
  docsLauncherSlot?: React.ReactNode;
}

/**
 * Compact <= 56px Milanese Via Montenapoleone Editorial Masthead
 * ensuring full-bleed 3D Vitrine Hero viewport dominance above the fold.
 */
export const AtelierMasthead: React.FC<AtelierMastheadProps> = ({
  locale,
  currency,
  apiMode,
  inspectorOpen,
  activeTab,
  onToggleLocale,
  onCycleCurrency,
  onOpenTab,
  onToggleInspector,
  onOpenCertificate,
  docsLauncherSlot,
}) => {
  return (
    <header className="sticky top-0 z-50 h-[52px] w-full border-b border-[#DFC082]/25 bg-[#12100E]/96 text-[#F7F3EB]">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
        {/* Left Wordmark + Milanese Flagship Stamp */}
        <div className="flex min-w-0 items-center gap-2.5">
          <a href="#top" className="flex shrink-0 items-baseline gap-2 leading-none">
            <span className="font-serif-editorial text-lg font-medium tracking-[0.22em] text-[#FAF7F2] sm:text-xl">
              MAISON VÉRA
            </span>
            <span className="hidden font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[#E5C98E] md:inline">
              MILANO · SABAE
            </span>
          </a>
          <span
            data-testid="api-mode-badge"
            className="hidden border border-white/18 bg-[#1E1A16] px-2 py-0.5 font-mono-tech text-[8.5px] uppercase tracking-[0.14em] text-[#D8CFC2] lg:inline-block"
          >
            {apiMode === 'live' ? 'LIVE API' : 'DETERMINISTIC TWIN'}
          </span>
        </div>

        {/* Center Quick Workbench Module Shortcuts (Desktop) */}
        <nav aria-label="Atelier Workbench Modules" className="hidden items-center gap-1 xl:flex">
          {(
            [
              { id: 'configurator', en: 'Configurator', vi: 'Chế Tác' },
              { id: 'fit-rx-cad', en: 'Fit & Rx CAD', vi: 'CAD & Rx' },
              { id: 'spectral-lab', en: 'Spectral Lab', vi: 'Quang Phổ' },
              { id: 'comparator', en: 'Compare (3)', vi: 'So Sánh (3)' },
              { id: 'edition-reserve', en: 'Reserve Vault', vi: 'Đặt Phiên Bản' },
            ] as const
          ).map((item) => {
            const active = inspectorOpen && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenTab(item.id)}
                className={`border px-2.5 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? 'border-[#E5C98E] bg-[#292217] text-[#F5DCAA]'
                    : 'border-transparent text-[#DDD5C7] hover:border-white/20 hover:text-[#FAF7F2]'
                }`}
              >
                {locale === 'en' ? item.en : item.vi}
              </button>
            );
          })}
        </nav>

        {/* Right Compact Controls (Currency EUR/USD/VND/GBP, EN/VI, Certificate, Inspector Toggle) */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="masthead-currency-btn"
            onClick={onCycleCurrency}
            className="border border-white/20 bg-[#1B1815] px-2 py-1 font-mono-tech text-[10px] tracking-[0.08em] text-[#FAF7F2] hover:border-[#E5C98E] hover:text-[#E5C98E]"
            title={`Cycle currency: ${SUPPORTED_CURRENCIES.join(' / ')}`}
          >
            {CURRENCY_META[currency].label}
          </button>

          <button
            type="button"
            data-testid="masthead-locale-btn"
            onClick={onToggleLocale}
            className="border border-white/20 bg-[#1B1815] px-2 py-1 font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#FAF7F2] hover:border-[#E5C98E] hover:text-[#E5C98E]"
            title="Toggle English / Vietnamese"
          >
            {locale.toUpperCase()}
          </button>

          {docsLauncherSlot}

          <button
            type="button"
            data-testid="masthead-cert-btn"
            onClick={onOpenCertificate}
            className="hidden items-center gap-1 border border-[#E5C98E]/65 bg-[#262016] px-2.5 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] text-[#F5DCAA] hover:bg-[#E5C98E] hover:text-[#12100E] sm:inline-flex"
          >
            <Award size={12} />
            <span>{locale === 'en' ? 'A4 Cert' : 'Chứng Nhận'}</span>
          </button>

          <button
            type="button"
            data-testid="masthead-inspector-toggle"
            onClick={onToggleInspector}
            className={`inline-flex items-center gap-1 border px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] ${
              inspectorOpen
                ? 'border-[#E5C98E] bg-[#E5C98E] font-semibold text-[#12100E]'
                : 'border-white/22 bg-[#1B1815] text-[#FAF7F2] hover:border-[#E5C98E]'
            }`}
          >
            {inspectorOpen ? <SlidersHorizontal size={11} /> : <PanelRightOpen size={11} />}
            <span className="hidden sm:inline">
              {locale === 'en' ? 'Inspector' : 'Điều Khiển'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

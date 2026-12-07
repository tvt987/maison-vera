import React, {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useState,
} from 'react';
import { BookOpen } from 'lucide-react';
import { AtelierMasthead } from './components/AtelierMasthead';
import { DEFAULT_ATELIER_CONFIG, formatSerialCode } from './engines/atelierDefaults';
import { SUPPORTED_CURRENCIES } from './engines/currency';
import type {
  ApiConnectionMode,
  AtelierCameraMode,
  AtelierEditionConfig,
  AtelierLightingPreset,
  AtelierPartId,
  BespokeEditionComparisonSlot,
  EditionReserveResponse,
  NumberedEditionSlot,
  WorkbenchTabId,
} from './types/atelierWorkbench';
import type { Currency, Locale } from './types/commerce';

const AtelierVitrine3DStage = lazy(() =>
  import('./components/AtelierVitrine3DStage').then((m) => ({ default: m.AtelierVitrine3DStage }))
);
const AtelierInspectorRail = lazy(() =>
  import('./components/AtelierInspectorRail').then((m) => ({ default: m.AtelierInspectorRail }))
);
const AtelierDeepLabsBand = lazy(() =>
  import('./components/AtelierDeepLabsBand').then((m) => ({ default: m.AtelierDeepLabsBand }))
);
const AtelierCertificateModal = lazy(() =>
  import('./components/AtelierCertificateModal').then((m) => ({
    default: m.AtelierCertificateModal,
  }))
);
const ProjectDocsDrawer = lazy(() =>
  import('./components/ProjectDocsDrawer').then((m) => ({
    default: m.ProjectDocsDrawer,
  }))
);

export const App: React.FC = () => {
  const [locale, setLocale] = useState<Locale>('en');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [apiMode, setApiMode] = useState<ApiConnectionMode>('deterministic-twin');

  const [config, setConfig] = useState<AtelierEditionConfig>(DEFAULT_ATELIER_CONFIG);
  const deferredConfig = useDeferredValue(config);

  const [cameraMode, setCameraMode] = useState<AtelierCameraMode>('hero');
  const [lightingPreset, setLightingPreset] = useState<AtelierLightingPreset>('milan-daylight');
  const [explodedAmount, setExplodedAmount] = useState<number>(0);
  const [selectedPart, setSelectedPart] = useState<AtelierPartId>('frame-front');

  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('configurator');
  const [certificateOpen, setCertificateOpen] = useState<boolean>(false);
  const [docsOpen, setDocsOpen] = useState<boolean>(false);

  const [comparisonSlots, setComparisonSlots] = useState<BespokeEditionComparisonSlot[]>([]);
  const [editionSlots, setEditionSlots] = useState<NumberedEditionSlot[]>([]);
  const [lastReservation, setLastReservation] = useState<EditionReserveResponse | null>(null);
  const [clientName, setClientName] = useState<string>('Truong Van Tinh');
  const [clientEmail, setClientEmail] = useState<string>('tinh@maisonvera.it');

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      import('./engines/apiClient'),
      import('./engines/atelierBespokeEngine'),
    ]).then(([apiMod, bespokeMod]) => {
      if (!mounted) return;
      startTransition(() => {
        setComparisonSlots((prev) =>
          prev.length > 0 ? prev : bespokeMod.createInitialComparisonSlots()
        );
      });
      void apiMod.atelierApiClient.fetchEditionLedger().then((res) => {
        if (!mounted) return;
        startTransition(() => {
          setEditionSlots(res.slots);
          setApiMode(res.apiMode);
        });
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleConfigPatch = useCallback((patch: Partial<AtelierEditionConfig>) => {
    startTransition(() => {
      setConfig((prev) => ({ ...prev, ...patch }));
    });
  }, []);

  const handleCameraModeChange = useCallback((mode: AtelierCameraMode) => {
    startTransition(() => {
      setCameraMode(mode);
      if (mode === 'exploded') {
        setExplodedAmount(1);
      } else {
        setExplodedAmount(0);
      }
      if (mode === 'evening-spotlight') {
        setLightingPreset('evening-spotlight');
      } else if (mode === 'hero') {
        setLightingPreset((prev) => (prev === 'evening-spotlight' ? 'milan-daylight' : prev));
      }
    });
  }, []);

  const handleLightingPresetChange = useCallback((preset: AtelierLightingPreset) => {
    startTransition(() => {
      setLightingPreset(preset);
      if (preset === 'evening-spotlight') {
        setCameraMode('evening-spotlight');
      }
    });
  }, []);

  const handleExplodedChange = useCallback((val: number) => {
    startTransition(() => {
      setExplodedAmount(val);
    });
  }, []);

  const handlePartSelect = useCallback((partId: AtelierPartId) => {
    startTransition(() => {
      setSelectedPart(partId);
      setInspectorOpen(true);
      setActiveTab('part-inspector');
    });
  }, []);

  const handleCycleCurrency = useCallback(() => {
    startTransition(() => {
      setCurrency((prev) => {
        const idx = SUPPORTED_CURRENCIES.indexOf(prev);
        return SUPPORTED_CURRENCIES[(idx + 1) % SUPPORTED_CURRENCIES.length];
      });
    });
  }, []);

  const handleOpenTab = useCallback((tab: WorkbenchTabId) => {
    startTransition(() => {
      setActiveTab(tab);
      setInspectorOpen(true);
    });
  }, []);

  const handleSaveComparisonSlot = useCallback(
    (slotIndex: number) => {
      void import('./engines/atelierBespokeEngine').then(({ buildComparisonSlotFromConfig }) => {
        const fresh = buildComparisonSlotFromConfig(config);
        startTransition(() => {
          setComparisonSlots((prev) => prev.map((item, i) => (i === slotIndex ? fresh : item)));
        });
      });
    },
    [config]
  );

  const handleLoadComparisonSlot = useCallback((slot: BespokeEditionComparisonSlot) => {
    startTransition(() => {
      setConfig({ ...slot.config });
    });
  }, []);

  const handleReserveSerial = useCallback(
    (serialNumber: number, overrideKey?: string, overrideEmail?: string) => {
      const idempotencyKey =
        overrideKey ?? `mv-lock-${serialNumber}-${clientEmail.trim().toLowerCase()}`;
      const emailToUse = overrideEmail ?? clientEmail;
      void import('./engines/apiClient').then(({ atelierApiClient }) =>
        atelierApiClient
          .reserveEdition({
            serialNumber,
            clientName,
            clientEmail: emailToUse,
            currency,
            idempotencyKey,
            config: { ...config, selectedSerialNumber: serialNumber },
          })
          .then(async (res) => {
            const refreshed = await atelierApiClient.fetchEditionLedger();
            startTransition(() => {
              setLastReservation(res);
              setApiMode(res.apiMode);
              setEditionSlots(refreshed.slots);
            });
          })
      );
    },
    [clientEmail, clientName, config, currency]
  );

  const handleOpenDocs = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: true } }));
    }
    setDocsOpen(true);
  }, []);

  const handleCloseDocs = useCallback(() => {
    setDocsOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: false } }));
    }
  }, []);

  const prefetchDocsDrawer = useCallback(() => {
    void import('./components/ProjectDocsDrawer');
  }, []);

  return (
    <div id="top" className="min-h-screen w-full overflow-x-clip bg-[#110F0D] text-[#F7F3EB]">
      {/* Compact <= 56px Milanese Editorial Masthead */}
      <AtelierMasthead
        locale={locale}
        currency={currency}
        apiMode={apiMode}
        inspectorOpen={inspectorOpen}
        activeTab={activeTab}
        onToggleLocale={() => startTransition(() => setLocale((l) => (l === 'en' ? 'vi' : 'en')))}
        onCycleCurrency={handleCycleCurrency}
        onOpenTab={handleOpenTab}
        onToggleInspector={() => setInspectorOpen((o) => !o)}
        onOpenCertificate={() => setCertificateOpen(true)}
        docsLauncherSlot={
          <button
            type="button"
            data-testid="project-docs-launcher"
            onMouseEnter={prefetchDocsDrawer}
            onFocus={prefetchDocsDrawer}
            onClick={handleOpenDocs}
            className="inline-flex shrink-0 items-center gap-1 border border-[#E5C98E]/70 bg-[#251E15] px-2 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] text-[#F5DCAA] transition-colors hover:bg-[#E5C98E] hover:text-[#12100E]"
            title={
              locale === 'en'
                ? 'Open 4-File Project & Technical Documentation'
                : 'Mở 4 Tài Liệu Tổng Quan & Công Nghệ Dự Án'
            }
          >
            <BookOpen size={11} aria-hidden="true" />
            <span className="hidden xl:inline">
              {locale === 'en' ? 'Docs & Tech' : 'Tài Liệu'}
            </span>
            <span className="xl:hidden">{locale === 'en' ? 'Docs' : 'Tài Liệu'}</span>
          </button>
        }
      />

      {/* Persistent Full-Bleed 3D Milanese Flagship Vitrine + Collapsible Inspector */}
      <main>
        <section
          aria-label="Maison Vera 3D Flagship Vitrine Workbench"
          className="relative flex w-full flex-col lg:h-[calc(100vh-52px)] lg:min-h-[680px] lg:flex-row"
        >
          {/* Persistent Full-Bleed 3D Atelier Stage (NEVER unmounts on tab/drawer switches!) */}
          <div className="relative min-h-[540px] w-full flex-1 lg:h-full lg:min-h-0">
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#181512] font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#E5C98E]">
                  CALIBRATING VIA MONTENAPOLEONE 3D VITRINE...
                </div>
              }
            >
              <AtelierVitrine3DStage
                config={deferredConfig}
                cameraMode={cameraMode}
                lightingPreset={lightingPreset}
                explodedAmount={explodedAmount}
                selectedPart={selectedPart}
                locale={locale}
                onCameraModeChange={handleCameraModeChange}
                onLightingPresetChange={handleLightingPresetChange}
                onExplodedChange={handleExplodedChange}
                onPartSelect={handlePartSelect}
              />
            </Suspense>
          </div>

          {/* Collapsible High-Contrast Inspector Rail (>= 7:1 Contrast) */}
          {inspectorOpen && (
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#12100E] font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#E5C98E] lg:w-[396px]">
                  LOADING ATELIER INSPECTOR...
                </div>
              }
            >
              <AtelierInspectorRail
                config={config}
                activeTab={activeTab}
                selectedPart={selectedPart}
                locale={locale}
                currency={currency}
                apiMode={apiMode}
                comparisonSlots={comparisonSlots}
                editionSlots={editionSlots}
                lastReservation={lastReservation}
                clientName={clientName}
                clientEmail={clientEmail}
                onClientNameChange={setClientName}
                onClientEmailChange={setClientEmail}
                onTabChange={(tab) => startTransition(() => setActiveTab(tab))}
                onConfigPatch={handleConfigPatch}
                onPartSelect={setSelectedPart}
                onCameraModeChange={handleCameraModeChange}
                onCurrencyChange={(c) => startTransition(() => setCurrency(c))}
                onSaveComparisonSlot={handleSaveComparisonSlot}
                onLoadComparisonSlot={handleLoadComparisonSlot}
                onReserveSerial={handleReserveSerial}
                onOpenCertificate={() => setCertificateOpen(true)}
                onCollapse={() => setInspectorOpen(false)}
              />
            </Suspense>
          )}
        </section>

        {/* Below-Fold Full-Width Coupled CAD, Spectral & 3-Edition Comparison Workbench */}
        <Suspense fallback={null}>
          <AtelierDeepLabsBand
            config={deferredConfig}
            locale={locale}
            currency={currency}
            comparisonSlots={comparisonSlots}
            onLoadComparisonSlot={handleLoadComparisonSlot}
            onSaveComparisonSlot={handleSaveComparisonSlot}
            onCameraModeChange={handleCameraModeChange}
            onOpenCertificate={() => setCertificateOpen(true)}
          />
        </Suspense>
      </main>

      {/* Minimal Milanese Footer */}
      <footer className="border-t border-white/10 bg-[#0C0B0A] px-4 py-6 text-center font-mono-tech text-[9.5px] uppercase tracking-[0.2em] text-[#A9A091]">
        MAISON VÉRA MILANO · VIA MONTENAPOLEONE 18 · SABAE GRADE-5 TITANIUM ATELIER · .NET 10 PARITY
      </footer>

      {/* Lazy 4-File Project & Engineering Docs Drawer (0 KB fetched at T=0 until opened!) */}
      {docsOpen && (
        <Suspense fallback={null}>
          <ProjectDocsDrawer
            locale={locale}
            open={docsOpen}
            onClose={handleCloseDocs}
          />
        </Suspense>
      )}

      {/* Branded A4 Certificate of Authenticity & Bespoke Order PDF Modal */}
      {certificateOpen && (
        <Suspense fallback={null}>
          <AtelierCertificateModal
            config={deferredConfig}
            currency={currency}
            locale={locale}
            certificateId={
              lastReservation?.certificateId ??
              `CERT-${formatSerialCode(deferredConfig.selectedSerialNumber).replace('/', '-')}-MILANO`
            }
            clientName={clientName}
            clientEmail={clientEmail}
            onClose={() => setCertificateOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;

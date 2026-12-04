import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { AtelierCurtain } from './components/AtelierCurtain';
import { HeroShowcase } from './components/HeroShowcase';
import { Navbar } from './components/Navbar';
import { RunwayTicker } from './components/RunwayTicker';
import { ToastStack } from './components/ToastStack';
import { StoreProvider, useStore } from './context/StoreContext';

const BespokeSizingLab = lazy(() =>
  import('./components/BespokeSizingLab').then((m) => ({ default: m.BespokeSizingLab }))
);
const OpticalRxLab = lazy(() =>
  import('./components/OpticalRxLab').then((m) => ({ default: m.OpticalRxLab }))
);
const PolarizedGlareLab = lazy(() =>
  import('./components/PolarizedGlareLab').then((m) => ({ default: m.PolarizedGlareLab }))
);
const EditorialLookbook = lazy(() =>
  import('./components/EditorialLookbook').then((m) => ({ default: m.EditorialLookbook }))
);
const CatalogSection = lazy(() =>
  import('./components/CatalogSection').then((m) => ({ default: m.CatalogSection }))
);
const CraftsmanshipStrip = lazy(() =>
  import('./components/CraftsmanshipStrip').then((m) => ({ default: m.CraftsmanshipStrip }))
);
const RecentlyViewedStrip = lazy(() =>
  import('./components/RecentlyViewedStrip').then((m) => ({ default: m.RecentlyViewedStrip }))
);
const PrivateVaultBanner = lazy(() =>
  import('./components/PrivateVaultBanner').then((m) => ({ default: m.PrivateVaultBanner }))
);
const AtelierManifesto = lazy(() =>
  import('./components/AtelierManifesto').then((m) => ({ default: m.AtelierManifesto }))
);
const CheckoutModal = lazy(() =>
  import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal }))
);
const CompareDockModal = lazy(() =>
  import('./components/CompareDockModal').then((m) => ({ default: m.CompareDockModal }))
);
const VipLookbookDrawer = lazy(() =>
  import('./components/VipLookbookDrawer').then((m) => ({ default: m.VipLookbookDrawer }))
);
const ProductQuickView = lazy(() =>
  import('./components/ProductQuickView').then((m) => ({ default: m.ProductQuickView }))
);
const AtelierStylistDrawer = lazy(() =>
  import('./components/AtelierStylistDrawer').then((m) => ({ default: m.AtelierStylistDrawer }))
);
const BagDrawer = lazy(() =>
  import('./components/BagDrawer').then((m) => ({ default: m.BagDrawer }))
);
const CommandSearchModal = lazy(() =>
  import('./components/CommandSearchModal').then((m) => ({ default: m.CommandSearchModal }))
);
const LookbookDrawer = lazy(() =>
  import('./components/LookbookDrawer').then((m) => ({ default: m.LookbookDrawer }))
);
const WishlistDrawer = lazy(() =>
  import('./components/WishlistDrawer').then((m) => ({ default: m.WishlistDrawer }))
);

const LabSectionFallback: React.FC<{ id: string; label: string }> = ({ id, label }) => (
  <section
    id={id}
    className="cv-auto border-b border-[var(--hairline)] bg-[var(--surface)] py-16 text-center"
  >
    <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[var(--ink-muted)]">
      {label}
    </span>
  </section>
);

const StorefrontShell: React.FC = () => {
  const {
    locale,
    hasActiveOverlay,
    stylistOpen,
    vipLookbookOpen,
    activeLookbookBundleId,
    quickViewProductId,
    searchOpen,
    shortcutsOpen,
    setShortcutsOpen,
    wishlistOpen,
    bagOpen,
    compareIds,
    checkoutOpen,
  } = useStore();
  const lenisRef = useRef<{ start: () => void; stop: () => void; destroy: () => void } | null>(null);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let disposed = false;
    let cleanup: (() => void) | null = null;

    void Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('lenis'),
    ]).then(([gsapMod, stMod, lenisMod]) => {
      if (disposed) return;
      const gsap = gsapMod.default;
      const ScrollTrigger = stMod.ScrollTrigger;
      const Lenis = lenisMod.default;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        touchMultiplier: 1.4,
      });
      lenisRef.current = lenis;

      lenis.on('scroll', ScrollTrigger.update);

      const tickerFn = (time: number) => {
        if (document.hidden) return;
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);

      const onVisibilityChange = () => {
        if (document.hidden) {
          lenis.stop();
        } else if (!hasActiveOverlay) {
          lenis.start();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      const ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((section) => {
          gsap.fromTo(
            section,
            { y: 18 },
            {
              y: 0,
              duration: 0.75,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 92%',
                once: true,
              },
            }
          );
        });

        gsap.fromTo(
          '.craft-card',
          { y: 20 },
          {
            y: 0,
            duration: 0.65,
            stagger: 0.09,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '#craft',
              start: 'top 86%',
              once: true,
            },
          }
        );
      });

      cleanup = () => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        ctx.revert();
        gsap.ticker.remove(tickerFn);
        lenis.destroy();
        lenisRef.current = null;
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    if (hasActiveOverlay) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [hasActiveOverlay]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <AtelierCurtain />
      <Navbar />
      <main>
        <HeroShowcase />
        <RunwayTicker />
        <Suspense fallback={<LabSectionFallback id="bespoke-lab" label="CALIBRATING SABAE MILLIMETER LAB..." />}>
          <div className="cv-auto">
            <BespokeSizingLab />
          </div>
        </Suspense>
        <Suspense fallback={<LabSectionFallback id="optical-rx-lab" label="LOADING OPTICAL RX SAGITTA LAB..." />}>
          <div className="cv-auto">
            <OpticalRxLab />
          </div>
        </Suspense>
        <Suspense fallback={<LabSectionFallback id="polarized-glare-lab" label="CALIBRATING POLARIZED GLARE & AR LAB..." />}>
          <div className="cv-auto">
            <PolarizedGlareLab />
          </div>
        </Suspense>
        <Suspense fallback={<LabSectionFallback id="lookbook" label="LOADING EDITORIAL LOOKBOOK..." />}>
          <div className="cv-auto">
            <EditorialLookbook />
          </div>
        </Suspense>
        <Suspense fallback={<LabSectionFallback id="collection" label="LOADING ARCHIVAL COLLECTION..." />}>
          <div className="cv-auto">
            <CatalogSection />
          </div>
        </Suspense>
        <Suspense fallback={<LabSectionFallback id="craft" label="LOADING SABAE CRAFTSMANSHIP..." />}>
          <div className="cv-auto">
            <CraftsmanshipStrip />
          </div>
        </Suspense>
        <Suspense fallback={null}>
          <RecentlyViewedStrip />
          <PrivateVaultBanner />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <AtelierManifesto />
      </Suspense>

      {/* Studio Keyboard Shortcuts Legend Popover (?) */}
      {shortcutsOpen && (
        <div
          data-testid="shortcuts-legend-panel"
          role="dialog"
          aria-label={locale === 'en' ? 'Atelier Keyboard Shortcuts' : 'Phím Tắt Studio Atelier'}
          className="fixed bottom-5 right-5 z-[90] w-72 max-w-[calc(100vw-2.5rem)] border border-[var(--hairline-strong)] bg-[var(--surface)] p-4 shadow-2xl"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--hairline)] pb-2">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink)]">
              <Keyboard size={13} strokeWidth={1.6} className="text-[var(--accent)]" />
              {locale === 'en' ? 'ATELIER SHORTCUTS' : 'PHÍM TẮT ATELIER'}
            </span>
            <button
              type="button"
              onClick={() => setShortcutsOpen(false)}
              className="border border-[var(--hairline)] p-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
              aria-label="Close shortcuts legend"
            >
              <X size={12} strokeWidth={1.6} />
            </button>
          </div>
          <div className="space-y-1.5 font-mono-tech text-[10.5px]">
            {[
              { k: '1-4', d: locale === 'en' ? 'Switch 3D / AR / CAD / Campaign' : 'Đổi chế độ 3D / AR / CAD / Ảnh' },
              { k: 'Space', d: locale === 'en' ? 'Play / Pause 3D orbit & sway' : 'Tạm dừng / Chạy xoay 3D' },
              { k: 'R', d: locale === 'en' ? 'Reset 3D camera & head pose' : 'Đặt lại góc máy & tư thế' },
              { k: 'L', d: locale === 'en' ? 'Toggle EN / VI language' : 'Đổi ngôn ngữ EN / VI' },
              { k: 'Ctrl+K', d: locale === 'en' ? 'Open archive search' : 'Mở tìm kiếm bộ sưu tập' },
              { k: '?', d: locale === 'en' ? 'Toggle shortcuts legend' : 'Hiện / Ẩn bảng phím tắt' },
            ].map((row) => (
              <div key={row.k} className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">{row.d}</span>
                <kbd className="border border-[var(--hairline-strong)] bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] text-[var(--ink)]">
                  {row.k}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* On-Demand Code-Split Overlays, Concierge Drawers & Comparison Matrix */}
      <Suspense fallback={null}>
        {stylistOpen && <AtelierStylistDrawer />}
        {vipLookbookOpen && <VipLookbookDrawer />}
        {activeLookbookBundleId && <LookbookDrawer />}
        {quickViewProductId && <ProductQuickView />}
        {searchOpen && <CommandSearchModal />}
        {wishlistOpen && <WishlistDrawer />}
        {bagOpen && <BagDrawer />}
        {compareIds.length > 0 && <CompareDockModal />}
        {checkoutOpen && <CheckoutModal />}
      </Suspense>
      <ToastStack />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <StoreProvider>
      <StorefrontShell />
    </StoreProvider>
  );
};

export default App;

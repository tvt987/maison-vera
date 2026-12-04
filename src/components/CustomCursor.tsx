import React, { useEffect, useRef, useState } from 'react';
import { clampFrameDeltaSeconds, frameRateIndependentLerp } from '../engines/wave9Smoothness';

export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState<string>('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isFinePointer =
      window.matchMedia &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (!isFinePointer || motionQuery?.matches) return;

    const pos = { x: -100, y: -100, tx: -100, ty: -100 };
    let rafId = 0;
    let isLoopActive = false;
    let lastMs = performance.now();

    const onMouseMove = (e: MouseEvent) => {
      pos.tx = e.clientX;
      pos.ty = e.clientY;
      if (!visible) setVisible(true);

      const target = e.target as HTMLElement | null;
      const cursorZone = target?.closest('[data-cursor]') as HTMLElement | null;
      setLabel(cursorZone?.getAttribute('data-cursor') ?? '');
    };

    const onMouseLeave = () => {
      setVisible(false);
    };

    const onScroll = () => {
      setLabel('');
    };

    const tick = (nowMs: number) => {
      if (document.hidden) {
        isLoopActive = false;
        rafId = 0;
        return;
      }
      const dt = clampFrameDeltaSeconds(nowMs, lastMs, 0.05);
      lastMs = nowMs;
      const alpha = frameRateIndependentLerp(13.5, dt);
      pos.x += (pos.tx - pos.x) * alpha;
      pos.y += (pos.ty - pos.y) * alpha;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isLoopActive || document.hidden) return;
      isLoopActive = true;
      lastMs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      isLoopActive = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopLoop();
    };
  }, [visible]);

  if (!visible || !label) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[120] hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--ink)] px-3.5 py-1.5 font-mono-tech text-[10px] tracking-[0.18em] text-[var(--surface)] shadow-lg lg:flex"
    >
      {label}
    </div>
  );
};

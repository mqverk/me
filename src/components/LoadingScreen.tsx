import { useEffect, useState } from 'react';
import { PORTFOLIO_CONFIG } from '../config/portfolio';

interface LoadingScreenProps {
  heroReady: boolean;
  discordReady: boolean;
  onExited?: () => void;
}

export function LoadingScreen({ heroReady, discordReady, onExited }: LoadingScreenProps) {
  const isReady = heroReady && discordReady;
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    if (!isReady) return;
    // Brief breath so the progress bar cleanly reaches 100% before fading away
    const fadeTimer = window.setTimeout(() => {
      setVisible(false);
    }, 140);
    const unmountTimer = window.setTimeout(() => {
      setMounted(false);
      onExited?.();
    }, 580);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [isReady, onExited]);

  useEffect(() => {
    if (!mounted || !visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mounted, visible]);

  if (!mounted) return null;

  const progress =
    isReady ? 100 : heroReady || discordReady ? 68 : 26;

  const statusText = isReady
    ? 'Ready'
    : !heroReady && !discordReady
      ? 'Loading artwork & presence…'
      : !heroReady
        ? 'Loading artwork…'
        : 'Checking Discord status…';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
      data-loading-screen="true"
      data-loading-state={visible ? 'visible' : 'exiting'}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0d0e0c] transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.015] pointer-events-none'
      }`}
    >
      {/* Subtle matching film grain + faint top slate glow */}
      <div
        aria-hidden="true"
        className="obsidian-grain absolute inset-0 pointer-events-none opacity-[0.045]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] max-w-full h-[360px]"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 0%, rgba(14, 27, 29, 0.72) 0%, rgba(13, 14, 12, 0) 74%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <p className="font-mono text-[10.5px] tracking-[0.2em] text-[#9b9a93] mb-3">
          {PORTFOLIO_CONFIG.DEV_HANDLE}
        </p>

        <h2 className="font-serif text-[44px] leading-none tracking-[-0.02em] text-[#f3f1ea]">
          Ayush<span className="italic text-[#ebe8dd]">.</span>
        </h2>

        {/* Minimal hairline progress track */}
        <div
          aria-hidden="true"
          className="mt-7 w-44 h-[2px] rounded-full bg-white/[0.1] overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[#ebe8dd] transition-[width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-3.5 font-mono text-[11px] tracking-[0.04em] text-[#9b9a93] min-h-[1rem]">
          {statusText}
        </p>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PORTFOLIO_CONFIG } from '../config/portfolio';

interface HeroSectionProps {
  bio: string;
  onViewWork: () => void;
  onViewStatus: () => void;
  onBackdropReady?: () => void;
}

interface WaifuBestItem {
  url?: string;
  url_gcore?: string;
  isNsfw?: boolean;
  isAnimated?: boolean;
  width?: number;
  height?: number;
  byteSize?: number;
}

interface WaifuBestResponse {
  items?: WaifuBestItem[];
}

function pickBestRandomImage(items: WaifuBestItem[]): string | null {
  const safeStatic = items.filter(
    (item) =>
      item.isNsfw !== true &&
      item.isAnimated !== true &&
      typeof (item.url_gcore || item.url) === 'string' &&
      (item.url_gcore || item.url || '').startsWith('https://'),
  );
  if (safeStatic.length === 0) return null;

  const landscape = safeStatic.filter((item) => (item.width || 0) >= (item.height || 1));
  const pool = landscape.length > 0 ? landscape : safeStatic;

  // Prefer lightweight images so scrolling down and back up stays instant with no re-decode stutter
  const ultraFastPool = pool.filter(
    (item) =>
      (!item.byteSize || item.byteSize <= 1.2 * 1024 * 1024) &&
      (!item.width || item.width <= 2000),
  );
  const fastPool = pool.filter((item) => !item.byteSize || item.byteSize <= 2.5 * 1024 * 1024);
  const finalPool = ultraFastPool.length > 0 ? ultraFastPool : fastPool.length > 0 ? fastPool : pool;

  const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
  return chosen.url_gcore || chosen.url || null;
}

export function HeroSection({ bio, onViewWork, onViewStatus, onBackdropReady }: HeroSectionProps) {
  const [backdropUrl, setBackdropUrl] = useState<string>(PORTFOLIO_CONFIG.HERO_BACKDROP_URL);
  const [isCustomLoaded, setIsCustomLoaded] = useState(false);
  const reportedReadyRef = useRef(false);
  const onBackdropReadyRef = useRef(onBackdropReady);

  useEffect(() => {
    onBackdropReadyRef.current = onBackdropReady;
  }, [onBackdropReady]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const markReady = () => {
      if (reportedReadyRef.current) return;
      reportedReadyRef.current = true;
      onBackdropReadyRef.current?.();
    };

    async function loadRandomBackdrop() {
      try {
        const res = await fetch(PORTFOLIO_CONFIG.HERO_RANDOM_API_URL, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const json = (await res.json()) as WaifuBestResponse;
        const picked = Array.isArray(json.items) ? pickBestRandomImage(json.items) : null;
        if (!cancelled && picked) {
          // Pre-decode offscreen so swapping in is instantaneous without a blank paint flash
          const preload = new Image();
          preload.referrerPolicy = 'no-referrer';
          preload.decoding = 'async';
          preload.src = picked;
          try {
            if (typeof preload.decode === 'function') {
              await preload.decode();
            }
          } catch {
            // Fall through to normal load/onError handling
          }
          if (!cancelled) {
            setBackdropUrl(picked);
            setIsCustomLoaded(true);
          }
        }
      } catch {
        // Keep bundled fallback backdrop cleanly if offline or aborted
      } finally {
        if (!cancelled) {
          markReady();
        }
      }
    }

    void loadRandomBackdrop();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return (
    <section id="home" className="relative isolate pt-28 pb-16 sm:pt-32 sm:pb-20 scroll-mt-24">
      {/* Content-width color waifu.best backdrop that fades off past the left/right content borders */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[calc(100%+2rem)] sm:w-[720px] max-w-[100vw] -z-10 overflow-hidden transform-gpu [backface-visibility:hidden] [will-change:transform]"
        style={{
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, black 11%, black 89%, transparent 100%)',
          maskImage:
            'linear-gradient(90deg, transparent 0%, black 11%, black 89%, transparent 100%)',
        }}
      >
        <img
          src={backdropUrl}
          alt=""
          referrerPolicy="no-referrer"
          decoding="async"
          loading="eager"
          fetchPriority="high"
          onError={() => {
            if (backdropUrl !== PORTFOLIO_CONFIG.HERO_BACKDROP_URL) {
              setBackdropUrl(PORTFOLIO_CONFIG.HERO_BACKDROP_URL);
              setIsCustomLoaded(false);
            }
          }}
          className={`w-full h-full object-cover object-[50%_24%] transform-gpu transition-opacity duration-300 ${
            isCustomLoaded ? 'opacity-[0.72]' : 'opacity-[0.4]'
          }`}
        />
        {/* Subtle vertical fade (top edge + deep fade into obsidian canvas at bottom) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(13,14,12,0.5) 0%, rgba(13,14,12,0.22) 34%, rgba(13,14,12,0.68) 76%, #0d0e0c 100%)',
          }}
        />
        {/* Soft horizontal scrim keeping hero typography crisp across any artwork */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(13,14,12,0.58) 0%, rgba(13,14,12,0.24) 52%, rgba(13,14,12,0.12) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-start">
        <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#d8d6cd] mb-4 drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)]">
          Software Developer
        </p>

        <h1 className="font-serif text-[clamp(3rem,9vw,4.35rem)] leading-[0.98] tracking-[-0.02em] text-[#f6f4ee] [text-wrap:balance] drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)]">
          Lean systems.
          <br />
          <span className="italic text-[#f0ede3]">Sharp tools.</span>
        </h1>

        <p className="mt-5 text-[15px] leading-[1.65] text-[#d2d0c7] max-w-[46ch] drop-shadow-[0_1px_10px_rgba(0,0,0,0.65)]">
          {bio || PORTFOLIO_CONFIG.DEFAULT_BIO}
        </p>

        <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onViewWork}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#ebe8dd] text-[#111110] px-6 py-3 text-[14px] font-semibold hover:bg-[#f3f1ea] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(235,232,221,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0b0a]"
          >
            <span>View selected work</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={onViewStatus}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.03] border border-white/[0.18] text-[#f3f1ea] px-6 py-3 text-[14px] font-medium hover:bg-white/[0.08] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/60"
          >
            <span>Live build status</span>
          </button>
        </div>
      </div>
    </section>
  );
}

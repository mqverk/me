import { useState } from 'react';
import {
  Activity,
  Briefcase,
  ChevronRight,
  Home,
  Mail,
  Music2,
} from 'lucide-react';
import type { UseMusicStatusResult } from '../hooks/useMusicStatus';
import { formatMusicSourceLabel } from '../utils/music';
import { LiquidGlass } from './LiquidGlass';

export type NavSectionId = 'home' | 'work' | 'status' | 'contact';

interface FloatingBottomStackProps {
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  music: UseMusicStatusResult;
  onOpenMusicModal: () => void;
}

const NAV_ITEMS: Array<{ id: NavSectionId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'work', label: 'Work', icon: Briefcase },
  { id: 'status', label: 'Status', icon: Activity },
  { id: 'contact', label: 'Contact', icon: Mail },
];

export function FloatingBottomStack({
  activeSection,
  onNavigate,
  music,
  onOpenMusicModal,
}: FloatingBottomStackProps) {
  const [artFailed, setArtFailed] = useState<string | null>(null);
  const { track, displayMode, progressPercent } = music;

  const isPlaying = displayMode === 'LIVE' && Boolean(track?.isPlaying);
  const sourceBadge =
    displayMode === 'LIVE'
      ? formatMusicSourceLabel(track?.source)
      : displayMode === 'LAST_PLAYED'
        ? `LAST PLAYED · ${formatMusicSourceLabel(track?.source)}`
        : null;

  const titleText = track?.title ?? 'Now building · Turmac';
  const subtitleText = track
    ? sourceBadge
      ? `${track.artist} · ${sourceBadge}`
      : track.artist
    : music.isConfigured
      ? 'Quiet right now'
      : 'Connect Spotify or Apple Music';

  const showArtwork = track?.artworkUrl && artFailed !== track.artworkUrl;
  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((item) => item.id === activeSection));

  return (
    <div className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[660px] flex flex-col gap-2">
      {/* Upper Frosted Glass Music Mini-Player */}
      <LiquidGlass as="aside" variant="pill" pressable className="rounded-full">
        <div className="relative">
          <button
            type="button"
            onClick={onOpenMusicModal}
            aria-label={`Open music details: ${titleText}`}
            className="w-full h-[52px] flex items-center gap-3 pl-2 pr-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ebe8dd]/70"
          >
            <div className="relative h-9 w-9 shrink-0 rounded-[11px] overflow-hidden bg-white/[0.08] border border-white/[0.12] flex items-center justify-center">
              {showArtwork ? (
                <img
                  src={track!.artworkUrl!}
                  alt={`${titleText} artwork`}
                  referrerPolicy="no-referrer"
                  onError={() => setArtFailed(track!.artworkUrl)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Music2 className="h-4 w-4 text-[#f3f1ea]/85" strokeWidth={1.8} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#f3f1ea] truncate leading-[1.2]">
                {titleText}
              </p>
              <p className="text-[11.5px] text-[#b8b7af] truncate leading-[1.25] mt-0.5">
                {subtitleText}
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              {isPlaying ? (
                <div className="flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
                  <span className="w-[2.5px] h-full rounded-full bg-[#34a866] eq-bar" style={{ animationDelay: '0ms' }} />
                  <span className="w-[2.5px] h-full rounded-full bg-[#34a866] eq-bar" style={{ animationDelay: '180ms' }} />
                  <span className="w-[2.5px] h-full rounded-full bg-[#34a866] eq-bar" style={{ animationDelay: '340ms' }} />
                </div>
              ) : (
                <ChevronRight className="h-4 w-4 text-[#f3f1ea]/60" strokeWidth={1.9} />
              )}
            </div>
          </button>

          {isPlaying && progressPercent > 0 && (
            <div
              aria-hidden="true"
              className="absolute left-5 right-5 bottom-[2px] h-[2px] rounded-full bg-white/14 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[#f3f1ea]/90 transition-transform duration-700 ease-linear origin-left"
                style={{ transform: `scaleX(${Math.max(0.01, progressPercent / 100)})` }}
              />
            </div>
          )}
        </div>
      </LiquidGlass>

      {/* Lower Frosted Glass Tab Bar */}
      <LiquidGlass as="nav" variant="pill" className="rounded-full p-[5px]">
        <div
          role="tablist"
          aria-label="Primary portfolio navigation"
          className="relative grid grid-cols-4 items-center"
        >
          <span
            aria-hidden="true"
            className="ios-tab-lens absolute top-0 bottom-0 left-0 w-1/4 rounded-full pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(${activeIdx * 100}%)` }}
          />

          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={label}
                onClick={() => onNavigate(id)}
                className={`relative z-10 h-[50px] rounded-full flex flex-col items-center justify-center gap-[3px] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70 ${
                  active ? 'text-[#f3f1ea]' : 'text-[#a8a79f] hover:text-[#f3f1ea]'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.1 : 1.75} />
                <span className="text-[10px] font-medium tracking-[0.01em] leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </LiquidGlass>
    </div>
  );
}

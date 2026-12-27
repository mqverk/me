import { useState } from 'react';
import { Menu } from 'lucide-react';
import { PORTFOLIO_CONFIG } from '../config/portfolio';
import type { DiscordPresenceStatus } from '../types/portfolio';
import { LiquidGlass } from './LiquidGlass';

interface FloatingHeaderProps {
  avatarUrl: string;
  discordStatus: DiscordPresenceStatus;
  isDiscordConnected: boolean;
  onOpenMenu: () => void;
}

const DISCORD_STATUS_META: Record<
  DiscordPresenceStatus,
  { label: string; shortLabel: string; color: string }
> = {
  online: { label: 'Online', shortLabel: 'Online', color: '#23a55a' },
  idle: { label: 'Idle', shortLabel: 'Idle', color: '#f0b232' },
  dnd: { label: 'Do Not Disturb', shortLabel: 'DND', color: '#f23f43' },
  offline: { label: 'Offline', shortLabel: 'Offline', color: '#80848e' },
};

function DiscordStatusIcon({
  status,
  className = 'h-3 w-3',
}: {
  status: DiscordPresenceStatus;
  className?: string;
}) {
  switch (status) {
    case 'online':
      return (
        <svg viewBox="0 0 12 12" aria-hidden="true" className={className}>
          <circle cx="6" cy="6" r="5" fill="#23a55a" />
        </svg>
      );
    case 'idle':
      return (
        <svg viewBox="0 0 12 12" aria-hidden="true" className={className}>
          <path
            d="M7.6 1.25A5 5 0 1 0 10.75 7.6 3.7 3.7 0 0 1 7.6 1.25Z"
            fill="#f0b232"
          />
        </svg>
      );
    case 'dnd':
      return (
        <svg viewBox="0 0 12 12" aria-hidden="true" className={className}>
          <circle cx="6" cy="6" r="5" fill="#f23f43" />
          <rect x="3" y="4.9" width="6" height="2.2" rx="1.1" fill="#161816" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 12 12" aria-hidden="true" className={className}>
          <circle cx="6" cy="6" r="3.9" fill="none" stroke="#80848e" strokeWidth="2.1" />
        </svg>
      );
  }
}

export function FloatingHeader({
  avatarUrl,
  discordStatus,
  isDiscordConnected,
  onOpenMenu,
}: FloatingHeaderProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedStatus: DiscordPresenceStatus = isDiscordConnected ? discordStatus : 'offline';
  const meta = DISCORD_STATUS_META[resolvedStatus];
  const statusTooltip = `Discord: ${meta.label}`;

  return (
    <div className="fixed top-3.5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[660px]">
      <LiquidGlass
        as="header"
        variant="pill"
        className="rounded-full px-2 py-1.5"
      >
        <div className="flex items-center justify-between gap-3">
          <a
            href="#home"
            className="flex items-center gap-2.5 pr-2 min-w-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
            aria-label={`Ayush — Discord ${meta.label}`}
          >
            <span className="relative shrink-0 h-8 w-8">
              <img
                src={imgFailed ? PORTFOLIO_CONFIG.FALLBACK_AVATAR_URL : avatarUrl}
                alt={`${PORTFOLIO_CONFIG.OWNER_NAME} avatar`}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (!imgFailed) setImgFailed(true);
                }}
                className="h-8 w-8 rounded-full object-cover bg-[#181917] border border-white/15"
              />
              <span
                title={statusTooltip}
                aria-label={statusTooltip}
                className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-[#161816] flex items-center justify-center"
              >
                <DiscordStatusIcon status={resolvedStatus} className="h-2.5 w-2.5" />
              </span>
            </span>

            <span className="flex items-center gap-2 min-w-0">
              <span className="font-sans text-[14px] font-semibold tracking-[-0.015em] text-[#f3f1ea] whitespace-nowrap">
                Ayush
              </span>
              <span
                title={statusTooltip}
                aria-label={statusTooltip}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/[0.09] px-2 py-0.5 font-mono text-[10.5px] leading-none text-[#cfcdc4] whitespace-nowrap"
              >
                <DiscordStatusIcon status={resolvedStatus} className="h-2.5 w-2.5 shrink-0" />
                <span className="hidden sm:inline">{meta.label}</span>
                <span className="sm:hidden">{meta.shortLabel}</span>
              </span>
            </span>
          </a>

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-[#f3f1ea] hover:bg-white/[0.08] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
          >
            <Menu className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
        </div>
      </LiquidGlass>
    </div>
  );
}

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

const PRESENCE_DOT_COLOR: Record<DiscordPresenceStatus, string> = {
  online: '#34a866',
  idle: '#d9a441',
  dnd: '#c25555',
  offline: '#6f6e68',
};

export function FloatingHeader({
  avatarUrl,
  discordStatus,
  isDiscordConnected,
  onOpenMenu,
}: FloatingHeaderProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const dotColor = isDiscordConnected ? PRESENCE_DOT_COLOR[discordStatus] : '#34a866';
  const dotTitle = isDiscordConnected
    ? `Discord status: ${discordStatus}`
    : PORTFOLIO_CONFIG.AVAILABILITY_LABEL;

  return (
    <div className="fixed top-3.5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-[560px] flex items-center justify-between gap-2.5">
      {/* Left frosted glass identity pill */}
      <LiquidGlass
        as="header"
        variant="pill"
        pressable
        className="rounded-full px-1.5 py-1.5"
      >
        <a
          href="#home"
          className="flex items-center gap-2.5 pr-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
          aria-label={`${PORTFOLIO_CONFIG.DEV_HANDLE} home`}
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
              title={dotTitle}
              aria-label={dotTitle}
              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#1b1d1c]"
              style={{ backgroundColor: dotColor }}
            />
          </span>
          <span className="font-sans text-[14px] font-semibold tracking-[-0.015em] text-[#f3f1ea] whitespace-nowrap">
            {PORTFOLIO_CONFIG.DEV_HANDLE}
          </span>
        </a>
      </LiquidGlass>

      {/* Right detached circular frosted glass menu button */}
      <LiquidGlass
        variant="pill"
        pressable
        className="rounded-full h-11 w-11 shrink-0"
      >
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="h-full w-full rounded-full flex items-center justify-center text-[#f3f1ea] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
      </LiquidGlass>
    </div>
  );
}

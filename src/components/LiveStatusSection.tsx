import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PORTFOLIO_CONFIG } from '../config/portfolio';
import type { UseGitHubResult } from '../hooks/useGitHub';
import type { UseMusicStatusResult } from '../hooks/useMusicStatus';
import { formatSyncTimestamp } from '../utils/github';

interface LiveStatusSectionProps {
  github: UseGitHubResult;
  music: UseMusicStatusResult;
  onOpenMusicModal: () => void;
}

const DISCORD_LABEL_MAP = {
  online: 'Discord online',
  idle: 'Discord idle',
  dnd: 'Do not disturb',
  offline: 'Discord offline',
} as const;

export function LiveStatusSection({
  github,
  music,
  onOpenMusicModal,
}: LiveStatusSectionProps) {
  const {
    profile,
    languages,
    contributions,
    totalStars,
    latestPushLabel,
    isRefreshing,
    lastSyncedAt,
    cooldownSeconds,
    refresh,
  } = github;

  const langMixRef = useRef<HTMLDivElement | null>(null);
  const [langInView, setLangInView] = useState(false);
  const [langBarsRevealed, setLangBarsRevealed] = useState(false);

  useEffect(() => {
    const el = langMixRef.current;
    if (!el || langInView) return;

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setLangInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLangInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [langInView]);

  useEffect(() => {
    if (!langInView || languages.length === 0 || langBarsRevealed) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setLangBarsRevealed(true);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setLangBarsRevealed(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [langInView, languages.length, langBarsRevealed]);

  const topLanguage = languages[0]?.language ?? 'TypeScript';
  const listeningValue = music.track
    ? `${music.track.title} — ${music.track.artist}`
    : 'Idle · Ready to listen';

  const statusHeadline = music.isConnected
    ? `${PORTFOLIO_CONFIG.AVAILABILITY_LABEL} · ${DISCORD_LABEL_MAP[music.discordStatus]}`
    : PORTFOLIO_CONFIG.AVAILABILITY_LABEL;

  const bars24 =
    contributions.last24Days.length >= 24
      ? contributions.last24Days.slice(-24)
      : [
          ...Array.from({ length: Math.max(0, 24 - contributions.last24Days.length) }, (_, i) => ({
            date: `pad-${i}`,
            count: 0,
            level: 0 as const,
          })),
          ...contributions.last24Days,
        ];

  const metrics = [
    { label: 'Public Repos', value: profile.publicRepos.toLocaleString() },
    { label: 'Contributions (1y)', value: contributions.totalYear.toLocaleString() },
    { label: 'Total Stars', value: totalStars.toLocaleString() },
    { label: 'Current Streak', value: `${contributions.currentStreak}d` },
  ];

  const refreshDisabled = isRefreshing || cooldownSeconds > 0;

  return (
    <section id="status" className="py-10 scroll-mt-24 space-y-6">
      <div>
        <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#9b9a93] mb-1.5">
          Live signal
        </p>
        <h2 className="font-serif text-[32px] leading-none tracking-[-0.015em] text-[#f3f1ea]">
          Build status.
        </h2>
      </div>

      {/* Primary matte status card */}
      <div className="rounded-[20px] bg-[#161715] border border-white/[0.08] p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="live-dot-ping absolute inline-flex h-full w-full rounded-full bg-[#34a866]" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#34a866]" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-medium text-[#f3f1ea] truncate">
                {statusHeadline}
              </p>
              <p className="font-mono text-[11px] text-[#9b9a93] mt-0.5 tabular-nums">
                Last synced · {formatSyncTimestamp(lastSyncedAt)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={refreshDisabled}
            aria-label={
              cooldownSeconds > 0 ? `Refresh available in ${cooldownSeconds}s` : 'Refresh live GitHub data'
            }
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-mono bg-white/[0.04] border border-white/[0.12] text-[#f3f1ea] hover:bg-white/[0.09] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
          >
            <RefreshCw
              className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
              strokeWidth={1.9}
            />
            <span>{cooldownSeconds > 0 ? `${cooldownSeconds}s` : 'Refresh'}</span>
          </button>
        </div>

        {/* 24-day contribution availability strip */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono text-[#9b9a93] mb-2">
            <span>Last 24 days</span>
            <span className="tabular-nums">
              {bars24.reduce((acc, d) => acc + (d.count || 0), 0)} commits
            </span>
          </div>
          <div
            className="grid grid-cols-24 gap-[3px] items-end h-7"
            aria-label="24-day GitHub contribution activity strip"
          >
            {bars24.map((day, idx) => {
              const opacity =
                day.level === 0
                  ? 0.14
                  : day.level === 1
                    ? 0.42
                    : day.level === 2
                      ? 0.64
                      : day.level === 3
                        ? 0.82
                        : 1;
              const heightPct = day.count === 0 ? 32 : Math.min(100, 42 + day.level * 15);
              return (
                <span
                  key={`${day.date}-${idx}`}
                  title={`${day.date}: ${day.count} contribution${day.count === 1 ? '' : 's'}`}
                  className="rounded-[2px] w-full transition-opacity"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: day.count > 0 ? '#34a866' : 'rgba(255,255,255,0.22)',
                    opacity,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* 3 compact status rows */}
        <div className="border-t border-white/[0.07] divide-y divide-white/[0.07]">
          <div className="py-2.5 flex items-center justify-between gap-4">
            <span className="font-mono text-[11.5px] text-[#9b9a93] shrink-0">Listening</span>
            <button
              type="button"
              onClick={onOpenMusicModal}
              className="text-[13px] text-[#f3f1ea] truncate text-right hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70 rounded"
            >
              {listeningValue}
            </button>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <span className="font-mono text-[11.5px] text-[#9b9a93] shrink-0">Top language</span>
            <span className="text-[13px] text-[#f3f1ea] truncate text-right">{topLanguage}</span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <span className="font-mono text-[11.5px] text-[#9b9a93] shrink-0">Latest push</span>
            <span className="text-[13px] text-[#f3f1ea] truncate text-right font-mono">
              {latestPushLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Snapshot 2x2 matte metric cards */}
      <div>
        <h3 className="font-serif text-[26px] leading-none tracking-[-0.01em] text-[#f3f1ea] mb-3.5">
          Snapshot.
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-[18px] bg-[#161715] border border-white/[0.08] p-4"
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#9b9a93]">
                {m.label}
              </p>
              <p className="font-mono text-[28px] leading-none tabular-nums text-[#f3f1ea] mt-2.5">
                {m.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly commit bar chart + language breakdown */}
      <div className="rounded-[20px] bg-[#161715] border border-white/[0.08] p-5 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9b9a93]">
              Weekly activity
            </p>
            <span className="font-mono text-[11px] text-[#9b9a93] tabular-nums">8 weeks</span>
          </div>
          <div className="grid grid-cols-8 gap-2 items-end h-24">
            {contributions.weeklyBars.map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <div
                  title={`${bar.label}: ${bar.count} commits`}
                  className="w-full rounded-[5px] bg-[#ebe8dd]/85 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    height: `${Math.max(bar.count > 0 ? 12 : 5, Math.round(bar.ratio * 100))}%`,
                    opacity: bar.count > 0 ? 0.35 + bar.ratio * 0.65 : 0.14,
                  }}
                />
                <span className="font-mono text-[10px] text-[#9b9a93] tabular-nums">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div ref={langMixRef} className="border-t border-white/[0.07] pt-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9b9a93] mb-3.5">
            Language mix
          </p>
          {languages.length === 0 ? (
            <p className="text-[13px] text-[#9b9a93]">
              Language percentages populate once repositories sync from GitHub.
            </p>
          ) : (
            <div className="space-y-3" data-language-bars-revealed={langBarsRevealed ? 'true' : 'false'}>
              {languages.map((lang, idx) => (
                <div key={lang.language} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#f3f1ea]">{lang.language}</span>
                    <span className="font-mono text-[#9b9a93] tabular-nums">
                      {lang.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width,opacity] duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        width: langBarsRevealed ? `${Math.max(4, lang.percentage)}%` : '0%',
                        opacity: langBarsRevealed ? 1 : 0,
                        transitionDelay: langBarsRevealed ? `${idx * 75}ms` : '0ms',
                        backgroundColor: lang.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Disc3,
  ExternalLink,
  GitFork,
  Music2,
  Star,
  X,
} from 'lucide-react';
import { PORTFOLIO_CONFIG } from '../config/portfolio';
import type { UseMusicStatusResult } from '../hooks/useMusicStatus';
import type { PortfolioProject } from '../types/portfolio';
import { formatMusicSourceLabel, formatTrackDuration } from '../utils/music';
import type { NavSectionId } from './FloatingBottomStack';
import { LiquidGlass } from './LiquidGlass';

const MODAL_EXIT_MS = 170;

function useModalPresence(open: boolean) {
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    if (!rendered) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setRendered(false);
      return;
    }

    const timer = window.setTimeout(() => setRendered(false), MODAL_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  return {
    shouldRender: open || rendered,
    isClosing: !open && rendered,
  };
}

function ModalBackdrop({
  open,
  isClosing,
  onClose,
  children,
  label,
}: {
  open: boolean;
  isClosing: boolean;
  onClose: () => void;
  children: React.ReactNode;
  label: string;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-black/68 backdrop-blur-[8px] ${
          isClosing ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-enter'
        }`}
      />
      <div
        className={`relative z-10 w-full max-w-[520px] max-h-[86svh] overflow-y-auto no-scrollbar ${
          isClosing ? 'modal-panel-exit pointer-events-none' : 'modal-panel-enter'
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/* 1. Top navigation drawer */
export function MenuDrawerModal({
  open,
  onClose,
  onNavigate,
  onCopied,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: NavSectionId) => void;
  onCopied: (message: string) => void;
}) {
  const { shouldRender, isClosing } = useModalPresence(open);
  if (!shouldRender) return null;
  const navLinks: Array<{ id: NavSectionId; label: string; note: string }> = [
    { id: 'home', label: 'Home', note: 'Introduction & overview' },
    { id: 'work', label: 'Selected builds', note: 'Live GitHub directory' },
    { id: 'status', label: 'Build status', note: 'Activity & language mix' },
    { id: 'contact', label: 'Contact', note: 'Handles & links' },
  ];

  const handleCopyHandle = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore restricted clipboard
    }
    onCopied(`Copied ${label}`);
  };

  return (
    <ModalBackdrop open={open} isClosing={isClosing} onClose={onClose} label="Navigation menu">
      <LiquidGlass variant="modal" className="rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#b4b3ac]">
              Index
            </p>
            <h2 className="font-serif text-[28px] leading-none text-[#f3f1ea] mt-1">
              {PORTFOLIO_CONFIG.OWNER_NAME}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="bg-white/[0.06] border border-white/14 hover:bg-white/[0.12] transition-colors h-9 w-9 rounded-full flex items-center justify-center text-[#f3f1ea] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <nav className="divide-y divide-white/[0.09] border-y border-white/[0.09]">
          {navLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onClose();
                onNavigate(item.id);
              }}
              className="w-full py-3.5 flex items-center justify-between text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ebe8dd]/70"
            >
              <div>
                <p className="text-[15px] font-medium text-[#f3f1ea] group-hover:text-[#ebe8dd]">
                  {item.label}
                </p>
                <p className="text-[12px] text-[#b4b3ac]">{item.note}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 text-[#b4b3ac] group-hover:text-[#f3f1ea]" />
            </button>
          ))}
        </nav>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopyHandle(PORTFOLIO_CONFIG.DEV_HANDLE, PORTFOLIO_CONFIG.DEV_HANDLE)}
            className="bg-white/[0.06] border border-white/14 hover:bg-white/[0.12] transition-colors inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11.5px] text-[#f3f1ea] cursor-pointer"
          >
            <span>{PORTFOLIO_CONFIG.DEV_HANDLE}</span>
            <Copy className="h-3 w-3 text-[#b4b3ac]" />
          </button>
          <a
            href={`https://github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ebe8dd] text-[#111110] px-3.5 py-1.5 font-mono text-[11.5px] font-medium hover:bg-[#f3f1ea]"
          >
            <span>github/{PORTFOLIO_CONFIG.GITHUB_USERNAME}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </LiquidGlass>
    </ModalBackdrop>
  );
}

/* 2. Project Detail Modal */
export function ProjectDetailModal({
  project,
  onClose,
}: {
  project: PortfolioProject | null;
  onClose: () => void;
}) {
  const [cachedProject, setCachedProject] = useState<PortfolioProject | null>(project);
  useEffect(() => {
    if (project) setCachedProject(project);
  }, [project]);

  const { shouldRender, isClosing } = useModalPresence(Boolean(project));
  const activeProject = project ?? cachedProject;
  if (!shouldRender || !activeProject) return null;

  return (
    <ModalBackdrop
      open={Boolean(project)}
      isClosing={isClosing}
      onClose={onClose}
      label={`${activeProject.displayName} build details`}
    >
      <LiquidGlass variant="modal" className="rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#b4b3ac]">
              {activeProject.category} · {activeProject.statusLabel}
            </p>
            <h2 className="font-serif text-[34px] leading-[1.05] text-[#f3f1ea] mt-1">
              {activeProject.displayName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="bg-white/[0.06] border border-white/14 hover:bg-white/[0.12] transition-colors h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-[#f3f1ea] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <p className="mt-4 text-[14px] leading-[1.65] text-[#f3f1ea]/92">
          {activeProject.description}
        </p>
        {activeProject.longDescription !== activeProject.description && (
          <p className="mt-2.5 text-[13.5px] leading-[1.65] text-[#b4b3ac]">
            {activeProject.longDescription}
          </p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-white/[0.1] py-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#b4b3ac]">Language</p>
            <p className="font-mono text-[13px] text-[#f3f1ea] mt-1">{activeProject.language}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#b4b3ac]">Stars</p>
            <p className="font-mono text-[13px] text-[#f3f1ea] mt-1 inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3 w-3 text-[#ebe8dd]" />
              {activeProject.stars}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#b4b3ac]">Forks</p>
            <p className="font-mono text-[13px] text-[#f3f1ea] mt-1 inline-flex items-center gap-1 tabular-nums">
              <GitFork className="h-3 w-3 text-[#b4b3ac]" />
              {activeProject.forks}
            </p>
          </div>
        </div>

        {activeProject.topics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] font-mono text-[#b4b3ac]">
            {activeProject.topics.map((topic, idx) => (
              <span key={topic}>
                {idx > 0 && <span className="mr-2.5 text-white/25">·</span>}
                {topic}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <a
            href={activeProject.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ebe8dd] text-[#111110] px-5 py-2.5 text-[13px] font-semibold hover:bg-[#f3f1ea]"
          >
            <span>Open repository</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
          {activeProject.homepageUrl && (
            <a
              href={activeProject.homepageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/[0.06] border border-white/14 hover:bg-white/[0.12] transition-colors inline-flex items-center gap-1.5 rounded-full text-[#f3f1ea] px-5 py-2.5 text-[13px] font-medium"
            >
              <span>Live link</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </LiquidGlass>
    </ModalBackdrop>
  );
}

/* 3. Music Detail & Recently Seen Tracks Modal */
export function MusicDetailModal({
  open,
  music,
  onClose,
}: {
  open: boolean;
  music: UseMusicStatusResult;
  onClose: () => void;
}) {
  const [artFailed, setArtFailed] = useState<string | null>(null);
  const { shouldRender, isClosing } = useModalPresence(open);
  const { track, recentTracks, displayMode, progressPercent, elapsedMs, durationMs, isConfigured } = music;
  const isPlaying = displayMode === 'LIVE' && Boolean(track?.isPlaying);
  const showArt = track?.artworkUrl && artFailed !== track.artworkUrl;

  if (!shouldRender) return null;

  return (
    <ModalBackdrop open={open} isClosing={isClosing} onClose={onClose} label="Music listening details">
      <LiquidGlass variant="modal" className="rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#b4b3ac]">
              {isPlaying
                ? `Now playing · ${formatMusicSourceLabel(track?.source)}`
                : displayMode === 'LAST_PLAYED'
                  ? `Last played · ${formatMusicSourceLabel(track?.source)}`
                  : 'Audio status'}
            </p>
            <h2 className="font-serif text-[28px] leading-none text-[#f3f1ea] mt-1">
              Listening log.
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close music details"
            className="bg-white/[0.06] border border-white/14 hover:bg-white/[0.12] transition-colors h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-[#f3f1ea] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <div className="rounded-[18px] bg-white/[0.06] border border-white/[0.12] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 rounded-[12px] overflow-hidden bg-white/[0.07] border border-white/12 flex items-center justify-center">
              {showArt ? (
                <img
                  src={track!.artworkUrl!}
                  alt={`${track!.title} album cover`}
                  referrerPolicy="no-referrer"
                  onError={() => setArtFailed(track!.artworkUrl)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Music2 className="h-5 w-5 text-[#c4c2ba]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-[#f3f1ea] truncate">
                {track ? track.title : 'Now building · Turmac'}
              </p>
              <p className="text-[13px] text-[#b4b3ac] truncate">
                {track ? track.artist : 'No active Spotify or Apple Music track yet'}
              </p>
              {track?.album && (
                <p className="text-[11.5px] font-mono text-[#a7a69f] truncate mt-0.5">
                  {track.album}
                </p>
              )}
            </div>
            {track?.trackUrl && (
              <a
                href={track.trackUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open track in Spotify"
                className="h-9 w-9 shrink-0 rounded-full bg-[#ebe8dd] text-[#111110] flex items-center justify-center hover:bg-[#f3f1ea]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </div>

          {isPlaying && durationMs > 0 && (
            <div className="mt-3.5 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#34a866] transition-transform duration-700 ease-linear origin-left"
                  style={{ transform: `scaleX(${Math.max(0.01, progressPercent / 100)})` }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-[#b4b3ac]">
                <span>{formatTrackDuration(elapsedMs)}</span>
                <span>{formatTrackDuration(durationMs)}</span>
              </div>
            </div>
          )}
        </div>

        {!isConfigured && (
          <div className="mt-4 rounded-[14px] bg-white/[0.04] border border-white/[0.1] p-3.5 text-[12.5px] leading-[1.55] text-[#b4b3ac]">
            <p className="text-[#f3f1ea] font-medium mb-1">Connect live music presence</p>
            <p>
              Join <span className="font-mono text-[#ebe8dd]">discord.gg/lanyard</span>, copy your
              numeric Discord ID, and set{' '}
              <span className="font-mono text-[#ebe8dd]">VITE_DISCORD_USER_ID</span> in{' '}
              <span className="font-mono">.env</span>.
            </p>
          </div>
        )}

        <div className="mt-5">
          <div className="flex items-center justify-between mb-2.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#b4b3ac]">
              Recently seen tracks
            </p>
            <span className="font-mono text-[11px] text-[#b4b3ac] tabular-nums">
              {recentTracks.length} / 6
            </span>
          </div>

          {recentTracks.length === 0 ? (
            <div className="rounded-[14px] border border-white/[0.09] py-6 px-4 text-center">
              <Disc3 className="h-5 w-5 text-[#b4b3ac] mx-auto mb-2" strokeWidth={1.6} />
              <p className="text-[13px] text-[#b4b3ac]">
                Tracks played on Spotify or Apple Music are cached here automatically (last 6 unique).
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {recentTracks.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13.5px] text-[#f3f1ea] truncate">{item.title}</p>
                    <p className="text-[12px] text-[#b4b3ac] truncate">{item.artist}</p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <span className="font-mono text-[10px] tracking-[0.1em] text-[#b4b3ac]">
                      {formatMusicSourceLabel(item.source)}
                    </span>
                    {item.trackUrl && (
                      <a
                        href={item.trackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title} on Spotify`}
                        className="text-[#b4b3ac] hover:text-[#f3f1ea]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </LiquidGlass>
    </ModalBackdrop>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { ContactFooter } from './components/ContactFooter';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingBottomStack, type NavSectionId } from './components/FloatingBottomStack';
import { FloatingHeader } from './components/FloatingHeader';
import { HeroSection } from './components/HeroSection';
import { HowIWork } from './components/HowIWork';
import { LiveStatusSection } from './components/LiveStatusSection';
import { LoadingScreen } from './components/LoadingScreen';
import {
  MenuDrawerModal,
  MusicDetailModal,
  ProjectDetailModal,
} from './components/PortfolioModals';
import { ProjectDirectory } from './components/ProjectDirectory';
import { QuickJumpGrid } from './components/QuickJumpGrid';
import { useGitHub } from './hooks/useGitHub';
import { useMusicStatus } from './hooks/useMusicStatus';
import type { PortfolioProject } from './types/portfolio';

function PortfolioApp() {
  const github = useGitHub();
  const music = useMusicStatus();

  const [activeSection, setActiveSection] = useState<NavSectionId>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [heroReady, setHeroReady] = useState(false);
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);

  const handleBackdropReady = useCallback(() => {
    setHeroReady(true);
  }, []);

  // Safety cap so slow or blocked third-party CDNs never trap the visitor on the loading screen
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoadingTimedOut(true);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Sync active bottom dock capsule via IntersectionObserver
  useEffect(() => {
    const ids: NavSectionId[] = ['home', 'work', 'status', 'contact'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as NavSectionId);
        }
      },
      {
        rootMargin: '-28% 0px -46% 0px',
        threshold: [0.1, 0.35, 0.65],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const navigateTo = useCallback((section: NavSectionId) => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <div className="relative min-h-svh bg-[#0d0e0c] text-[#f3f1ea] overflow-x-clip">
      <LoadingScreen
        heroReady={heroReady || loadingTimedOut}
        discordReady={music.hasResolvedPresence || loadingTimedOut}
      />

      {/* Subtle full-canvas matte obsidian film grain + faint top slate-teal glow */}
      <div
        aria-hidden="true"
        className="obsidian-grain fixed inset-0 pointer-events-none opacity-[0.045] z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[900px] max-w-full h-[380px] z-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 0%, rgba(14, 27, 29, 0.65) 0%, rgba(13, 14, 12, 0) 72%)',
        }}
      />

      {/* Floating top Liquid Glass pill */}
      <FloatingHeader
        avatarUrl={github.profile.avatarUrl}
        discordStatus={music.discordStatus}
        isDiscordConnected={music.isConnected}
        onOpenMenu={() => setMenuOpen(true)}
      />

      {/* Single centered vertical editorial rail */}
      <main className="relative z-10 w-full max-w-[600px] mx-auto px-4 sm:px-5 pb-44">
        <HeroSection
          bio={github.profile.bio}
          onViewWork={() => navigateTo('work')}
          onViewStatus={() => navigateTo('status')}
          onBackdropReady={handleBackdropReady}
        />

        <QuickJumpGrid
          projects={github.projects}
          onInspectProject={(project) => setSelectedProject(project)}
        />

        <ProjectDirectory
          projects={github.projects}
          isLoading={github.isLoading}
          isOfflineFallback={github.isOfflineFallback}
          onInspectProject={(project) => setSelectedProject(project)}
        />

        <HowIWork />

        <LiveStatusSection
          github={github}
          music={music}
          onOpenMusicModal={() => setMusicModalOpen(true)}
        />

        <ContactFooter onCopied={showToast} />
      </main>

      {/* Signature floating bottom Liquid Glass stack */}
      <FloatingBottomStack
        activeSection={activeSection}
        onNavigate={navigateTo}
        music={music}
        onOpenMusicModal={() => setMusicModalOpen(true)}
      />

      {/* Toast confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[4.65rem] left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#ebe8dd] text-[#111110] px-4 py-1.5 text-[12px] font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {/* Frosted glass modals / drawers */}
      <MenuDrawerModal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigateTo}
        onCopied={showToast}
      />

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <MusicDetailModal
        open={musicModalOpen}
        music={music}
        onClose={() => setMusicModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioApp />
    </ErrorBoundary>
  );
}

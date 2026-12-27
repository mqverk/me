import type {
  ContributionDay,
  ContributionStats,
  FeaturedRepoOverride,
  LanguageSlice,
  PortfolioProject,
  RawGitHubRepo,
  TechFilter,
  WeeklyCommitBar,
} from '../types/portfolio';

const LANGUAGE_COLOR_MAP: Record<string, string> = {
  TypeScript: '#d8d5c9',
  JavaScript: '#b8b4a6',
  Python: '#9b9a93',
  Rust: '#e5e2d7',
  Go: '#7d8a86',
  Shell: '#34a866',
  HTML: '#8a8880',
  CSS: '#6f6e68',
  C: '#c4c1b7',
  'C++': '#aba89e',
  Lua: '#76867e',
  Astro: '#d0cdc2',
};

export function getLanguageColor(language: string, index: number): string {
  if (LANGUAGE_COLOR_MAP[language]) return LANGUAGE_COLOR_MAP[language];
  const fallbackScale = ['#e4e1d6', '#b8b5aa', '#8e8d86', '#6d6c67', '#34a866', '#565652'];
  return fallbackScale[index % fallbackScale.length];
}

export function formatRelativeTime(isoDate: string, nowMs: number = Date.now()): string {
  const targetMs = Date.parse(isoDate);
  if (Number.isNaN(targetMs)) return 'Recently';

  const diffSeconds = Math.max(0, Math.floor((nowMs - targetMs) / 1000));
  if (diffSeconds < 60) return 'Updated just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `Updated ${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `Updated ${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `Updated ${diffMonths}mo ago`;
  const diffYears = Math.floor(diffMonths / 12);
  return `Updated ${diffYears}y ago`;
}

export function formatSyncTimestamp(ms: number | null): string {
  if (!ms) return 'Not synced yet';
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Synced';
  }
}

function inferCategory(repo: RawGitHubRepo): Exclude<'All' | 'Systems' | 'Tools' | 'GitHub', 'All' | 'GitHub'> {
  const text = `${repo.name} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  if (/(cli|term|sys|rust|shell|bash|linux|daemon|kernel|go|c\+\+|turmac|runtime|ssh|engine)/.test(text)) {
    return 'Systems';
  }
  return 'Tools';
}

export function normalizeReposToProjects(
  rawRepos: RawGitHubRepo[],
  overrides: FeaturedRepoOverride[],
  githubUsername: string,
  nowMs: number = Date.now(),
): PortfolioProject[] {
  const overrideMap = new Map(overrides.map((o) => [o.repoName.toLowerCase(), o]));
  const matchedKeys = new Set<string>();

  const normalizedFromGitHub: PortfolioProject[] = rawRepos
    .filter((repo) => {
      const isFeatured = overrideMap.has(repo.name.toLowerCase());
      if (repo.fork && !isFeatured) return false;
      return true;
    })
    .map((repo) => {
      const key = repo.name.toLowerCase();
      const override = overrideMap.get(key);
      if (override) matchedKeys.add(key);

      const cleanHomepage = repo.homepage?.trim()
        ? repo.homepage.trim().startsWith('http')
          ? repo.homepage.trim()
          : `https://${repo.homepage.trim()}`
        : null;

      return {
        id: `gh-${repo.id}`,
        repoName: repo.name,
        displayName: override?.displayName || repo.name,
        description:
          repo.description?.trim() ||
          override?.blurb ||
          'Open-source repository on GitHub.',
        longDescription:
          override?.longDescription ||
          repo.description?.trim() ||
          'Live repository pulled directly from GitHub.',
        category: override?.category || inferCategory(repo),
        statusLabel: repo.archived ? 'Archived' : override?.statusLabel || 'GitHub',
        language: repo.language || 'Code',
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0,
        pushedAt: repo.pushed_at,
        relativeUpdated: formatRelativeTime(repo.pushed_at, nowMs),
        htmlUrl: repo.html_url,
        homepageUrl: override?.homepageOverride || cleanHomepage,
        topics:
          repo.topics && repo.topics.length > 0
            ? repo.topics.slice(0, 6)
            : override?.topics || [],
        iconKey: override?.iconKey || 'code',
        isFeatured: Boolean(override),
        isLiveGitHub: true,
      };
    });

  // Sort featured overrides in configured order first, then live repos by stars + recency
  const orderMap = new Map(overrides.map((o, idx) => [o.repoName.toLowerCase(), idx]));
  const featured = normalizedFromGitHub
    .filter((p) => p.isFeatured)
    .sort((a, b) => (orderMap.get(a.repoName.toLowerCase()) ?? 99) - (orderMap.get(b.repoName.toLowerCase()) ?? 99));

  const others = normalizedFromGitHub
    .filter((p) => !p.isFeatured)
    .sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return Date.parse(b.pushedAt) - Date.parse(a.pushedAt);
    });

  // Ensure curated featured entries still exist cleanly if offline or renamed
  const missingOverrides: PortfolioProject[] = overrides
    .filter((o) => !matchedKeys.has(o.repoName.toLowerCase()))
    .map((o) => ({
      id: `featured-${o.repoName.toLowerCase()}`,
      repoName: o.repoName,
      displayName: o.displayName,
      description: o.blurb,
      longDescription: o.longDescription,
      category: o.category,
      statusLabel: o.statusLabel,
      language: o.category === 'Systems' ? 'CLI' : 'Web',
      stars: 0,
      forks: 0,
      pushedAt: '',
      relativeUpdated: 'Curated entry',
      htmlUrl: `https://github.com/${githubUsername}`,
      homepageUrl: o.homepageOverride || null,
      topics: o.topics || [],
      iconKey: o.iconKey,
      isFeatured: true,
      isLiveGitHub: false,
    }));

  return [...featured, ...missingOverrides, ...others];
}

export function matchesTechFilter(project: PortfolioProject, tech: TechFilter): boolean {
  if (tech === 'All') return true;
  const lang = project.language.trim().toLowerCase();
  const topics = project.topics.map((t) => t.trim().toLowerCase());
  const text = `${project.repoName} ${project.displayName} ${project.description} ${project.longDescription}`.toLowerCase();

  switch (tech) {
    case 'Rust':
      return (
        lang === 'rust' ||
        topics.some((t) => t === 'rust' || t === 'cargo' || t === 'tauri') ||
        /\b(rust|cargo|tauri)\b/.test(text)
      );
    case 'Python':
      return (
        lang === 'python' ||
        topics.some((t) => t === 'python' || t === 'fastapi' || t === 'flask' || t === 'django' || t === 'pytest') ||
        /\b(python|fastapi|flask|django|pytest)\b/.test(text)
      );
    case 'TypeScript':
      return (
        lang === 'typescript' ||
        topics.some((t) => t === 'typescript' || t === 'ts' || t === 'tsx') ||
        /\btypescript\b/.test(text)
      );
    case 'React':
      return (
        topics.some((t) => t === 'react' || t === 'reactjs' || t === 'react-native' || t === 'nextjs' || t === 'next.js') ||
        /\b(react|reactjs|react-native|next\.?js)\b/.test(text)
      );
    default:
      return true;
  }
}

export function computeLanguageBreakdown(repos: RawGitHubRepo[]): LanguageSlice[] {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (repo.fork) continue;
    const lang = repo.language?.trim();
    if (!lang) continue;
    counts.set(lang, (counts.get(lang) || 0) + 1);
  }

  const total = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  if (total === 0) return [];

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([language, count], idx) => ({
      language,
      count,
      percentage: Math.round((count / total) * 100),
      color: getLanguageColor(language, idx),
    }));
}

export function computeTotalStars(repos: RawGitHubRepo[]): number {
  return repos.reduce((sum, r) => sum + (r.fork ? 0 : r.stargazers_count || 0), 0);
}

export function computeContributionStats(
  contributions: ContributionDay[],
  totalFromApi?: number,
): ContributionStats {
  const sorted = [...contributions].sort((a, b) => a.date.localeCompare(b.date));
  const computedTotal = sorted.reduce((sum, d) => sum + Math.max(0, d.count || 0), 0);
  const totalYear = typeof totalFromApi === 'number' && totalFromApi >= 0 ? totalFromApi : computedTotal;

  // Compute current streak ending today or yesterday
  let currentStreak = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const day = sorted[i];
    if (day.count > 0) {
      currentStreak += 1;
    } else if (i === sorted.length - 1) {
      // Allow grace for today still having 0 commits before breaking yesterday's streak
      continue;
    } else {
      break;
    }
  }

  const last24Days = sorted.slice(-24);

  // Group most recent 8 weeks (56 days) into 8 weekly bars
  const recent56 = sorted.slice(-56);
  const weeklyCounts: number[] = [];
  for (let i = 0; i < recent56.length; i += 7) {
    const chunk = recent56.slice(i, i + 7);
    const sum = chunk.reduce((acc, d) => acc + Math.max(0, d.count || 0), 0);
    weeklyCounts.push(sum);
  }
  const maxWeek = Math.max(1, ...weeklyCounts);
  const weeklyBars: WeeklyCommitBar[] = weeklyCounts.map((count, idx) => ({
    label: idx === weeklyCounts.length - 1 ? 'Now' : `W-${weeklyCounts.length - 1 - idx}`,
    count,
    ratio: count / maxWeek,
  }));

  return {
    totalYear,
    currentStreak,
    last24Days,
    weeklyBars,
  };
}

export interface RawGitHubEvent {
  type: string;
  created_at: string;
  payload?: {
    commits?: unknown[];
    size?: number;
  };
}

/**
 * Merges real-time GitHub public events (pushes, repo creation, public events) into the
 * contribution calendar so same-day activity shows immediately even when the third-party
 * contributions scraper hasn't refreshed yet.
 */
export function mergeLiveEventsIntoContributions(
  contributions: ContributionDay[],
  events: RawGitHubEvent[],
  baseTotal?: number,
): { contributions: ContributionDay[]; totalYear?: number } {
  if (!events || events.length === 0) {
    return { contributions, totalYear: baseTotal };
  }

  const eventCountsByDay = new Map<string, number>();
  for (const ev of events) {
    if (!ev.created_at) continue;
    if (ev.type !== 'PushEvent' && ev.type !== 'CreateEvent' && ev.type !== 'PublicEvent') {
      continue;
    }
    const dayKey = ev.created_at.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) continue;
    const weight =
      ev.type === 'PushEvent'
        ? Math.max(1, Array.isArray(ev.payload?.commits) ? ev.payload.commits.length : Number(ev.payload?.size || 1))
        : 1;
    eventCountsByDay.set(dayKey, (eventCountsByDay.get(dayKey) || 0) + weight);
  }

  if (eventCountsByDay.size === 0) {
    return { contributions, totalYear: baseTotal };
  }

  const byDate = new Map<string, ContributionDay>(
    contributions.map((d) => [d.date, { ...d }]),
  );

  let deltaAdded = 0;
  for (const [date, evCount] of eventCountsByDay.entries()) {
    const existing = byDate.get(date);
    if (!existing) {
      deltaAdded += evCount;
      byDate.set(date, {
        date,
        count: evCount,
        level: evCount >= 8 ? 4 : evCount >= 5 ? 3 : evCount >= 2 ? 2 : 1,
      });
    } else if (evCount > existing.count) {
      deltaAdded += evCount - existing.count;
      const merged = evCount;
      byDate.set(date, {
        date,
        count: merged,
        level: merged >= 8 ? 4 : merged >= 5 ? 3 : merged >= 2 ? 2 : 1,
      });
    }
  }

  const mergedList = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const nextTotal = typeof baseTotal === 'number' ? baseTotal + deltaAdded : undefined;
  return { contributions: mergedList, totalYear: nextTotal };
}

export function buildEmptyContributions(): ContributionStats {
  return {
    totalYear: 0,
    currentStreak: 0,
    last24Days: Array.from({ length: 24 }, (_, idx) => ({
      date: `day-${idx}`,
      count: 0,
      level: 0 as const,
    })),
    weeklyBars: Array.from({ length: 8 }, (_, idx) => ({
      label: idx === 7 ? 'Now' : `W-${7 - idx}`,
      count: 0,
      ratio: 0,
    })),
  };
}

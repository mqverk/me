import { useCallback, useEffect, useRef, useState } from 'react';
import { FEATURED_REPO_OVERRIDES, PORTFOLIO_CONFIG } from '../config/portfolio';
import type {
  ContributionDay,
  ContributionStats,
  GitHubProfile,
  LanguageSlice,
  PortfolioProject,
  RawGitHubRepo,
} from '../types/portfolio';
import {
  buildEmptyContributions,
  computeContributionStats,
  computeLanguageBreakdown,
  computeTotalStars,
  mergeLiveEventsIntoContributions,
  normalizeReposToProjects,
  type RawGitHubEvent,
} from '../utils/github';

// Bumped to v2 to clear stale 15m/60m cached snapshots in browsers
const CACHE_KEY_REST = `ayzx_gh_rest_v2_${PORTFOLIO_CONFIG.GITHUB_USERNAME}`;
const CACHE_KEY_CONTRIB = `ayzx_gh_contrib_v2_${PORTFOLIO_CONFIG.GITHUB_USERNAME}`;

interface RestCachePayload {
  fetchedAt: number;
  profile: GitHubProfile;
  repos: RawGitHubRepo[];
}

interface ContribCachePayload {
  fetchedAt: number;
  contributions: ContributionDay[];
  totalYear?: number;
}

function readCache<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private browsing; fail silently
  }
}

export interface UseGitHubResult {
  profile: GitHubProfile;
  projects: PortfolioProject[];
  languages: LanguageSlice[];
  contributions: ContributionStats;
  totalStars: number;
  latestPushLabel: string;
  isLoading: boolean;
  isRefreshing: boolean;
  isOfflineFallback: boolean;
  lastSyncedAt: number | null;
  cooldownSeconds: number;
  refresh: () => void;
}

function buildFallbackProfile(): GitHubProfile {
  return {
    login: PORTFOLIO_CONFIG.GITHUB_USERNAME,
    name: PORTFOLIO_CONFIG.OWNER_NAME,
    bio: PORTFOLIO_CONFIG.DEFAULT_BIO,
    avatarUrl: PORTFOLIO_CONFIG.FALLBACK_AVATAR_URL,
    followers: 0,
    following: 0,
    publicRepos: 0,
    htmlUrl: `https://github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`,
    location: null,
  };
}

export function useGitHub(): UseGitHubResult {
  const [profile, setProfile] = useState<GitHubProfile>(() => {
    const cached = readCache<RestCachePayload>(CACHE_KEY_REST);
    return cached?.profile ?? buildFallbackProfile();
  });

  const [rawRepos, setRawRepos] = useState<RawGitHubRepo[]>(() => {
    const cached = readCache<RestCachePayload>(CACHE_KEY_REST);
    return cached?.repos ?? [];
  });

  const [contributions, setContributions] = useState<ContributionStats>(() => {
    const cached = readCache<ContribCachePayload>(CACHE_KEY_CONTRIB);
    return cached?.contributions
      ? computeContributionStats(cached.contributions, cached.totalYear)
      : buildEmptyContributions();
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => !readCache<RestCachePayload>(CACHE_KEY_REST));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => {
    const cached = readCache<RestCachePayload>(CACHE_KEY_REST);
    return cached?.fetchedAt ?? null;
  });
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const activeFetchRef = useRef(false);

  useEffect(() => {
    if (cooldownUntil <= Date.now()) {
      setCooldownSeconds(0);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownSeconds(remaining);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const fetchAll = useCallback(async (bypassCache: boolean) => {
    if (activeFetchRef.current) return;
    activeFetchRef.current = true;
    const now = Date.now();
    const username = encodeURIComponent(PORTFOLIO_CONFIG.GITHUB_USERNAME);

    const restCache = readCache<RestCachePayload>(CACHE_KEY_REST);
    const contribCache = readCache<ContribCachePayload>(CACHE_KEY_CONTRIB);

    const needRest =
      bypassCache || !restCache || now - restCache.fetchedAt > PORTFOLIO_CONFIG.CACHE_TTL_REST_MS;
    const needContrib =
      bypassCache || !contribCache || now - contribCache.fetchedAt > PORTFOLIO_CONFIG.CACHE_TTL_CONTRIB_MS;

    if (!needRest && !needContrib) {
      setIsLoading(false);
      activeFetchRef.current = false;
      return;
    }

    if (bypassCache) {
      setIsRefreshing(true);
    }

    let encounteredError = false;
    let latestEvents: RawGitHubEvent[] = [];

    const restPromise = needRest
      ? (async () => {
          try {
            const bust = bypassCache ? `&_t=${Date.now()}` : '';
            const headers = { Accept: 'application/vnd.github+json' };
            const [profileRes, reposRes, eventsRes] = await Promise.all([
              fetch(`https://api.github.com/users/${username}${bypassCache ? `?_t=${Date.now()}` : ''}`, {
                headers,
                cache: 'no-store',
              }),
              fetch(
                `https://api.github.com/users/${username}/repos?sort=pushed&direction=desc&per_page=100${bust}`,
                { headers, cache: 'no-store' },
              ),
              fetch(`https://api.github.com/users/${username}/events/public?per_page=30${bust}`, {
                headers,
                cache: 'no-store',
              }).catch(() => null),
            ]);

            if (!profileRes.ok || !reposRes.ok) {
              encounteredError = true;
              return;
            }

            const profileJson = await profileRes.json();
            const reposJson = (await reposRes.json()) as RawGitHubRepo[];
            if (eventsRes && eventsRes.ok) {
              const evJson = await eventsRes.json();
              if (Array.isArray(evJson)) {
                latestEvents = evJson as RawGitHubEvent[];
              }
            }

            const nextProfile: GitHubProfile = {
              login: profileJson.login || PORTFOLIO_CONFIG.GITHUB_USERNAME,
              name: profileJson.name || PORTFOLIO_CONFIG.OWNER_NAME,
              bio: profileJson.bio?.trim() || PORTFOLIO_CONFIG.DEFAULT_BIO,
              avatarUrl: profileJson.avatar_url || PORTFOLIO_CONFIG.FALLBACK_AVATAR_URL,
              followers: Number(profileJson.followers || 0),
              following: Number(profileJson.following || 0),
              publicRepos: Number(profileJson.public_repos || 0),
              htmlUrl: profileJson.html_url || `https://github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`,
              location: profileJson.location || null,
            };

            const safeRepos = Array.isArray(reposJson) ? reposJson : [];
            const fetchedAt = Date.now();
            setProfile(nextProfile);
            setRawRepos(safeRepos);
            setLastSyncedAt(fetchedAt);
            writeCache<RestCachePayload>(CACHE_KEY_REST, {
              fetchedAt,
              profile: nextProfile,
              repos: safeRepos,
            });
          } catch {
            encounteredError = true;
          }
        })()
      : Promise.resolve();

    let fetchedContribList: ContributionDay[] | null = null;
    let fetchedContribTotal: number | undefined;

    const contribPromise = needContrib
      ? (async () => {
          try {
            const bust = bypassCache ? `&_t=${Date.now()}` : '';
            const contribRes = await fetch(
              `https://github-contributions-api.jogruber.de/v4/${username}?y=last${bust}`,
              { cache: 'no-store' },
            );
            if (!contribRes.ok) {
              return;
            }
            const data = await contribRes.json();
            const list = Array.isArray(data?.contributions)
              ? (data.contributions as ContributionDay[])
              : [];
            const totalObj = data?.total;
            const totalYear =
              typeof totalObj?.lastYear === 'number'
                ? totalObj.lastYear
                : typeof totalObj === 'number'
                  ? totalObj
                  : undefined;

            if (list.length > 0) {
              fetchedContribList = list;
              fetchedContribTotal = totalYear;
            }
          } catch {
            // Gracefully retain cached or empty contribution graph
          }
        })()
      : Promise.resolve();

    await Promise.all([restPromise, contribPromise]);

    // Merge real-time GitHub public events onto the contribution calendar so same-day pushes
    // and newly created repos appear immediately even before jogruber.de updates.
    const baseList = fetchedContribList ?? contribCache?.contributions ?? [];
    const baseTotal = fetchedContribList ? fetchedContribTotal : contribCache?.totalYear;

    if (baseList.length > 0 && (fetchedContribList || latestEvents.length > 0)) {
      const merged = mergeLiveEventsIntoContributions(baseList, latestEvents, baseTotal);
      setContributions(computeContributionStats(merged.contributions, merged.totalYear));
      writeCache<ContribCachePayload>(CACHE_KEY_CONTRIB, {
        fetchedAt: fetchedContribList ? Date.now() : (contribCache?.fetchedAt ?? Date.now()),
        contributions: merged.contributions,
        totalYear: merged.totalYear,
      });
    }

    setIsOfflineFallback(encounteredError && !restCache && rawRepos.length === 0);
    setIsLoading(false);
    setIsRefreshing(false);
    activeFetchRef.current = false;
  }, [rawRepos.length]);

  useEffect(() => {
    void fetchAll(false);
  }, [fetchAll]);

  // Re-check GitHub when returning to the tab if cached snapshot is older than 60s
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const restCache = readCache<RestCachePayload>(CACHE_KEY_REST);
      if (!restCache || Date.now() - restCache.fetchedAt > 60 * 1000) {
        void fetchAll(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [fetchAll]);

  const refresh = useCallback(() => {
    const now = Date.now();
    if (now < cooldownUntil || isRefreshing) return;
    setCooldownUntil(now + PORTFOLIO_CONFIG.REFRESH_COOLDOWN_MS);
    void fetchAll(true);
  }, [cooldownUntil, fetchAll, isRefreshing]);

  const projects = normalizeReposToProjects(
    rawRepos,
    FEATURED_REPO_OVERRIDES,
    PORTFOLIO_CONFIG.GITHUB_USERNAME,
  );
  const languages = computeLanguageBreakdown(rawRepos);
  const totalStars = computeTotalStars(rawRepos);

  const latestPushedRepo = [...rawRepos]
    .filter((r) => !r.fork && r.pushed_at)
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))[0];

  const latestPushLabel = latestPushedRepo
    ? `${latestPushedRepo.name} · ${projects.find((p) => p.repoName === latestPushedRepo.name)?.relativeUpdated.replace('Updated ', '') ?? 'recently'}`
    : 'Synced from GitHub';

  return {
    profile,
    projects,
    languages,
    contributions,
    totalStars,
    latestPushLabel,
    isLoading,
    isRefreshing,
    isOfflineFallback,
    lastSyncedAt,
    cooldownSeconds,
    refresh,
  };
}

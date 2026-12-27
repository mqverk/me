export type ProjectCategory = 'All' | 'Systems' | 'Tools' | 'GitHub';
export type TechFilter = 'All' | 'React' | 'TypeScript' | 'Rust' | 'Python';

export interface FeaturedRepoOverride {
  repoName: string;
  displayName: string;
  blurb: string;
  longDescription: string;
  category: Exclude<ProjectCategory, 'All' | 'GitHub'>;
  statusLabel: string;
  iconKey: 'terminal' | 'layers' | 'aperture' | 'grid' | 'code';
  accentHex?: string;
  topics?: string[];
  homepageOverride?: string;
}

export interface GitHubProfile {
  login: string;
  name: string;
  bio: string;
  avatarUrl: string;
  followers: number;
  following: number;
  publicRepos: number;
  htmlUrl: string;
  location: string | null;
}

export interface RawGitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  topics?: string[];
  pushed_at: string;
  updated_at: string;
}

export interface PortfolioProject {
  id: string;
  repoName: string;
  displayName: string;
  description: string;
  longDescription: string;
  category: Exclude<ProjectCategory, 'All' | 'GitHub'>;
  statusLabel: string;
  language: string;
  stars: number;
  forks: number;
  pushedAt: string;
  relativeUpdated: string;
  htmlUrl: string;
  homepageUrl: string | null;
  topics: string[];
  iconKey: 'terminal' | 'layers' | 'aperture' | 'grid' | 'code';
  isFeatured: boolean;
  isLiveGitHub: boolean;
}

export interface LanguageSlice {
  language: string;
  count: number;
  percentage: number;
  color: string;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WeeklyCommitBar {
  label: string;
  count: number;
  ratio: number;
}

export interface ContributionStats {
  totalYear: number;
  currentStreak: number;
  last24Days: ContributionDay[];
  weeklyBars: WeeklyCommitBar[];
}

export type DiscordPresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type MusicSource = 'MOCHY' | 'SPOTIFY' | 'RECENT' | 'IDLE';

export interface TrackInfo {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  artworkUrl: string | null;
  trackUrl: string | null;
  source: MusicSource;
  isPlaying: boolean;
  startedAt: number | null;
  endsAt: number | null;
  seenAt: number;
}

export interface LanyardSpotify {
  track_id: string | null;
  timestamps: { start: number; end: number };
  album: string;
  album_art_url: string | null;
  artist: string;
  song: string;
}

export interface LanyardActivity {
  id?: string;
  name: string;
  type: number;
  application_id?: string;
  details?: string;
  state?: string;
  timestamps?: { start?: number; end?: number };
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
}

export interface LanyardData {
  discord_status: DiscordPresenceStatus;
  listening_to_spotify: boolean;
  spotify: LanyardSpotify | null;
  activities: LanyardActivity[];
}

export interface ContactLinkItem {
  id: string;
  label: string;
  value: string;
  copyValue: string;
  href?: string;
  note?: string;
}

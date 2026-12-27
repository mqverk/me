import type { ContactLinkItem, FeaturedRepoOverride } from '../types/portfolio';

const env = import.meta.env ?? {};

export const PORTFOLIO_CONFIG = {
  OWNER_NAME: 'Ayush Biswas',
  DEV_HANDLE: 'ayzx.sh',
  GITHUB_USERNAME: 'mqverk',
  DISCORD_HANDLE: 'mqverk',
  INSTAGRAM_HANDLE: 'a4yxh_',
  /**
   * Numeric Discord User ID for Lanyard live Spotify + Apple Music (via Mochy RPC) presence.
   * Set via VITE_DISCORD_USER_ID in your .env or hosting dashboard.
   */
  DISCORD_USER_ID: (env.VITE_DISCORD_USER_ID as string | undefined)?.trim() || '1451934649239736371',
  /**
   * Optional ListenBrainz public username fallback when Lanyard is idle or unconfigured.
   */
  LISTENBRAINZ_USERNAME: (env.VITE_LISTENBRAINZ_USERNAME as string | undefined)?.trim() || '',
  /**
   * Optional serverless proxy toggle (/api/spotify-recent) for Spotify Premium users.
   * See api/spotify-recent.ts for the ready-to-deploy serverless template.
   */
  USE_SPOTIFY_PROXY: false,
  /**
   * Optional email address. Leave empty unless you want an email copy pill displayed.
   */
  CONTACT_EMAIL: '',
  DEFAULT_BIO:
    'Freelance developer building lean terminal utilities, quiet web interfaces, and reliable systems software.',
  AVAILABILITY_LABEL: 'Available for freelance',
  HERO_HEADLINE: 'Lean systems. Sharp tools.',
  FALLBACK_AVATAR_URL: '/src/assets/images/avatar_monochrome_mark_1798362314693.jpg',
  HERO_BACKDROP_URL: '/src/assets/images/hero_halftone_backdrop_1798362298483.jpg',
  HERO_RANDOM_API_URL:
    'https://api.waifu.best/images?IsNsfw=False&OrderBy=Random&PageSize=12',
  CACHE_TTL_REST_MS: 15 * 60 * 1000,
  CACHE_TTL_CONTRIB_MS: 60 * 60 * 1000,
  REFRESH_COOLDOWN_MS: 30 * 1000,
} as const;

export const FEATURED_REPO_OVERRIDES: FeaturedRepoOverride[] = [
  {
    repoName: 'turmac',
    displayName: 'Turmac',
    blurb: 'Lean terminal workflow utility crafted for speed, minimal dependencies, and sharp keyboard ergonomics.',
    longDescription:
      'Built to trim friction out of daily command-line sessions. Focuses on deterministic output, crisp monochrome terminal formatting, and a tiny runtime footprint with zero bloat.',
    category: 'Systems',
    statusLabel: 'Active build',
    iconKey: 'terminal',
    topics: ['cli', 'systems', 'minimal'],
  },
  {
    repoName: 'mirage',
    displayName: 'Mirage',
    blurb: 'Interface study exploring clean optical surfaces, fluid state transitions, and distraction-free composition.',
    longDescription:
      'A focused software project balancing restrained typography with responsive interactive depth. Engineered around smooth compositor animations and predictable layout math.',
    category: 'Tools',
    statusLabel: 'Featured',
    iconKey: 'layers',
    topics: ['interface', 'motion', 'systems'],
  },
];

export const WORKFLOW_STEPS = [
  {
    index: '01',
    title: 'Build lean software',
    detail: 'Small footprints, readable modules, and fast execution without unnecessary abstractions or framework bloat.',
  },
  {
    index: '02',
    title: 'Craft crisp interfaces',
    detail: 'Restrained visual hierarchy, optical polish, and responsive motion that stays out of the way of the content.',
  },
  {
    index: '03',
    title: 'Ship reliable tooling',
    detail: 'Predictable CLI utilities, clean APIs, and durable services designed to stay maintainable long after launch.',
  },
] as const;

export function buildContactLinks(): ContactLinkItem[] {
  const links: ContactLinkItem[] = [
    {
      id: 'instagram',
      label: `Instagram @${PORTFOLIO_CONFIG.INSTAGRAM_HANDLE}`,
      value: `@${PORTFOLIO_CONFIG.INSTAGRAM_HANDLE}`,
      copyValue: `https://instagram.com/${PORTFOLIO_CONFIG.INSTAGRAM_HANDLE}`,
      href: `https://instagram.com/${PORTFOLIO_CONFIG.INSTAGRAM_HANDLE}`,
      note: 'Instagram',
    },
    {
      id: 'github',
      label: `github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`,
      value: `github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`,
      copyValue: `https://github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`,
      href: `https://github.com/${PORTFOLIO_CONFIG.GITHUB_USERNAME}`,
      note: 'GitHub',
    },
    {
      id: 'discord',
      label: `Discord ${PORTFOLIO_CONFIG.DISCORD_HANDLE}`,
      value: PORTFOLIO_CONFIG.DISCORD_HANDLE,
      copyValue: PORTFOLIO_CONFIG.DISCORD_HANDLE,
      note: 'Discord',
    },
  ];

  if (PORTFOLIO_CONFIG.CONTACT_EMAIL) {
    links.push({
      id: 'email',
      label: PORTFOLIO_CONFIG.CONTACT_EMAIL,
      value: PORTFOLIO_CONFIG.CONTACT_EMAIL,
      copyValue: PORTFOLIO_CONFIG.CONTACT_EMAIL,
      href: `mailto:${PORTFOLIO_CONFIG.CONTACT_EMAIL}`,
      note: 'Email',
    });
  }

  return links;
}

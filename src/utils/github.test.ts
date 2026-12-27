import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContributionStats,
  computeLanguageBreakdown,
  computeTotalStars,
  formatRelativeTime,
  matchesTechFilter,
  mergeLiveEventsIntoContributions,
  normalizeReposToProjects,
} from './github';
import type { FeaturedRepoOverride, RawGitHubRepo } from '../types/portfolio';

const SAMPLE_OVERRIDES: FeaturedRepoOverride[] = [
  {
    repoName: 'turmac',
    displayName: 'Turmac',
    blurb: 'Terminal utility',
    longDescription: 'Terminal utility long',
    category: 'Systems',
    statusLabel: 'Active build',
    iconKey: 'terminal',
  },
  {
    repoName: 'mirage',
    displayName: 'Mirage',
    blurb: 'Interface utility',
    longDescription: 'Interface utility long',
    category: 'Tools',
    statusLabel: 'Featured',
    iconKey: 'layers',
  },
];

const BASE_TIME = Date.parse('2026-12-27T12:00:00Z');

const SAMPLE_REPOS: RawGitHubRepo[] = [
  {
    id: 1,
    name: 'forked-lib',
    full_name: 'mqverk/forked-lib',
    description: 'Should be skipped',
    html_url: 'https://github.com/mqverk/forked-lib',
    homepage: null,
    language: 'Rust',
    stargazers_count: 99,
    forks_count: 0,
    fork: true,
    archived: false,
    pushed_at: '2026-12-26T12:00:00Z',
    updated_at: '2026-12-26T12:00:00Z',
  },
  {
    id: 2,
    name: 'notes-cli',
    full_name: 'mqverk/notes-cli',
    description: 'Fast CLI notes',
    html_url: 'https://github.com/mqverk/notes-cli',
    homepage: 'notes.example.com',
    language: 'TypeScript',
    stargazers_count: 14,
    forks_count: 2,
    fork: false,
    archived: false,
    pushed_at: '2026-12-24T12:00:00Z',
    updated_at: '2026-12-24T12:00:00Z',
  },
  {
    id: 3,
    name: 'turmac',
    full_name: 'mqverk/turmac',
    description: null,
    html_url: 'https://github.com/mqverk/turmac',
    homepage: null,
    language: 'Shell',
    stargazers_count: 42,
    forks_count: 4,
    fork: false,
    archived: false,
    pushed_at: '2026-12-27T10:00:00Z',
    updated_at: '2026-12-27T10:00:00Z',
  },
  {
    id: 4,
    name: 'shader-lab',
    full_name: 'mqverk/shader-lab',
    description: 'Type and shader experiments',
    html_url: 'https://github.com/mqverk/shader-lab',
    homepage: null,
    language: 'TypeScript',
    stargazers_count: 3,
    forks_count: 0,
    fork: false,
    archived: false,
    pushed_at: '2026-12-20T12:00:00Z',
    updated_at: '2026-12-20T12:00:00Z',
  },
];

test('formatRelativeTime formats minutes, hours, and days cleanly', () => {
  assert.equal(formatRelativeTime('2026-12-27T11:59:30Z', BASE_TIME), 'Updated just now');
  assert.equal(formatRelativeTime('2026-12-27T11:45:00Z', BASE_TIME), 'Updated 15m ago');
  assert.equal(formatRelativeTime('2026-12-27T09:00:00Z', BASE_TIME), 'Updated 3h ago');
  assert.equal(formatRelativeTime('2026-12-24T12:00:00Z', BASE_TIME), 'Updated 3d ago');
});

test('normalizeReposToProjects skips non-featured forks, puts featured first, and preserves missing overrides', () => {
  const result = normalizeReposToProjects(SAMPLE_REPOS, SAMPLE_OVERRIDES, 'mqverk', BASE_TIME);
  assert.equal(result.some((r) => r.repoName === 'forked-lib'), false);
  assert.equal(result[0].repoName, 'turmac');
  assert.equal(result[0].description, 'Terminal utility');
  assert.equal(result[0].stars, 42);
  assert.equal(result[0].isLiveGitHub, true);
  // Missing override "mirage" stays available as curated entry
  assert.equal(result[1].repoName, 'mirage');
  assert.equal(result[1].isLiveGitHub, false);
  // Remaining live repos sorted by stars descending
  assert.equal(result[2].repoName, 'notes-cli');
  assert.equal(result[2].homepageUrl, 'https://notes.example.com');
  assert.equal(result[3].repoName, 'shader-lab');
});

test('computeLanguageBreakdown ignores forks and calculates accurate percentages', () => {
  const breakdown = computeLanguageBreakdown(SAMPLE_REPOS);
  assert.equal(breakdown.length, 2);
  assert.equal(breakdown[0].language, 'TypeScript');
  assert.equal(breakdown[0].count, 2);
  assert.equal(breakdown[0].percentage, 67);
  assert.equal(breakdown[1].language, 'Shell');
  assert.equal(breakdown[1].percentage, 33);
});

test('computeTotalStars excludes forks', () => {
  assert.equal(computeTotalStars(SAMPLE_REPOS), 59);
});

test('computeContributionStats calculates streak allowing grace on current day', () => {
  const days = [
    { date: '2026-12-23', count: 0, level: 0 as const },
    { date: '2026-12-24', count: 2, level: 1 as const },
    { date: '2026-12-25', count: 5, level: 3 as const },
    { date: '2026-12-26', count: 3, level: 2 as const },
    { date: '2026-12-27', count: 0, level: 0 as const },
  ];
  const stats = computeContributionStats(days, 120);
  assert.equal(stats.totalYear, 120);
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.last24Days.length, 5);
  assert.equal(stats.weeklyBars.length, 1);
  assert.equal(stats.weeklyBars[0].count, 10);
});

test('matchesTechFilter accurately matches React, TypeScript, Rust, and Python projects', () => {
  const base = {
    stars: 0,
    forks: 0,
    pushedAt: '2026-12-27T10:00:00Z',
    relativeUpdated: 'Updated today',
    htmlUrl: 'https://github.com/mqverk/example',
    homepageUrl: null,
    iconKey: 'code' as const,
    isFeatured: false,
    isLiveGitHub: true,
    category: 'Tools' as const,
    statusLabel: 'GitHub',
    longDescription: '',
  };

  const reactTsApp = {
    ...base,
    id: '1',
    repoName: 'web-ui',
    displayName: 'Web UI',
    description: 'Dashboard built with React and Vite',
    language: 'TypeScript',
    topics: ['frontend'],
  };
  const rustCli = {
    ...base,
    id: '2',
    repoName: 'fast-grep',
    displayName: 'Fast Grep',
    description: 'CLI search utility',
    language: 'Rust',
    topics: ['cli'],
  };
  const pyTool = {
    ...base,
    id: '3',
    repoName: 'data-sync',
    displayName: 'Data Sync',
    description: 'Script runner powered by FastAPI',
    language: 'Shell',
    topics: ['automation'],
  };
  const docsSite = {
    ...base,
    id: '4',
    repoName: 'assets-pack',
    displayName: 'Assets Pack',
    description: 'Fonts and templates',
    language: 'CSS',
    topics: ['assets'],
  };

  assert.equal(matchesTechFilter(reactTsApp, 'All'), true);
  assert.equal(matchesTechFilter(reactTsApp, 'React'), true);
  assert.equal(matchesTechFilter(reactTsApp, 'TypeScript'), true);
  assert.equal(matchesTechFilter(reactTsApp, 'Rust'), false);
  assert.equal(matchesTechFilter(rustCli, 'Rust'), true);
  assert.equal(matchesTechFilter(rustCli, 'Python'), false);
  assert.equal(matchesTechFilter(pyTool, 'Python'), true);
  assert.equal(matchesTechFilter(docsSite, 'TypeScript'), false);
  assert.equal(matchesTechFilter(docsSite, 'React'), false);
});

test('mergeLiveEventsIntoContributions merges same-day events idempotently without double-counting', () => {
  const calendar = [
    { date: '2026-12-25', count: 5, level: 3 as const },
    { date: '2026-12-26', count: 2, level: 2 as const },
    { date: '2026-12-27', count: 0, level: 0 as const },
  ];
  const events = [
    { type: 'PublicEvent', created_at: '2026-12-27T11:18:58Z' },
    // GitHub PushEvent payloads often omit commits array; should count as at least 1
    { type: 'PushEvent', created_at: '2026-12-27T11:36:29Z', payload: {} },
    // Existing calendar already has higher count (5 > 1), should not decrease or add delta
    { type: 'CreateEvent', created_at: '2026-12-25T10:00:00Z' },
    // Irrelevant event type should be ignored
    { type: 'WatchEvent', created_at: '2026-12-27T12:00:00Z' },
    // New date not yet in calendar
    { type: 'PushEvent', created_at: '2026-12-28T01:00:00Z', payload: { commits: [{}, {}] } },
  ];

  const firstMerge = mergeLiveEventsIntoContributions(calendar, events, 100);
  const byDate = new Map(firstMerge.contributions.map((d) => [d.date, d]));
  assert.equal(byDate.get('2026-12-25')?.count, 5);
  assert.equal(byDate.get('2026-12-27')?.count, 2);
  assert.equal(byDate.get('2026-12-27')?.level, 2);
  assert.equal(byDate.get('2026-12-28')?.count, 2);
  assert.equal(firstMerge.totalYear, 104);

  // Repeat merge with identical events must be idempotent
  const secondMerge = mergeLiveEventsIntoContributions(
    firstMerge.contributions,
    events,
    firstMerge.totalYear,
  );
  assert.equal(secondMerge.totalYear, 104);
  assert.equal(secondMerge.contributions.find((d) => d.date === '2026-12-27')?.count, 2);
});


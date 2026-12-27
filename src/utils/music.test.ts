import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTrackProgress,
  formatMusicSourceLabel,
  formatTrackDuration,
  MAX_RECENT_TRACKS,
  mergeRecentTracks,
  parseLanyardTrack,
  parseListenBrainzResponse,
  resolveDiscordAssetUrl,
} from './music';
import type { LanyardData, TrackInfo } from '../types/portfolio';

test('resolveDiscordAssetUrl converts mp:external, spotify:, and CDN hashes safely', () => {
  assert.equal(
    resolveDiscordAssetUrl('mp:external/abc123/https/example.com/art.png'),
    'https://media.discordapp.net/external/abc123/https/example.com/art.png',
  );
  assert.equal(resolveDiscordAssetUrl('spotify:ab67616d'), 'https://i.scdn.co/image/ab67616d');
  assert.equal(
    resolveDiscordAssetUrl('cover_hash_1', '123456789'),
    'https://cdn.discordapp.com/app-assets/123456789/cover_hash_1.png',
  );
  assert.equal(resolveDiscordAssetUrl('https://cdn.example.com/img.jpg'), 'https://cdn.example.com/img.jpg');
  assert.equal(resolveDiscordAssetUrl(''), null);
});

test('parseLanyardTrack prioritizes Mochy RPC over Spotify', () => {
  const payload: LanyardData = {
    discord_status: 'online',
    listening_to_spotify: true,
    spotify: {
      track_id: 'sp1',
      song: 'Spotify Track',
      artist: 'Artist A; Artist B',
      album: 'Album S',
      album_art_url: 'https://i.scdn.co/image/s1',
      timestamps: { start: 1000, end: 181000 },
    },
    activities: [
      {
        name: 'Mochy Music',
        type: 2,
        application_id: '999',
        details: 'Late Night Transit',
        state: 'Kiasmos',
        assets: {
          large_image: 'mp:external/xyz/https/example.com/mochy.png',
          large_text: 'Blurred EP',
        },
        timestamps: { start: 2000, end: 242000 },
      },
    ],
  };

  const track = parseLanyardTrack(payload, 5000);
  assert.ok(track);
  assert.equal(track.source, 'MOCHY');
  assert.equal(formatMusicSourceLabel(track.source), 'APPLE MUSIC');
  assert.equal(formatMusicSourceLabel('SPOTIFY'), 'SPOTIFY');
  assert.equal(track.title, 'Late Night Transit');
  assert.equal(track.artist, 'Kiasmos');
  assert.equal(track.album, 'Blurred EP');
  assert.equal(track.artworkUrl, 'https://media.discordapp.net/external/xyz/https/example.com/mochy.png');
});

test('parseLanyardTrack falls back cleanly to Spotify when Mochy is absent', () => {
  const payload: LanyardData = {
    discord_status: 'idle',
    listening_to_spotify: true,
    spotify: {
      track_id: '4uLU6hMCjMI75M1A2tKUQC',
      song: 'Daydreaming',
      artist: 'Radiohead',
      album: 'A Moon Shaped Pool',
      album_art_url: 'https://i.scdn.co/image/test',
      timestamps: { start: 0, end: 300000 },
    },
    activities: [],
  };

  const track = parseLanyardTrack(payload, 10000);
  assert.ok(track);
  assert.equal(track.source, 'SPOTIFY');
  assert.equal(track.trackUrl, 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC');
});

test('parseListenBrainzResponse extracts recent listens safely', () => {
  const tracks = parseListenBrainzResponse(
    {
      payload: {
        listens: [
          {
            listened_at: 1700000000,
            track_metadata: {
              track_name: 'Nights',
              artist_name: 'Frank Ocean',
              release_name: 'Blonde',
            },
          },
        ],
      },
    },
    false,
    1000,
  );
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].source, 'RECENT');
  assert.equal(tracks[0].title, 'Nights');
  assert.equal(tracks[0].isPlaying, false);
});

test('computeTrackProgress clamps between 0 and 100 and formatTrackDuration pads seconds', () => {
  assert.equal(computeTrackProgress(1000, 11000, 6000), 50);
  assert.equal(computeTrackProgress(1000, 11000, 20000), 100);
  assert.equal(computeTrackProgress(1000, 11000, 0), 0);
  assert.equal(formatTrackDuration(185000), '3:05');
});

test('mergeRecentTracks deduplicates by title+artist and caps at MAX_RECENT_TRACKS', () => {
  const mk = (idx: number, title = `Track ${idx}`): TrackInfo => ({
    id: `t-${idx}`,
    title,
    artist: 'Artist',
    album: null,
    artworkUrl: null,
    trackUrl: null,
    source: 'SPOTIFY',
    isPlaying: true,
    startedAt: null,
    endsAt: null,
    seenAt: idx,
  });

  const merged = mergeRecentTracks(
    [mk(1), mk(2), mk(3), mk(4), mk(5), mk(6)],
    [mk(7, 'Track 2'), mk(8, 'Fresh Track')],
  );
  assert.equal(merged.length, MAX_RECENT_TRACKS);
  assert.equal(merged[0].title, 'Track 2');
  assert.equal(merged[0].isPlaying, false);
  assert.equal(merged[1].title, 'Fresh Track');
});

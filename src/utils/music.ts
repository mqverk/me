import type { LanyardActivity, LanyardData, TrackInfo } from '../types/portfolio';

export const MAX_RECENT_TRACKS = 6;

/**
 * Safely resolves Discord RPC asset URLs including mp:external proxy links,
 * raw https URLs, and standard Discord CDN application asset hashes.
 */
export function resolveDiscordAssetUrl(
  asset: string | undefined | null,
  applicationId?: string,
): string | null {
  if (!asset || typeof asset !== 'string') return null;
  const trimmed = asset.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('mp:external/')) {
    const rest = trimmed.slice('mp:external/'.length);
    return `https://media.discordapp.net/external/${rest}`;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  if (trimmed.startsWith('spotify:')) {
    const id = trimmed.slice('spotify:'.length);
    return id ? `https://i.scdn.co/image/${id}` : null;
  }

  if (applicationId && /^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return `https://cdn.discordapp.com/app-assets/${encodeURIComponent(applicationId)}/${encodeURIComponent(trimmed)}.png`;
  }

  return null;
}

function findMochyActivity(activities: LanyardActivity[]): LanyardActivity | null {
  if (!Array.isArray(activities) || activities.length === 0) return null;

  // Priority 1: explicitly named Mochy
  const explicit = activities.find((act) => /mochy/i.test(act.name || ''));
  if (explicit && (explicit.details || explicit.state)) return explicit;

  // Priority 2: any non-Spotify listening activity (Discord ActivityType.Listening = 2)
  const otherListening = activities.find(
    (act) => act.type === 2 && !/^spotify$/i.test(act.name || '') && (act.details || act.state),
  );
  return otherListening || null;
}

export function parseLanyardTrack(data: LanyardData | null | undefined, nowMs: number = Date.now()): TrackInfo | null {
  if (!data) return null;

  // 1. Prefer Mochy Music via Discord RPC
  const mochy = findMochyActivity(data.activities || []);
  if (mochy) {
    const title = mochy.details?.trim() || mochy.name.trim();
    const artist = mochy.state?.trim() || 'Apple Music';
    const album = mochy.assets?.large_text?.trim() || null;
    const artworkUrl = resolveDiscordAssetUrl(mochy.assets?.large_image, mochy.application_id);
    const startedAt = typeof mochy.timestamps?.start === 'number' ? mochy.timestamps.start : null;
    const endsAt = typeof mochy.timestamps?.end === 'number' ? mochy.timestamps.end : null;

    return {
      id: `mochy:${title.toLowerCase()}:${artist.toLowerCase()}`,
      title,
      artist,
      album,
      artworkUrl,
      trackUrl: null,
      source: 'MOCHY',
      isPlaying: true,
      startedAt,
      endsAt,
      seenAt: nowMs,
    };
  }

  // 2. Fallback to Spotify via Lanyard
  if (data.listening_to_spotify && data.spotify?.song) {
    const sp = data.spotify;
    const artist = sp.artist ? sp.artist.replace(/;\s*/g, ', ') : 'Spotify';
    const trackUrl = sp.track_id ? `https://open.spotify.com/track/${encodeURIComponent(sp.track_id)}` : null;

    return {
      id: sp.track_id ? `spotify:${sp.track_id}` : `spotify:${sp.song.toLowerCase()}:${artist.toLowerCase()}`,
      title: sp.song.trim(),
      artist: artist.trim(),
      album: sp.album?.trim() || null,
      artworkUrl: sp.album_art_url || null,
      trackUrl,
      source: 'SPOTIFY',
      isPlaying: true,
      startedAt: typeof sp.timestamps?.start === 'number' ? sp.timestamps.start : null,
      endsAt: typeof sp.timestamps?.end === 'number' ? sp.timestamps.end : null,
      seenAt: nowMs,
    };
  }

  return null;
}

export interface ListenBrainzPayload {
  payload?: {
    listens?: Array<{
      listened_at?: number;
      track_metadata?: {
        track_name?: string;
        artist_name?: string;
        release_name?: string;
      };
    }>;
  };
}

export function parseListenBrainzResponse(
  json: ListenBrainzPayload | null | undefined,
  isPlayingNow: boolean,
  nowMs: number = Date.now(),
): TrackInfo[] {
  const listens = json?.payload?.listens;
  if (!Array.isArray(listens) || listens.length === 0) return [];

  return listens
    .map((entry): TrackInfo | null => {
      const meta = entry.track_metadata;
      const title = meta?.track_name?.trim();
      const artist = meta?.artist_name?.trim();
      if (!title || !artist) return null;

      return {
        id: `lb:${title.toLowerCase()}:${artist.toLowerCase()}`,
        title,
        artist,
        album: meta?.release_name?.trim() || null,
        artworkUrl: null,
        trackUrl: null,
        source: 'RECENT',
        isPlaying: isPlayingNow,
        startedAt: null,
        endsAt: null,
        seenAt: typeof entry.listened_at === 'number' ? entry.listened_at * 1000 : nowMs,
      };
    })
    .filter((item): item is TrackInfo => item !== null);
}

export function computeTrackProgress(startedAt: number | null, endsAt: number | null, nowMs: number): number {
  if (typeof startedAt !== 'number' || typeof endsAt !== 'number') return 0;
  const duration = endsAt - startedAt;
  if (duration <= 0) return 0;
  const elapsed = nowMs - startedAt;
  return Math.max(0, Math.min(100, (elapsed / duration) * 100));
}

export function formatTrackDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0:00';
  const totalSeconds = Math.floor(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatMusicSourceLabel(source: TrackInfo['source'] | undefined | null): string {
  if (source === 'MOCHY') return 'APPLE MUSIC';
  if (source === 'SPOTIFY') return 'SPOTIFY';
  if (source === 'RECENT') return 'RECENT';
  return 'IDLE';
}

export function mergeRecentTracks(existing: TrackInfo[], incoming: TrackInfo[]): TrackInfo[] {
  const seen = new Set<string>();
  const combined: TrackInfo[] = [];

  for (const track of [...incoming, ...existing]) {
    if (!track?.title) continue;
    const key = `${track.title.toLowerCase()}::${track.artist.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...track, isPlaying: false });
    if (combined.length >= MAX_RECENT_TRACKS) break;
  }

  return combined;
}

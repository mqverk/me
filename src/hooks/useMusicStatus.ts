import { useEffect, useRef, useState } from 'react';
import { PORTFOLIO_CONFIG } from '../config/portfolio';
import type { DiscordPresenceStatus, LanyardData, TrackInfo } from '../types/portfolio';
import {
  computeTrackProgress,
  mergeRecentTracks,
  parseLanyardTrack,
  parseListenBrainzResponse,
} from '../utils/music';

const STORAGE_KEY_LAST_TRACK = 'ayzx_music_last_track_v1';
const STORAGE_KEY_RECENT_TRACKS = 'ayzx_music_recent_tracks_v1';

const LANYARD_WS_URL = 'wss://api.lanyard.rest/socket';
const LANYARD_REST_POLL_MS = 20_000;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export interface UseMusicStatusResult {
  track: TrackInfo | null;
  recentTracks: TrackInfo[];
  discordStatus: DiscordPresenceStatus;
  isConfigured: boolean;
  isConnected: boolean;
  hasResolvedPresence: boolean;
  progressPercent: number;
  elapsedMs: number;
  durationMs: number;
  displayMode: 'LIVE' | 'LAST_PLAYED' | 'IDLE';
}

export function useMusicStatus(): UseMusicStatusResult {
  const discordId = PORTFOLIO_CONFIG.DISCORD_USER_ID;
  const listenBrainzUser = PORTFOLIO_CONFIG.LISTENBRAINZ_USERNAME;
  const useSpotifyProxy = PORTFOLIO_CONFIG.USE_SPOTIFY_PROXY;
  const isConfigured = Boolean(discordId);

  const [discordStatus, setDiscordStatus] = useState<DiscordPresenceStatus>('offline');
  const [liveTrack, setLiveTrack] = useState<TrackInfo | null>(null);
  const [lastPlayed, setLastPlayed] = useState<TrackInfo | null>(() =>
    readStorage<TrackInfo | null>(STORAGE_KEY_LAST_TRACK, null),
  );
  const [recentTracks, setRecentTracks] = useState<TrackInfo[]>(() =>
    readStorage<TrackInfo[]>(STORAGE_KEY_RECENT_TRACKS, []),
  );
  const [isConnected, setIsConnected] = useState(false);
  const [hasResolvedPresence, setHasResolvedPresence] = useState(!isConfigured);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const loggedHintRef = useRef(false);

  const recordTrackHistory = (incoming: TrackInfo) => {
    setLastPlayed(incoming);
    writeStorage(STORAGE_KEY_LAST_TRACK, { ...incoming, isPlaying: false });
    setRecentTracks((prev) => {
      const next = mergeRecentTracks(prev, [incoming]);
      writeStorage(STORAGE_KEY_RECENT_TRACKS, next);
      return next;
    });
  };

  const applyLanyardData = (data: LanyardData) => {
    setDiscordStatus(data.discord_status || 'offline');
    setIsConnected(true);
    setHasResolvedPresence(true);
    const parsed = parseLanyardTrack(data, Date.now());
    if (parsed) {
      setLiveTrack(parsed);
      recordTrackHistory(parsed);
    } else {
      setLiveTrack(null);
    }
  };

  // Optional ListenBrainz & Spotify proxy fallbacks when Lanyard is idle or unconfigured
  useEffect(() => {
    if (!listenBrainzUser && !useSpotifyProxy) return;

    let cancelled = false;
    const pollFallbacks = async () => {
      if (liveTrack?.isPlaying) return;

      if (useSpotifyProxy) {
        try {
          const res = await fetch('/api/spotify-recent');
          if (res.ok && res.status === 200) {
            const data = await res.json();
            if (!cancelled && data?.title) {
              const proxyTrack: TrackInfo = {
                id: `proxy:${data.title}:${data.artist}`,
                title: data.title,
                artist: data.artist || 'Spotify',
                album: data.album || null,
                artworkUrl: data.artworkUrl || null,
                trackUrl: data.trackUrl || null,
                source: 'SPOTIFY',
                isPlaying: Boolean(data.isPlaying),
                startedAt: data.startedAt ?? null,
                endsAt: data.endsAt ?? null,
                seenAt: Date.now(),
              };
              if (proxyTrack.isPlaying) {
                setLiveTrack(proxyTrack);
              }
              recordTrackHistory(proxyTrack);
              return;
            }
          }
        } catch {
          // Proxy optional — fail quietly
        }
      }

      if (listenBrainzUser) {
        try {
          const user = encodeURIComponent(listenBrainzUser);
          const nowRes = await fetch(`https://api.listenbrainz.org/1/user/${user}/playing-now`);
          if (nowRes.ok) {
            const nowJson = await nowRes.json();
            const parsedNow = parseListenBrainzResponse(nowJson, true, Date.now());
            if (!cancelled && parsedNow[0]) {
              setLiveTrack(parsedNow[0]);
              recordTrackHistory(parsedNow[0]);
              return;
            }
          }
          const recentRes = await fetch(`https://api.listenbrainz.org/1/user/${user}/listens?count=6`);
          if (recentRes.ok) {
            const recentJson = await recentRes.json();
            const parsedRecent = parseListenBrainzResponse(recentJson, false, Date.now());
            if (!cancelled && parsedRecent.length > 0) {
              setLastPlayed(parsedRecent[0]);
              writeStorage(STORAGE_KEY_LAST_TRACK, parsedRecent[0]);
              setRecentTracks((prev) => {
                const next = mergeRecentTracks(prev, parsedRecent);
                writeStorage(STORAGE_KEY_RECENT_TRACKS, next);
                return next;
              });
            }
          }
        } catch {
          // Public API fallback failed; ignore gracefully
        }
      }
    };

    void pollFallbacks();
    const timer = window.setInterval(() => void pollFallbacks(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [listenBrainzUser, useSpotifyProxy, liveTrack?.isPlaying]);

  // Primary Lanyard bridge (initial REST fetch + WebSocket with heartbeat & 20s REST fallback)
  useEffect(() => {
    if (!discordId) {
      if (!loggedHintRef.current) {
        loggedHintRef.current = true;
        console.info(
          '[a4yxh_] Live music presence is ready: join https://discord.gg/lanyard and set VITE_DISCORD_USER_ID in your .env to stream Spotify & Mochy Music.',
        );
      }
      return;
    }

    let cancelled = false;
    let ws: WebSocket | null = null;
    let heartbeatTimer: number | null = null;
    let pollTimer: number | null = null;
    let reconnectTimer: number | null = null;

    const fetchRest = async () => {
      try {
        const res = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(discordId)}`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.success && json?.data) {
          applyLanyardData(json.data as LanyardData);
        }
      } catch {
        if (!cancelled) setIsConnected(false);
      } finally {
        if (!cancelled) setHasResolvedPresence(true);
      }
    };

    const startRestFallback = () => {
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => void fetchRest(), LANYARD_REST_POLL_MS);
    };

    const stopRestFallback = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const connectWs = () => {
      if (cancelled) return;
      try {
        ws = new WebSocket(LANYARD_WS_URL);
      } catch {
        startRestFallback();
        return;
      }

      ws.onmessage = (event) => {
        if (cancelled) return;
        try {
          const msg = JSON.parse(event.data);
          // Op 1: Hello — send heartbeat and subscribe
          if (msg.op === 1 && msg.d?.heartbeat_interval) {
            if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
            heartbeatTimer = window.setInterval(() => {
              if (ws?.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ op: 3 }));
              }
            }, msg.d.heartbeat_interval);

            ws?.send(
              JSON.stringify({
                op: 2,
                d: { subscribe_to_id: discordId },
              }),
            );
            stopRestFallback();
          }
          // Op 0: Event (INIT_STATE / PRESENCE_UPDATE)
          if (msg.op === 0 && msg.d) {
            applyLanyardData(msg.d as LanyardData);
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = () => {
        if (heartbeatTimer !== null) {
          window.clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        if (!cancelled) {
          setIsConnected(false);
          startRestFallback();
          reconnectTimer = window.setTimeout(connectWs, 8000);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    void fetchRest();
    connectWs();

    return () => {
      cancelled = true;
      stopRestFallback();
      if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws && ws.readyState < WebSocket.CLOSING) {
        ws.close();
      }
    };
  }, [discordId]);

  // 1s live progress tick strictly while a track with timestamps is playing
  useEffect(() => {
    if (!liveTrack?.isPlaying || !liveTrack.startedAt || !liveTrack.endsAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [liveTrack?.isPlaying, liveTrack?.startedAt, liveTrack?.endsAt, liveTrack?.id]);

  const activeTrack = liveTrack ?? lastPlayed;
  const displayMode: 'LIVE' | 'LAST_PLAYED' | 'IDLE' = liveTrack?.isPlaying
    ? 'LIVE'
    : lastPlayed
      ? 'LAST_PLAYED'
      : 'IDLE';

  const progressPercent =
    liveTrack?.isPlaying && liveTrack.startedAt && liveTrack.endsAt
      ? computeTrackProgress(liveTrack.startedAt, liveTrack.endsAt, nowMs)
      : 0;

  const durationMs =
    liveTrack?.startedAt && liveTrack.endsAt ? Math.max(0, liveTrack.endsAt - liveTrack.startedAt) : 0;
  const elapsedMs =
    liveTrack?.startedAt && durationMs > 0
      ? Math.max(0, Math.min(durationMs, nowMs - liveTrack.startedAt))
      : 0;

  return {
    track: activeTrack,
    recentTracks,
    discordStatus,
    isConfigured,
    isConnected,
    hasResolvedPresence,
    progressPercent,
    elapsedMs,
    durationMs,
    displayMode,
  };
}

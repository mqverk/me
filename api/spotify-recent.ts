/**
 * Optional Serverless Spotify Recent/Now-Playing Proxy Template
 * -------------------------------------------------------------
 * Deploy this file at `/api/spotify-recent` (e.g., Vercel Functions, Netlify Functions,
 * or an Express route) ONLY if you have Spotify Premium and want a direct fallback
 * independent of Discord/Lanyard.
 *
 * Required SERVER-SIDE environment variables (NEVER prefix with VITE_):
 *   - SPOTIFY_CLIENT_ID
 *   - SPOTIFY_CLIENT_SECRET
 *   - SPOTIFY_REFRESH_TOKEN
 *
 * After deploying, set `USE_SPOTIFY_PROXY: true` inside `src/config/portfolio.ts`.
 */

/*
export default async function handler(req: any, res: any) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return res.status(503).json({ error: 'Spotify proxy credentials not configured.' });
  }

  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });

    if (!tokenRes.ok) {
      return res.status(502).json({ error: 'Failed to refresh Spotify token.' });
    }

    const { access_token: accessToken } = await tokenRes.json();

    // 1. Check currently playing
    const nowRes = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (nowRes.status === 200) {
      const data = await nowRes.json();
      if (data?.item) {
        return res.status(200).json({
          isPlaying: Boolean(data.is_playing),
          title: data.item.name,
          artist: (data.item.artists || []).map((a: any) => a.name).join(', '),
          album: data.item.album?.name ?? null,
          artworkUrl: data.item.album?.images?.[0]?.url ?? null,
          trackUrl: data.item.external_urls?.spotify ?? null,
          startedAt: Date.now() - (data.progress_ms || 0),
          endsAt: Date.now() - (data.progress_ms || 0) + (data.item.duration_ms || 0),
          source: 'SPOTIFY',
        });
      }
    }

    // 2. Fall back to most recently played track
    const recentRes = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (recentRes.ok) {
      const recentData = await recentRes.json();
      const first = recentData?.items?.[0];
      if (first?.track) {
        return res.status(200).json({
          isPlaying: false,
          title: first.track.name,
          artist: (first.track.artists || []).map((a: any) => a.name).join(', '),
          album: first.track.album?.name ?? null,
          artworkUrl: first.track.album?.images?.[0]?.url ?? null,
          trackUrl: first.track.external_urls?.spotify ?? null,
          startedAt: null,
          endsAt: null,
          source: 'SPOTIFY',
        });
      }
    }

    return res.status(204).end();
  } catch (error) {
    return res.status(500).json({ error: 'Unexpected Spotify proxy error.' });
  }
}
*/

export {};

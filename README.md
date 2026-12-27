# ayzx.sh — Ayush Biswas Portfolio

Personal portfolio for **Ayush Biswas** (`ayzx.sh` / GitHub `mqverk` / Discord `mqverk`) featuring a centered editorial column architecture, an iOS-inspired Liquid Glass & glassmorphism design system with convex-bezel optical refraction, and live data fetching for GitHub, Spotify, and Apple Music (via Mochy Discord RPC).

## 3-Step Live Setup

### 1. GitHub (Works automatically — no key needed)
Edit `src/config/portfolio.ts`:
- `GITHUB_USERNAME`: defaults to `"mqverk"`.
- `FEATURED_REPO_OVERRIDES`: customize curated blurbs, categories, and ordering for `turmac` and `mirage`.
- `CONTACT_EMAIL`: leave empty or add your email address to show a one-click email copy pill.

Data is fetched live from `api.github.com` and `github-contributions-api.jogruber.de` with `localStorage` caching (15 min TTL for REST, 60 min TTL for contributions) and a 30s cooldown on the Refresh button.

### 2. Spotify + Apple Music via Lanyard (Zero paid keys)
1. Join the Lanyard Discord server: **https://discord.gg/lanyard** (this lets Lanyard mirror your Discord presence automatically).
2. Enable **Developer Mode** in Discord, right-click your profile, and copy your numeric **User ID**.
3. Set `VITE_DISCORD_USER_ID="YOUR_NUMERIC_ID"` in your `.env` (or hosting dashboard environment variables), or update the default in `src/config/portfolio.ts`.

### 3. Enable Discord Rich Presence in Mochy Music
1. Open **Mochy Music** settings and toggle **Discord Rich Presence** on.
2. When playing music in Mochy, `useMusicStatus` automatically prioritizes it above Spotify, resolves `mp:external/...` artwork URLs and live progress timestamps, and labels the source **APPLE MUSIC**.
3. No Last.fm API is used, and no Spotify secrets or Lanyard write keys are placed in frontend code.

# AGENTS.md

## Project
Lumora Studio — free browser-native film studio (Flova-like): brief → storyboard → visuals → score → WebM export. Indonesian UI, no login, no credits, no API keys in the browser. Claude is an optional server-side agent; visuals come from Wikimedia Commons.

## Stack & commands
- Vite + React 19 + TypeScript.
- `npm install`
- `npm run dev` — Vite on port 12000, includes `/api/agent` middleware.
- `npm run build` — typecheck + production build.
- `npm start` — Node static server + `/api/agent` on port 12000 (serves `dist/`).
- Do not run `npm run dev` and `npm start` together; both bind 12000.
- Claude env (server only): `ANTHROPIC_API_KEY`; optional `ANTHROPIC_MODEL` (default `claude-sonnet-4-20250514`) and `ANTHROPIC_BASE_URL`.
- Without the key, the client falls back to local heuristics; do not add a key to client code or Vite env.
- `/api/agent` is rate-limited to 20 requests per 10 minutes per IP.

## Tests
`scripts/*.mjs` are Puppeteer smoke checks. They expect:
- a dev server on `http://localhost:12001` (start `vite --port 12001` manually), and
- Chromium at `/usr/bin/chromium`.

Useful checks: `scripts/export-check.mjs`, `scripts/player-check.mjs`, `scripts/studio-check.mjs`, `scripts/mobile-check.mjs`.

## Architecture
- `src/lib/director.ts` — brief → genre/style/6 scenes; `extractStockSubject` picks Wikimedia queries; local fallback sets `visualQuery`.
- `src/components/Studio.tsx` — three-panel workspace with production rail (Brief → Storyboard → Visual → Export).
- `src/components/Inspector.tsx` — tabbed scene inspector: Visual, Teks, Gerak, Proyek.
- `src/lib/claude.ts` — client plan/refine calls to `/api/agent`, with health cache and null fallback.
- `src/lib/agent.ts` — local edit parser (`ganti gaya`, `9:16`, `4 adegan`, `lebih pendek`, `ganti judul`).
- `src/lib/images.ts` — Wikimedia Commons search with cache and a relevance/ratio/resolution-ranked top-6 pool; uploads in IndexedDB.
- `src/lib/useSceneImages.ts` — stock/upload only; marks failure, no AI image upgrade.
- `src/lib/render.ts` — canvas compositor (cover crop, Ken Burns, grade, grain, captions, letterbox).
- `src/lib/audio.ts` — generative Web Audio score.
- `src/lib/recorder.ts` — MediaRecorder WebM export.
- `src/lib/storage.ts` — localStorage projects and skills; IndexedDB uploads.
- `agent-proxy.mjs` / `server.mjs` / `vite.config.ts` — Anthropic proxy and `/api/agent/health`.

## Visual rules
- Wikimedia photos: license and credit are shown in the scene inspector.
- No AI image generation, no FLUX, no watermark in exported video.
- Stock queries must be specific enough to avoid junk (e.g. use `latte art`, `Joglo house`, `Prague old town dawn`).
- Editing “Arahan visual” updates `visualQuery` + `stockQuery` and refetches the Commons visual.
- `visualQuery` is the English Commons search phrase. Claude returns one per scene; local planning falls back to the style/genre subject.

## GitHub publishing
- Remote: `https://github.com/antonocik/lumora-studio.git`, Pages at
  `https://antonocik.github.io/lumora-studio/`.
- `.github/workflows/pages.yml` builds with `BASE_PATH=/lumora-studio/` and
  deploys `dist/` through `actions/deploy-pages`. Pages uses `build_type=workflow`,
  so pushing to `main` is the whole deploy.
- `BASE_PATH` keeps local `npm run dev` at `/`; only the Pages build is prefixed.
- Static hosting has no `/api/agent` proxy, so scenes use Wikimedia Commons stock.
- Repo: `https://github.com/antonocik/lumora-studio`; branch `main`.
- The platform `GITHUB_TOKEN` is read-only. Pushing needs a token with **Contents: Read and write** for this repo.
- Do not commit `ANTHROPIC_API_KEY`, `.env`, or any token.
 (feat: optional Claude agent, Wikimedia-only visuals, no watermark)

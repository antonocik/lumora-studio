# AGENTS.md

## Project
Lumora Studio — free browser-native film agent (Flova-like): brief → storyboard → visuals → score → WebM export. Indonesian UI, no login, no credits, no API keys.

## Stack & commands
- Vite + React 19 + TypeScript.
- `npm install`
- `npm run dev` — Vite on port 12000, includes the `/api/ai-image` proxy middleware.
- `npm run build` — typecheck + production build.
- `npm start` — Node static server + AI proxy on port 12000 (serves `dist/`).
- Do not run `npm run dev` and `npm start` together; both bind 12000.

## Tests
`scripts/*.mjs` are Puppeteer smoke checks. They expect:
- a dev server on `http://localhost:12001` (start `vite --port 12001` manually), and
- Chromium at `/usr/bin/chromium`.

Useful checks: `scripts/export-check.mjs`, `scripts/player-check.mjs`, `scripts/studio-check.mjs`, `scripts/mobile-check.mjs`.

## Architecture
- `src/lib/director.ts` — brief → genre/style/6 scenes; `extractStockSubject` picks Wikimedia queries.
- `src/lib/images.ts` — Wikimedia Commons search with cache and top-4 relevance pool.
- `src/lib/useSceneImages.ts` — stock first, then AI upgrade for illustration styles.
- `src/lib/render.ts` — canvas compositor (cover crop, Ken Burns, grade, grain, captions, letterbox).
- `src/lib/audio.ts` — generative Web Audio score.
- `src/lib/recorder.ts` — MediaRecorder WebM export.
- `src/lib/storage.ts` — IndexedDB projects, uploads, skills.
- `ai-proxy.mjs` / `server.mjs` / `vite.config.ts` — same-origin Pollinations FLUX proxy.

## Visual rules
- Wikimedia photos: CC credits are shown in the scene inspector.
- AI FLUX images can carry a service watermark; `drawCover(..., trimWatermark=true)` crops it for AI scenes.
- Stock queries must be specific enough to avoid junk (e.g. use `latte art`, `Joglo house`, `Prague old town dawn`).

## GitHub publishing
- Remote: `https://github.com/antonocik/lumora-studio.git`, Pages at
  `https://antonocik.github.io/lumora-studio/`.
- `.github/workflows/pages.yml` builds with `BASE_PATH=/lumora-studio/` and
  `VITE_AI_PROXY=''`, then deploys `dist/` through `actions/deploy-pages`. Pages is
  configured with `build_type=workflow`, so pushing to `main` is the whole deploy.
- `BASE_PATH` keeps local `npm run dev` at `/`; only the Pages build is prefixed.
- With the proxy disabled the `/api/ai-image` upgrade is skipped and scenes keep
  their Wikimedia stock visual, which is what the static site can actually serve.

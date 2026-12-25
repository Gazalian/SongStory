# SongStory — AI Assistant Guide

## Project Overview

SongStory is a mobile-first React + TypeScript web app, built by **Zynda Labs**, that tells the stories behind songs, albums and artists: backstory, meaning, credits, lyric breakdown and cultural impact.

Facts come from the **Apple Music (iTunes Search API) and Deezer** catalogues. The narrative is written by an AI model that researches the web. **OpenAI is the primary provider and Gemini the automatic fallback.** All AI calls run server-side.

## Environment Setup

**Prerequisites:** Node.js 18+, npm

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (gitignored) and fill in:
   ```
   OPENAI_API_KEY=sk-...          # primary
   GEMINI_API_KEY=AIza...         # optional fallback
   ```
   Optional: `OPENAI_MODEL` (default `gpt-6.2-sol`), `OPENAI_REASONING_EFFORT` (default `low`), `OPENAI_BASE_URL`, `GEMINI_MODEL` (default `gemini-flash-latest`).
   **Never prefix these with `VITE_`.** Vite embeds `VITE_*` variables in the public browser bundle.
3. Start the dev server:
   ```bash
   npm run dev   # → http://localhost:3000; /api/* is served by the same process
   ```

## Available Commands

```bash
npm run dev      # Vite dev server + dev API middleware (vite.config.ts)
npm run build    # tsc --noEmit type check + Vite production build → dist/
npm run preview  # Serve the production build (no /api — use `npm run dev` or Vercel)
```

No test framework or linter is configured. TypeScript (`tsc`) is the only static check. `tsconfig.json` has `noEmit: true`. Do not remove it: emitted `.js` files next to `.tsx` sources are resolved first by Vite and silently shadow your edits.

## Directory Structure

```
SongStory/
├── api/                     # Vercel serverless functions (thin wrappers → server/handler.ts)
│   ├── search.ts            # POST /api/search  { query }
│   ├── story.ts             # POST /api/story   { type, title, artist, catalog? }
│   └── lyrics.ts            # POST /api/lyrics  { title, artist }
├── server/                  # Server-only code (never imported by src/)
│   ├── handler.ts           # Router + input validation; shared by Vercel and the Vite dev server
│   ├── stories.ts           # System prompt, JSON schemas, catalogue + AI merge per entity type
│   ├── catalog.ts           # iTunes + Deezer search/lookup, listen links, formatting
│   └── ai.ts                # OpenAI Responses API (primary) + Gemini REST (fallback)
├── src/
│   ├── main.tsx / App.tsx   # Entry + root component: all state and view routing
│   ├── types.ts             # Shared types (used by src/ and server/) — source of truth
│   ├── index.css            # Tailwind layers + design tokens (.eyebrow, .card, .prose-story …)
│   ├── hooks/useArtworkColor.ts   # Samples cover art → CSS --accent
│   ├── services/
│   │   ├── api.ts           # Browser client for /api/* (timeouts, ApiError)
│   │   └── imageService.ts  # iTunes artwork (used by IntroView only)
│   └── components/
│       ├── brand/Zynda.tsx  # ZyndaMark, ZyndaLockup, BuiltByZynda, ZyndaFooter
│       ├── ui.tsx           # Section, Prose, FactGrid, Pullquote, StoryBar, SourceList, Artwork …
│       ├── ListenPanel.tsx  # Platform links + 30s preview player
│       ├── Layout.tsx, IntroView.tsx, SearchView.tsx, Loading.tsx
│       └── SongView.tsx, AlbumView.tsx, ArtistView.tsx
├── public/brand/            # Zynda Labs SVGs (favicon, symbol, lockup)
├── vercel.json              # api/*.ts maxDuration 120s (researched stories take 20–60s)
└── vite.config.ts           # Aliases, port 3000, dev API middleware, loads .env into process.env
```

## Architecture

### Request flow

1. **Search** (`/api/search`): `catalog.searchCatalog()` queries iTunes (songs, albums, artists) and Deezer (artist photos) in parallel, then ranks and dedupes the results. Each result carries `catalog: { itunesId?, deezerId? }`. Only when the catalogues return nothing does `stories.search()` ask the AI to identify the query.
2. **Story** (`/api/story`): `resolveSong` / `resolveAlbum` / `resolveArtist` fetch the exact catalogue record (by id when available). Those facts go into the prompt as `VERIFIED CATALOGUE DATA`. After generation they **override** the AI's values (release date, length, album, label, tracklist titles and order). The response includes `links`, `previewUrl`, `sources`, `generatedBy` and `verified`.
3. **Lyrics** (`/api/lyrics`): on-demand, section-by-section interpretation. Excerpts are limited to two lines per section, because lyrics are copyrighted.

### AI layer (`server/ai.ts`)

- `generateJSON({ name, system, prompt, schema })` tries OpenAI, then Gemini, depending on which keys are set.
- **OpenAI:** `POST /v1/responses` with `tools: [{ type: "web_search" }]`, `include: ["web_search_call.action.sources"]`, and `text.format` set to a strict `json_schema`. On a 400 it steps down: search without schema, then schema without search. Sources come from `url_citation` annotations plus `web_search_call.action.sources`.
- **Gemini:** REST `generateContent` with `tools: [{ google_search: {} }]`, JSON requested in the prompt. Sources come from `groundingMetadata.groundingChunks`.
- Build schemas with the `obj()` / `arr()` / `str()` helpers. `obj()` marks every key required and sets `additionalProperties: false`, as OpenAI strict mode requires.
- `parseJSON()` strips code fences, inline markdown citations and `[1]` markers from all strings.
- Provider error details are logged on the server. Production responses carry only a generic message.

### State & view routing (client)

All state lives in `App.tsx`. No router: `ViewState` (`'search' | 'loading' | 'song' | 'album' | 'artist'`) picks the view, and `showIntro` gates `IntroView`. `Layout` derives the accent colour from the current artwork. Recent searches are kept in `localStorage` (`songstory_recent_searches`).

## Key Conventions

- **Accuracy first.** Never let AI output replace catalogue facts. Prompts must tell the model to leave unknown fields empty rather than guess. Quotes must be real and attributable.
- **Secrets stay server-side.** Anything that needs a key belongs in `server/`, never in `src/`.
- **ESM imports in `api/` and `server/` need a `.js` extension** (`import { x } from "./ai.js"`, which resolves to `ai.ts`). The package is `"type": "module"`, and Vercel runs these files as Node ES modules. Without the extension every function crashes on load. `src/` is bundled by Vite and doesn't need extensions.
- **TypeScript:** strict mode. Avoid `any` except at untyped API boundaries (raw provider/catalogue JSON).
- **Styling:** Tailwind only. Tokens: `ink #0B0B0B`, `paper #F5F3EE`, `lime #C7FF2F`, and `accent` (a CSS var sampled from the artwork). Fonts: Manrope (sans/display), Instrument Serif (editorial), JetBrains Mono (eyebrows). Long-form AI text goes through `<Prose>`, which splits paragraphs. Never render it as one raw `<p>`.
- **Layout:** pages use `max-w-6xl px-5 md:px-8`. Sections use `<Section index eyebrow title>` so headings align. Hide a section when its text is empty (`hasText`).
- **Zynda Labs brand rules** (`brand/Zynda.tsx`): the hinge is always lime `#C7FF2F`. No container shape, glow, gradient or shadow on the mark. Minimum size is 16px. The wordmark is set in Manrope only.

## Deployment

Target platform: **Vercel** (Vite framework preset). `dist/` is the static site, and `api/*.ts` deploy as Node serverless functions.

Set `OPENAI_API_KEY` (and optionally `GEMINI_API_KEY` plus the model overrides) in **Vercel → Project → Settings → Environment Variables**, without the `VITE_` prefix.

## Security Notes

- A Gemini key was once hardcoded in `test_lyrics.js` and is still in git history. Treat it as compromised and keep it revoked.
- `.env` and `.env.local` are gitignored. Never commit keys.
- `/api/*` is public and has no rate limiting. Keep a spending limit on the OpenAI account.

# SongStory

**The stories behind the music.** Search any song, album or artist and get the backstory, meaning, credits, lyric breakdown and cultural impact, matched to the official catalogue, with links to listen.

A [Zynda Labs](https://zyndalabs.com) product.

## How it works

1. **Search** runs against the real Apple Music (iTunes Search API) and Deezer catalogues, so results, artwork and IDs are exact. If nothing matches (a typo, or a very new or very local release), an AI fallback identifies what you meant.
2. **Stories** are written by an AI model that researches the web, with the catalogue facts (release date, duration, label, tracklist) supplied as ground truth. Catalogue facts always take priority over AI output, and web sources are listed at the bottom of every story.
3. **Listen** links go to the exact track or album on Apple Music and Deezer when matched, plus Spotify and YouTube Music searches, with an inline 30-second preview.

### AI providers

| Order | Provider | How it's used |
|---|---|---|
| Primary | **OpenAI**, Responses API | `web_search` tool + strict JSON-schema output |
| Fallback | **Google Gemini**, `generateContent` | Google Search grounding; used automatically if OpenAI fails |

All AI calls run **server-side** (`/api/*`). API keys are never sent to the browser.

## Project layout

```
api/            Vercel serverless functions (thin wrappers)
server/
  handler.ts    API router + input validation (shared by Vercel and the Vite dev server)
  stories.ts    Prompts, JSON schemas, catalogue + AI merge
  catalog.ts    Apple Music / Deezer lookups and listen links
  ai.ts         OpenAI (primary) and Gemini (fallback) clients
src/            React app (Vite + Tailwind)
public/brand/   Zynda Labs brand assets
```

## Run locally

Prerequisite: Node.js 18+.

```bash
npm install
cp .env.example .env      # then add your keys
npm run dev               # http://localhost:3000 (the /api routes run inside the dev server)
```

## Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `OPENAI_API_KEY` | Yes (or a Gemini key) | none | Primary provider |
| `OPENAI_MODEL` | No | `gpt-6.2-sol` | Any Responses API model that supports web search |
| `OPENAI_REASONING_EFFORT` | No | `low` | `low` / `medium` / `high` |
| `OPENAI_BASE_URL` | No | `https://api.openai.com/v1` | For an OpenAI-compatible gateway |
| `GEMINI_API_KEY` | No | none | Fallback provider |
| `GEMINI_MODEL` | No | `gemini-flash-latest` | |

Do **not** prefix these with `VITE_`. Vite would embed `VITE_` variables in the public JavaScript bundle.

## Deploy (Vercel)

1. Add the environment variables above under **Project → Settings → Environment Variables** (Production and Preview).
2. Deploy. Vercel builds the Vite app and picks up `api/*.ts` as serverless functions. `vercel.json` raises their time limit to 120s, because researched stories can take 20–60s.
3. Smoke test: open the site, search for an artist and open a story. Check that **Sources & provenance** at the bottom shows the provider name.

## Build

```bash
npm run build   # type-checks (tsc --noEmit) and builds to dist/
```

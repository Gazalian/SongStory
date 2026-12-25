// Framework-agnostic API router shared by the Vercel functions (api/*.ts)
// and the Vite dev-server middleware (vite.config.ts).

import type { CatalogRef } from "../src/types.js";
import { AIError } from "./ai.js";
import { albumStory, artistStory, lyricsBreakdown, search, songStory } from "./stories.js";

export interface ApiResponse {
  status: number;
  body: unknown;
}

const MAX = 200;
const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, MAX) : "");
const ref = (v: any): CatalogRef | undefined => {
  if (!v || typeof v !== "object") return undefined;
  const itunesId = Number.isSafeInteger(v.itunesId) ? v.itunesId : undefined;
  const deezerId = Number.isSafeInteger(v.deezerId) ? v.deezerId : undefined;
  return itunesId || deezerId ? { itunesId, deezerId } : undefined;
};

const bad = (message: string): ApiResponse => ({ status: 400, body: { error: message } });

export async function handleApi(route: string, method: string, body: any): Promise<ApiResponse> {
  if (method !== "POST") return { status: 405, body: { error: "Use POST" } };
  body = body && typeof body === "object" ? body : {};

  try {
    switch (route) {
      case "search": {
        const q = text(body.query);
        if (q.length < 2) return bad("Query is too short");
        return { status: 200, body: { results: await search(q) } };
      }
      case "story": {
        const type = text(body.type);
        const title = text(body.title);
        const artist = text(body.artist);
        if (!title) return bad("Missing title");
        if (type === "song") return { status: 200, body: await songStory(title, artist, ref(body.catalog)) };
        if (type === "album") return { status: 200, body: await albumStory(title, artist, ref(body.catalog)) };
        if (type === "artist") return { status: 200, body: await artistStory(title, ref(body.catalog)) };
        return bad("Unknown story type");
      }
      case "lyrics": {
        const title = text(body.title);
        const artist = text(body.artist);
        if (!title || !artist) return bad("Missing title or artist");
        return { status: 200, body: await lyricsBreakdown(title, artist) };
      }
      default:
        return { status: 404, body: { error: "Not found" } };
    }
  } catch (e: any) {
    const status = e instanceof AIError ? e.status : 500;
    console.error(`[api/${route}]`, e?.message || e);
    // Provider error details stay in server logs in production.
    const detail = process.env.NODE_ENV === "production" ? undefined : e?.message;
    const error =
      status === 429
        ? "The AI service is busy right now. Please try again in a moment."
        : "We couldn't put that story together right now. Please try again.";
    return { status: status >= 400 && status < 600 ? status : 500, body: { error, detail } };
  }
}

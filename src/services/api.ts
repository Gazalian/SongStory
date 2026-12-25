// Browser client for the SongStory API (server/handler.ts).
// All AI calls happen on the server, so no API key ever ships to the browser.

import type { AlbumData, ArtistData, CatalogRef, LyricsSegment, SearchResult, SongData, Source } from "../types";

export class ApiError extends Error {}

async function post<T>(route: string, body: unknown, timeoutMs: number): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`/api/${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (json?.detail) console.warn(`[api/${route}]`, json.detail);
      throw new ApiError(json?.error || `Request failed (${res.status})`);
    }
    return json as T;
  } catch (e: any) {
    if (e?.name === "AbortError") throw new ApiError("This is taking longer than usual. Please try again.");
    if (e instanceof ApiError) throw e;
    throw new ApiError("Couldn't reach SongStory. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
}

export const searchMusic = async (query: string): Promise<SearchResult[]> =>
  (await post<{ results: SearchResult[] }>("search", { query }, 60_000)).results;

export const getSongStory = (title: string, artist: string, catalog?: CatalogRef) =>
  post<SongData>("story", { type: "song", title, artist, catalog }, 120_000);

export const getAlbumStory = (title: string, artist: string, catalog?: CatalogRef) =>
  post<AlbumData>("story", { type: "album", title, artist, catalog }, 120_000);

export const getArtistStory = (name: string, catalog?: CatalogRef) =>
  post<ArtistData>("story", { type: "artist", title: name, catalog }, 120_000);

export const getLyricsAnalysis = (title: string, artist: string) =>
  post<{ segments: LyricsSegment[]; sources: Source[] }>("lyrics", { title, artist }, 120_000);

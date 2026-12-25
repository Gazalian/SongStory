// Real music catalogue lookups (Apple iTunes Search API + Deezer public API).
// These give exact, verifiable facts and links; the AI layer is only asked to
// write the story around them, never to invent them.

import type { CatalogFacts, CatalogRef, ListenLinks, SearchResult } from "../src/types.js";

const TIMEOUT_MS = 8000;

async function getJSON<T>(url: string): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ── normalisation helpers ───────────────────────────────────────────────

const norm = (s = "") =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/feat\.?.*$|ft\.?.*$/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Rough similarity 0..1 based on token overlap. */
function similarity(a: string, b: string): number {
  const ta = new Set(norm(a).split(" ").filter(Boolean));
  const tb = new Set(norm(b).split(" ").filter(Boolean));
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  ta.forEach((t) => tb.has(t) && hit++);
  return hit / Math.max(ta.size, tb.size);
}

const hiRes = (url?: string, size = 1000) =>
  url ? url.replace(/\/\d+x\d+bb\.(jpg|png)$/, `/${size}x${size}bb.$1`) : undefined;

export function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return "";
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Listening links. Apple Music / Deezer are exact when the catalogue matched. */
export function buildLinks(query: string, exact: Partial<ListenLinks> = {}): ListenLinks {
  const q = encodeURIComponent(query);
  return {
    spotify: `https://open.spotify.com/search/${q}`,
    appleMusic: exact.appleMusic || `https://music.apple.com/us/search?term=${q}`,
    youtubeMusic: `https://music.youtube.com/search?q=${q}`,
    deezer: exact.deezer || `https://www.deezer.com/search/${q}`,
    exactApple: Boolean(exact.appleMusic),
    exactDeezer: Boolean(exact.deezer),
  };
}

// ── raw API shapes (only the fields we read) ────────────────────────────

interface ItunesItem {
  wrapperType: "track" | "collection" | "artist";
  kind?: string;
  artistId?: number;
  collectionId?: number;
  trackId?: number;
  artistName: string;
  collectionName?: string;
  trackName?: string;
  artistLinkUrl?: string;
  collectionViewUrl?: string;
  trackViewUrl?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  trackCount?: number;
  trackNumber?: number;
  primaryGenreName?: string;
  copyright?: string;
  collectionType?: string;
}
interface ItunesResponse { resultCount: number; results: ItunesItem[] }

interface DeezerArtist { id: number; name: string; link: string; picture_xl?: string; picture_big?: string; nb_fan?: number; nb_album?: number }
interface DeezerTrack {
  id: number; title: string; link: string; duration: number; preview?: string; release_date?: string; bpm?: number; isrc?: string;
  artist: { id: number; name: string; picture_xl?: string };
  album: { id: number; title: string; cover_xl?: string; cover_big?: string };
  contributors?: { name: string; role?: string }[];
}
interface DeezerAlbum {
  id: number; title: string; link: string; cover_xl?: string; label?: string; release_date?: string; duration?: number; nb_tracks?: number;
  record_type?: string; genres?: { data: { name: string }[] };
  artist: { id: number; name: string; picture_xl?: string };
  tracks?: { data: { id: number; title: string; duration: number; link: string; preview?: string }[] };
}
interface DeezerList<T> { data?: T[] }

const itunes = (params: Record<string, string>) =>
  getJSON<ItunesResponse>(`https://itunes.apple.com/search?${new URLSearchParams({ media: "music", ...params })}`);
const itunesLookup = (params: Record<string, string>) =>
  getJSON<ItunesResponse>(`https://itunes.apple.com/lookup?${new URLSearchParams(params)}`);
const deezer = <T>(path: string) => getJSON<T>(`https://api.deezer.com/${path}`);

// ── search ──────────────────────────────────────────────────────────────

/** Catalogue-backed search: real songs, albums and artists with real artwork. */
export async function searchCatalog(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  const [songs, albums, artists, dzArtists] = await Promise.all([
    itunes({ term: q, entity: "song", limit: "8" }),
    itunes({ term: q, entity: "album", limit: "5" }),
    itunes({ term: q, entity: "musicArtist", limit: "3" }),
    deezer<DeezerList<DeezerArtist>>(`search/artist?limit=3&q=${encodeURIComponent(q)}`),
  ]);

  const results: (SearchResult & { score: number })[] = [];
  const seen = new Set<string>();
  const add = (r: SearchResult, score: number) => {
    const key = `${r.type}|${norm(r.title)}|${norm(r.subtitle)}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({ ...r, score });
  };

  // Artists: iTunes for identity, Deezer for the photo.
  const usedArtists = new Set<string>();
  for (const a of artists?.results ?? []) {
    const s = similarity(q, a.artistName);
    // Skip low matches and look-alike spellings of an artist already listed.
    if (s < 0.5 || usedArtists.has(norm(a.artistName))) continue;
    usedArtists.add(norm(a.artistName));
    const dz = dzArtists?.data?.find((d) => d.name.toLowerCase() === a.artistName.toLowerCase()) || dzArtists?.data?.find((d) => norm(d.name) === norm(a.artistName));
    add(
      {
        id: `artist-${a.artistId}`,
        type: "artist" as SearchResult["type"],
        title: a.artistName,
        subtitle: a.primaryGenreName ? `${a.primaryGenreName} · Artist` : "Artist",
        imageUrl: dz?.picture_xl || dz?.picture_big,
        catalog: { itunesId: a.artistId, deezerId: dz?.id },
      },
      s * 1.2 + (norm(q) === norm(a.artistName) ? 1 : 0)
    );
  }

  for (const t of songs?.results ?? []) {
    if (!t.trackName) continue;
    add(
      {
        id: `song-${t.trackId}`,
        type: "song" as SearchResult["type"],
        title: t.trackName,
        subtitle: t.artistName,
        context: [t.collectionName, t.releaseDate?.slice(0, 4)].filter(Boolean).join(" · "),
        imageUrl: hiRes(t.artworkUrl100, 600),
        catalog: { itunesId: t.trackId },
      },
      similarity(q, `${t.trackName} ${t.artistName}`)
    );
  }

  for (const c of albums?.results ?? []) {
    if (!c.collectionName) continue;
    add(
      {
        id: `album-${c.collectionId}`,
        type: "album" as SearchResult["type"],
        title: c.collectionName.replace(/ - (Single|EP)$/i, ""),
        subtitle: c.artistName,
        context: [c.collectionName.match(/ - (Single|EP)$/i)?.[1] || "Album", c.releaseDate?.slice(0, 4), c.trackCount ? `${c.trackCount} track${c.trackCount === 1 ? "" : "s"}` : ""]
          .filter(Boolean)
          .join(" · "),
        imageUrl: hiRes(c.artworkUrl100, 600),
        catalog: { itunesId: c.collectionId },
      },
      similarity(q, `${c.collectionName} ${c.artistName}`) - 0.05
    );
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ score: _score, ...r }) => r);
}

// ── resolvers used when building a story ────────────────────────────────

async function itunesById<T extends ItunesItem["wrapperType"]>(id: number | undefined, wrapper: T, extra: Record<string, string> = {}) {
  if (!id) return null;
  const res = await itunesLookup({ id: String(id), ...extra });
  return res?.results ?? null;
}

function bestMatch<T>(items: T[], score: (item: T) => number, min = 0.5): T | undefined {
  let best: T | undefined;
  let top = min;
  for (const it of items) {
    const s = score(it);
    if (s >= top) { top = s; best = it; }
  }
  return best;
}

export async function resolveSong(title: string, artist: string, ref?: CatalogRef): Promise<CatalogFacts> {
  const query = `${title} ${artist}`;
  const [byId, search, dz] = await Promise.all([
    itunesById(ref?.itunesId, "track"),
    ref?.itunesId ? Promise.resolve(null) : itunes({ term: query, entity: "song", limit: "10" }),
    deezer<DeezerList<DeezerTrack>>(`search?limit=5&q=${encodeURIComponent(`artist:"${artist}" track:"${title}"`)}`),
  ]);

  const pool = byId ?? search?.results ?? [];
  const it = bestMatch(pool.filter((x) => x.trackName), (x) => similarity(title, x.trackName!) * 0.6 + similarity(artist, x.artistName) * 0.4);
  const dzHit = bestMatch(dz?.data ?? [], (x) => similarity(title, x.title) * 0.6 + similarity(artist, x.artist.name) * 0.4);
  const dzTrack = dzHit ? await deezer<DeezerTrack>(`track/${dzHit.id}`) : null;
  const dzAlbum = dzTrack ? await deezer<DeezerAlbum>(`album/${dzTrack.album.id}`) : null;

  const albumName = it?.collectionName || dzTrack?.album.title || "";
  return {
    matched: Boolean(it || dzTrack),
    title: it?.trackName || dzTrack?.title || title,
    artist: it?.artistName || dzTrack?.artist.name || artist,
    imageUrl: hiRes(it?.artworkUrl100) || dzTrack?.album.cover_xl,
    artistImageUrl: dzTrack?.artist.picture_xl,
    previewUrl: it?.previewUrl || dzTrack?.preview,
    releaseDate: formatDate(it?.releaseDate || dzTrack?.release_date),
    year: (it?.releaseDate || dzTrack?.release_date || "").slice(0, 4),
    length: formatDuration(it?.trackTimeMillis || (dzTrack?.duration ? dzTrack.duration * 1000 : 0)),
    album: albumName.replace(/ - Single$/i, "") + (/ - Single$/i.test(albumName) ? " (Single)" : ""),
    label: dzAlbum?.label || "",
    genre: it?.primaryGenreName || dzAlbum?.genres?.data?.[0]?.name || "",
    bpm: dzTrack?.bpm ? Math.round(dzTrack.bpm) : undefined,
    isrc: dzTrack?.isrc,
    trackNumber: it?.trackNumber,
    links: buildLinks(query, { appleMusic: it?.trackViewUrl?.replace(/[?&]uo=\d+/, ""), deezer: dzTrack?.link }),
  };
}

export async function resolveAlbum(title: string, artist: string, ref?: CatalogRef): Promise<CatalogFacts> {
  const query = `${title} ${artist}`;
  const [byId, search, dz] = await Promise.all([
    itunesById(ref?.itunesId, "collection", { entity: "song" }),
    ref?.itunesId ? Promise.resolve(null) : itunes({ term: query, entity: "album", limit: "10" }),
    deezer<DeezerList<DeezerAlbum>>(`search/album?limit=5&q=${encodeURIComponent(`artist:"${artist}" album:"${title}"`)}`),
  ]);

  const collections = (byId ?? search?.results ?? []).filter((x) => x.wrapperType === "collection");
  const it = bestMatch(collections, (x) => similarity(title, x.collectionName || "") * 0.6 + similarity(artist, x.artistName) * 0.4);
  let tracks = (byId ?? []).filter((x) => x.wrapperType === "track");
  if (it && !tracks.length) {
    tracks = ((await itunesLookup({ id: String(it.collectionId), entity: "song" }))?.results ?? []).filter((x) => x.wrapperType === "track");
  }
  const dzHit = bestMatch(dz?.data ?? [], (x) => similarity(title, x.title) * 0.6 + similarity(artist, x.artist.name) * 0.4);
  const dzAlbum = dzHit ? await deezer<DeezerAlbum>(`album/${dzHit.id}`) : null;

  const tracklist = tracks.length
    ? tracks.sort((a, b) => (a.trackNumber ?? 0) - (b.trackNumber ?? 0)).map((t) => ({ title: t.trackName || "", length: formatDuration(t.trackTimeMillis) }))
    : (dzAlbum?.tracks?.data ?? []).map((t) => ({ title: t.title, length: formatDuration(t.duration * 1000) }));

  const totalMs = tracks.reduce((n, t) => n + (t.trackTimeMillis ?? 0), 0) || (dzAlbum?.duration ?? 0) * 1000;
  return {
    matched: Boolean(it || dzAlbum),
    title: (it?.collectionName || dzAlbum?.title || title).replace(/ - (Single|EP)$/i, ""),
    artist: it?.artistName || dzAlbum?.artist.name || artist,
    imageUrl: hiRes(it?.artworkUrl100) || dzAlbum?.cover_xl,
    artistImageUrl: dzAlbum?.artist.picture_xl,
    previewUrl: tracks.find((t) => t.previewUrl)?.previewUrl,
    releaseDate: formatDate(it?.releaseDate || dzAlbum?.release_date),
    year: (it?.releaseDate || dzAlbum?.release_date || "").slice(0, 4),
    length: formatDuration(totalMs),
    label: dzAlbum?.label || it?.copyright?.replace(/^[℗©]\s*\d{4}\s*/, "") || "",
    genre: it?.primaryGenreName || dzAlbum?.genres?.data?.[0]?.name || "",
    trackCount: it?.trackCount || dzAlbum?.nb_tracks,
    tracklist,
    links: buildLinks(`${title} ${artist}`, { appleMusic: it?.collectionViewUrl?.replace(/[?&]uo=\d+/, ""), deezer: dzAlbum?.link }),
  };
}

export async function resolveArtist(name: string, ref?: CatalogRef): Promise<CatalogFacts> {
  const [byId, search, dz] = await Promise.all([
    itunesById(ref?.itunesId, "artist"),
    ref?.itunesId ? Promise.resolve(null) : itunes({ term: name, entity: "musicArtist", limit: "5" }),
    ref?.deezerId ? deezer<DeezerArtist>(`artist/${ref.deezerId}`).then((a) => ({ data: a ? [a] : [] })) : deezer<DeezerList<DeezerArtist>>(`search/artist?limit=5&q=${encodeURIComponent(name)}`),
  ]);
  const it = bestMatch((byId ?? search?.results ?? []).filter((x) => x.wrapperType === "artist"), (x) => similarity(name, x.artistName));
  const dzArtist = bestMatch(dz?.data ?? [], (x) => similarity(name, x.name));
  const top = dzArtist ? await deezer<DeezerList<DeezerTrack>>(`artist/${dzArtist.id}/top?limit=6`) : null;

  return {
    matched: Boolean(it || dzArtist),
    title: it?.artistName || dzArtist?.name || name,
    artist: it?.artistName || dzArtist?.name || name,
    imageUrl: dzArtist?.picture_xl || dzArtist?.picture_big,
    genre: it?.primaryGenreName || "",
    fans: dzArtist?.nb_fan,
    albumCount: dzArtist?.nb_album,
    previewUrl: top?.data?.find((t) => t.preview)?.preview,
    topTracks: (top?.data ?? []).map((t) => ({ title: t.title, album: t.album.title, imageUrl: t.album.cover_big || t.album.cover_xl })),
    links: buildLinks(name, { appleMusic: it?.artistLinkUrl?.replace(/[?&]uo=\d+/, ""), deezer: dzArtist?.link }),
  };
}

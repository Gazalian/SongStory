// Story generation: catalogue facts (ground truth) + researched AI narrative.

import type { AlbumData, ArtistData, CatalogFacts, CatalogRef, LyricsSegment, SearchResult, SongData } from "../src/types.js";
import { EntityType } from "../src/types.js";
import { arr, generateJSON, obj, str } from "./ai.js";
import { resolveAlbum, resolveArtist, resolveSong, searchCatalog } from "./catalog.js";

const SYSTEM = `You are SongStory, a meticulous music journalist and archivist with deep expertise in global music and especially Nigerian and African music (Afrobeats, Fuji, Afro-fusion, Highlife, Alté, Amapiano).

ACCURACY RULES — these override everything else:
1. Research with web search before writing. Prefer primary and reputable sources: artist interviews, official artist/label channels, Billboard, Rolling Stone, Pitchfork, NPR, The Guardian, Genius verified annotations, Wikipedia (cross-checked), Pulse Nigeria, NotJustOk, The Native, OkayAfrica.
2. Every fact must be verifiable. If you cannot verify something, write an empty string "" (or an empty list) instead of guessing. Never invent writers, producers, dates, chart positions, awards, sales, quotes or anecdotes.
3. "VERIFIED CATALOGUE DATA" supplied in the prompt comes from Apple Music/Deezer and is authoritative. Do not contradict it.
4. Quotes attributed to an artist must be real and attributable; otherwise leave them empty.
5. Lyrics are copyrighted: quote at most two short lines per excerpt, never full verses.
6. Write in clear, warm, magazine-quality English. Long-form fields must be 2–3 well-structured paragraphs separated by a blank line ("\\n\\n"). Short fields are a single sentence.
7. Do not include citation markers, footnote numbers or URLs inside the text.`;

const catalogBlock = (f: CatalogFacts, fields: Array<[string, unknown]>) => {
  if (!f.matched) return "No catalogue record was found — rely on careful web research and leave unknown facts empty.";
  const lines = fields.filter(([, v]) => v !== undefined && v !== "" && v !== null).map(([k, v]) => `- ${k}: ${v}`);
  return `VERIFIED CATALOGUE DATA (authoritative):\n${lines.join("\n")}`;
};

const nonEmpty = (...vals: Array<string | undefined>) => vals.find((v) => v && v.trim() && !/^(unknown|n\/a|none)$/i.test(v.trim())) || "";

// ── Search ──────────────────────────────────────────────────────────────

export async function search(query: string): Promise<SearchResult[]> {
  const results = await searchCatalog(query);
  if (results.length) return results;

  // Nothing in the catalogues (typo, very new, very local) — ask the AI to identify it.
  const { data } = await generateJSON<{ results: Array<{ type: string; title: string; subtitle: string; context: string }> }>({
    name: "music_search",
    system: SYSTEM,
    prompt: `A user searched SongStory for: "${query}".
Identify up to 5 real songs, albums or artists they most likely mean (correct spelling mistakes). Use web search to confirm each one exists.
For songs and albums "subtitle" is the primary artist; for artists it is a short descriptor such as "Nigerian Afrobeats singer". "context" is a short note like "Album · 2022". "type" is exactly "song", "album" or "artist".`,
    schema: obj({ results: arr(obj({ type: str(), title: str(), subtitle: str(), context: str() })) }),
  });

  return (data.results || [])
    .filter((r) => r.title && ["song", "album", "artist"].includes(r.type))
    .slice(0, 5)
    .map((r, i) => ({ id: `ai-${r.type}-${i}-${Date.now()}`, type: r.type as EntityType, title: r.title, subtitle: r.subtitle, context: r.context }));
}

// ── Song ────────────────────────────────────────────────────────────────

const songSchema = obj({
  year: str(), genre: str(),
  quickFacts: obj({ releaseDate: str(), writers: str("Credited songwriters, comma separated"), producers: str("Credited producers, comma separated"), length: str(), album: str(), label: str() }),
  hook: str("One striking, verified fact about the song in one sentence"),
  backstory: str("How and why the song was made — 2-3 paragraphs"),
  meaningAndThemes: str("What the song is about — 2-3 paragraphs"),
  lyricsMoments: arr(obj({ line: str("A short lyric quote, max two lines"), explanation: str() })),
  recordingNotes: str("Production, studio, instrumentation details — 1-2 paragraphs"),
  artistCommentary: str("A real quote from the artist about the song, or empty"),
  artistCommentarySource: str("Where/when the quote was said, e.g. 'Apple Music interview, 2023', or empty"),
  culturalImpact: str("Charts, certifications, awards, influence — 1-2 paragraphs"),
  versions: arr(obj({ artist: str(), year: str(), type: str("remix, cover, live, acoustic…") })),
  trivia: arr(str()),
  relatedSongs: arr(obj({ title: str(), artist: str() })),
  mood: str("Two or three words"),
});

export async function songStory(title: string, artist: string, ref?: CatalogRef): Promise<SongData> {
  const facts = await resolveSong(title, artist, ref);
  const t = facts.title, a = facts.artist;
  const { data, sources, provider } = await generateJSON<Omit<SongData, "title" | "artist">>({
    name: "song_story",
    system: SYSTEM,
    prompt: `Write the SongStory profile for the song "${t}" by ${a}.

${catalogBlock(facts, [["Title", t], ["Artist", a], ["Release date", facts.releaseDate], ["Album/release", facts.album], ["Track number", facts.trackNumber], ["Length", facts.length], ["Label", facts.label], ["Genre", facts.genre], ["BPM", facts.bpm], ["ISRC", facts.isrc]])}

Give 3 lyric moments, up to 3 notable versions/remixes (only real ones), 3–5 trivia facts and 3 related songs by other artists in a similar lane.`,
    schema: songSchema,
  });

  const qf = data.quickFacts || ({} as NonNullable<SongData["quickFacts"]>);
  return {
    ...data,
    title: t,
    artist: a,
    year: facts.year || data.year || "",
    genre: nonEmpty(data.genre, facts.genre),
    quickFacts: {
      releaseDate: nonEmpty(facts.releaseDate, qf.releaseDate),
      writers: nonEmpty(qf.writers),
      producers: nonEmpty(qf.producers),
      length: nonEmpty(facts.length, qf.length),
      album: nonEmpty(facts.album, qf.album),
      label: nonEmpty(facts.label, qf.label),
      bpm: facts.bpm ? String(facts.bpm) : "",
    },
    lyricsMoments: data.lyricsMoments || [],
    versions: data.versions || [],
    trivia: data.trivia || [],
    relatedSongs: data.relatedSongs || [],
    imageUrl: facts.imageUrl,
    previewUrl: facts.previewUrl,
    links: facts.links,
    sources,
    generatedBy: provider,
    verified: facts.matched,
  };
}

// ── Album ───────────────────────────────────────────────────────────────

const albumSchema = obj({
  year: str(), genre: str(),
  snapshot: obj({ releaseDate: str(), label: str(), producer: str("Main/executive producers"), length: str() }),
  artistIntent: str("The artist's vision for the record — 2-3 paragraphs"),
  tracklist: arr(obj({ track: str("Exact track title"), description: str("One or two sentences about the track") })),
  coverArtStory: str(), recordingTimeline: str("1-2 paragraphs"), themesAndConcepts: str("1-2 paragraphs"),
  reception: obj({ then: str(), now: str() }),
  tourEra: str(), collaborators: str("Featured artists and key producers"), culturalImpact: str("1-2 paragraphs"), hiddenDetails: str(),
});

export async function albumStory(title: string, artist: string, ref?: CatalogRef): Promise<AlbumData> {
  const facts = await resolveAlbum(title, artist, ref);
  const t = facts.title, a = facts.artist;
  const official = facts.tracklist?.map((x, i) => `${i + 1}. ${x.title} (${x.length})`).join("\n");
  const { data, sources, provider } = await generateJSON<Omit<AlbumData, "title" | "artist">>({
    name: "album_story",
    system: SYSTEM,
    prompt: `Write the SongStory profile for the album "${t}" by ${a}.

${catalogBlock(facts, [["Title", t], ["Artist", a], ["Release date", facts.releaseDate], ["Label", facts.label], ["Genre", facts.genre], ["Total length", facts.length], ["Track count", facts.trackCount]])}
${official ? `\nOFFICIAL TRACKLIST (use these exact titles, in this order, one entry per track):\n${official}` : ""}`,
    schema: albumSchema,
  });

  // Align AI descriptions to the official tracklist by position/title.
  const aiTracks = data.tracklist || [];
  const tracklist = facts.tracklist?.length
    ? facts.tracklist.map((tr, i) => {
        const match = aiTracks.find((x) => x.track.toLowerCase().replace(/\W/g, "") === tr.title.toLowerCase().replace(/\W/g, "")) || aiTracks[i];
        return { track: tr.title, length: tr.length, description: match?.description || "" };
      })
    : aiTracks;

  const snap = data.snapshot || ({} as NonNullable<AlbumData["snapshot"]>);
  return {
    ...data,
    title: t,
    artist: a,
    year: facts.year || data.year || "",
    genre: nonEmpty(data.genre, facts.genre),
    snapshot: {
      releaseDate: nonEmpty(facts.releaseDate, snap.releaseDate),
      label: nonEmpty(facts.label, snap.label),
      producer: nonEmpty(snap.producer),
      length: nonEmpty(facts.length, snap.length),
      trackCount: facts.trackCount ? String(facts.trackCount) : String(tracklist.length || ""),
    },
    tracklist,
    reception: data.reception || { then: "", now: "" },
    imageUrl: facts.imageUrl,
    previewUrl: facts.previewUrl,
    links: facts.links,
    sources,
    generatedBy: provider,
    verified: facts.matched,
  };
}

// ── Artist ──────────────────────────────────────────────────────────────

const artistSchema = obj({
  yearsActive: str("e.g. 2018–present"), origin: str("City, Country"), genre: str(),
  bio: str("One-sentence introduction"),
  earlyLife: str("2-3 paragraphs"),
  careerJourney: arr(obj({ era: str("Short era title"), years: str("e.g. 2019–2021"), description: str() })),
  musicalStyle: str("1-2 paragraphs"),
  discographyHighlights: arr(obj({ title: str(), year: str(), type: { type: "string", enum: ["album", "song"] } })),
  awards: str(), collaborations: str(), liveMoments: str(),
  quotes: arr(str("Real, attributable quote")), trivia: arr(str()), relatedArtists: arr(str()),
  socials: obj({ instagram: str("Full URL or empty"), twitter: str("Full URL or empty"), youtube: str("Full URL or empty"), tiktok: str("Full URL or empty"), website: str("Full URL or empty") }),
  visualStyle: str(),
});

const asUrl = (v?: string) => (v && /^https:\/\/[^\s]+\.[^\s]+/.test(v) ? v : undefined);

export async function artistStory(name: string, ref?: CatalogRef): Promise<ArtistData> {
  const facts = await resolveArtist(name, ref);
  const n = facts.artist;
  const { data, sources, provider } = await generateJSON<Omit<ArtistData, "name">>({
    name: "artist_story",
    system: SYSTEM,
    prompt: `Write the SongStory profile for the artist ${n}.

${catalogBlock(facts, [["Name", n], ["Primary genre", facts.genre], ["Deezer fans", facts.fans], ["Current top tracks", facts.topTracks?.map((x) => x.title).join(", ")]])}

Career journey: 3–5 chronological eras. Discography highlights: 4–6 essential releases with exact years. Socials: only official, verified profile URLs.`,
    schema: artistSchema,
  });

  const s = data.socials || {};
  return {
    ...data,
    name: n,
    genre: nonEmpty(data.genre, facts.genre),
    careerJourney: data.careerJourney || [],
    discographyHighlights: data.discographyHighlights || [],
    quotes: data.quotes || [],
    trivia: data.trivia || [],
    relatedArtists: data.relatedArtists || [],
    socials: { instagram: asUrl(s.instagram), twitter: asUrl(s.twitter), youtube: asUrl(s.youtube), tiktok: asUrl(s.tiktok), website: asUrl(s.website) },
    fans: facts.fans,
    topTracks: facts.topTracks,
    imageUrl: facts.imageUrl,
    previewUrl: facts.previewUrl,
    links: facts.links,
    sources,
    generatedBy: provider,
    verified: facts.matched,
  };
}

// ── Lyrics breakdown ────────────────────────────────────────────────────

export async function lyricsBreakdown(title: string, artist: string): Promise<{ segments: LyricsSegment[]; sources: SongData["sources"] }> {
  const { data, sources } = await generateJSON<{ segments: LyricsSegment[] }>({
    name: "lyrics_breakdown",
    system: SYSTEM,
    prompt: `Give a section-by-section interpretation of "${title}" by ${artist}, in song order (Intro, Verse 1, Chorus, Verse 2, Bridge, Outro… as they actually occur; skip repeated choruses).
For each section: "section" is its name, "text" is a SHORT excerpt of at most two lines (do not reproduce full lyrics), and "analysis" is 2–4 sentences explaining meaning, wordplay, slang or Yoruba/Pidgin/other-language phrases, and how it connects to the artist's life. Base interpretations on the artist's own explanations where they exist.`,
    schema: obj({ segments: arr(obj({ section: str(), text: str(), analysis: str() })) }),
  });
  return { segments: (data.segments || []).filter((s) => s.section && s.analysis), sources };
}


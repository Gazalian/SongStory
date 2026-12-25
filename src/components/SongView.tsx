import React, { useMemo, useState } from "react";
import { AlertCircle, ArrowUpRight, Disc3, Loader2, Music, Sparkles } from "lucide-react";
import type { LyricsSegment, SongData, Source } from "../types";
import { getLyricsAnalysis } from "../services/api";
import { ListenPanel } from "./ListenPanel";
import { Artwork, FactGrid, HeroBackdrop, Prose, Pullquote, Reveal, Section, SourceList, StoryBar, hasText } from "./ui";

interface SongViewProps {
  data: SongData;
  onBack: () => void;
  onArtistClick: (artist: string) => void;
  onSongClick: (title: string, artist: string) => void;
}

const SongView: React.FC<SongViewProps> = ({ data, onBack, onArtistClick, onSongClick }) => {
  const [lyrics, setLyrics] = useState<LyricsSegment[] | null>(null);
  const [lyricsSources, setLyricsSources] = useState<Source[]>([]);
  const [lyricsState, setLyricsState] = useState<"idle" | "loading" | "error">("idle");

  const qf = data.quickFacts;
  const moments = (data.lyricsMoments || []).filter((m) => m.line);
  const versions = (data.versions || []).filter((v) => v.artist);
  const related = (data.relatedSongs || []).filter((s) => s.title);
  const trivia = (data.trivia || []).filter(Boolean);

  const nav = useMemo(
    () =>
      [
        { id: "overview", label: "Overview", show: true },
        { id: "story", label: "Story", show: hasText(data.backstory) },
        { id: "meaning", label: "Meaning", show: hasText(data.meaningAndThemes) },
        { id: "lyrics", label: "Lyrics", show: true },
        { id: "studio", label: "Studio", show: hasText(data.recordingNotes, data.artistCommentary) },
        { id: "impact", label: "Impact", show: hasText(data.culturalImpact) || versions.length > 0 || related.length > 0 },
      ].filter((n) => n.show),
    [data, versions.length, related.length]
  );

  const loadLyrics = async () => {
    setLyricsState("loading");
    try {
      const res = await getLyricsAnalysis(data.title, data.artist);
      if (!res.segments?.length) throw new Error("empty");
      setLyrics(res.segments);
      setLyricsSources(res.sources || []);
      setLyricsState("idle");
    } catch {
      setLyricsState("error");
    }
  };

  const allSources = useMemo(() => {
    const seen = new Set<string>();
    return [...(data.sources || []), ...lyricsSources].filter((s) => !seen.has(s.url) && seen.add(s.url));
  }, [data.sources, lyricsSources]);

  let n = 0;
  return (
    <article className="pb-10">
      <StoryBar title={`${data.title} — ${data.artist}`} items={nav} onBack={onBack} />

      {/* Hero */}
      <header id="overview" className="relative grain scroll-mt-28">
        <HeroBackdrop src={data.imageUrl} />
        <div className="relative mx-auto grid max-w-6xl items-end gap-8 px-5 pb-10 pt-10 md:grid-cols-[300px_minmax(0,1fr)] md:gap-12 md:px-8 md:pt-16 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="animate-fade-up mx-auto w-full max-w-[300px] md:max-w-none">
            <Artwork src={data.imageUrl} alt={`${data.title} cover art`} className="aspect-square w-full shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]" icon={<Music size={64} />} />
          </div>
          <div className="animate-fade-up min-w-0 [animation-delay:120ms]">
            <p className="eyebrow mb-4">
              Song{data.year ? ` · ${data.year}` : ""}
              {qf?.album ? ` · ${qf.album}` : ""}
            </p>
            <h1 className="text-balance text-5xl font-extrabold leading-[0.95] tracking-[-0.03em] md:text-7xl">{data.title}</h1>
            <button
              onClick={() => onArtistClick(data.artist)}
              className="group mt-3 inline-flex items-center gap-1 font-serif text-2xl italic text-paper/80 transition hover:text-accent md:text-3xl"
            >
              by {data.artist}
              <ArrowUpRight size={20} className="opacity-0 transition group-hover:opacity-100" />
            </button>
            <div className="mt-5 flex flex-wrap gap-2">
              {data.genre && <span className="chip">{data.genre}</span>}
              {data.mood && <span className="chip">{data.mood}</span>}
            </div>
            <div className="mt-7">
              <ListenPanel links={data.links} previewUrl={data.previewUrl} label={data.title} />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-16 px-5 md:space-y-20 md:px-8">
        <Reveal>
          <FactGrid
            facts={[
              ["Released", qf?.releaseDate],
              ["Album", qf?.album],
              ["Length", qf?.length],
              ["Label", qf?.label],
              ["Written by", qf?.writers],
              ["Produced by", qf?.producers],
            ]}
          />
        </Reveal>

        {hasText(data.hook) && (
          <Reveal>
            <div className="max-w-4xl border-l-2 border-accent pl-6 md:pl-8">
              <p className="eyebrow mb-3">Key fact</p>
              <p className="text-balance font-serif text-3xl leading-[1.15] text-paper md:text-5xl">{data.hook}</p>
            </div>
          </Reveal>
        )}

        {hasText(data.backstory) && (
          <Section id="story" index={++n} eyebrow="Origin story" title="How it came to be">
            <Prose text={data.backstory} />
          </Section>
        )}

        {hasText(data.meaningAndThemes) && (
          <Section id="meaning" index={++n} eyebrow="Meaning & themes" title="What it's really about">
            <Prose text={data.meaningAndThemes} />
          </Section>
        )}

        <Section id="lyrics" index={++n} eyebrow="Lyrics deep dive" title="Lines that matter">
          {moments.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              {moments.map((m, i) => (
                <Reveal key={i} delay={i * 80} className="h-full">
                  <figure className="card flex h-full flex-col p-6">
                    <blockquote className="font-serif text-2xl italic leading-snug text-paper">“{m.line.replace(/^["“]|["”]$/g, "")}”</blockquote>
                    <figcaption className="mt-4 text-[15px] leading-relaxed text-paper/65">{m.explanation}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          )}

          {!lyrics && (
            <div className="mt-6">
              {lyricsState === "error" ? (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-400/20 bg-red-500/[0.06] p-4 text-sm text-red-200">
                  <AlertCircle size={18} /> Couldn't build the breakdown right now.
                  <button onClick={loadLyrics} className="font-bold underline underline-offset-4">Try again</button>
                </div>
              ) : (
                <button
                  onClick={loadLyrics}
                  disabled={lyricsState === "loading"}
                  className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-accent/40 hover:bg-white/[0.05] disabled:cursor-wait"
                >
                  <span className="flex items-center gap-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-ink">
                      {lyricsState === "loading" ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                    </span>
                    <span>
                      <span className="block font-bold">{lyricsState === "loading" ? "Reading between the lines…" : "Section-by-section breakdown"}</span>
                      <span className="block text-sm text-paper/50">Verse, chorus and bridge — what each part means</span>
                    </span>
                  </span>
                  <ArrowUpRight size={20} className="text-paper/40 transition group-hover:text-accent" />
                </button>
              )}
            </div>
          )}

          {lyrics && (
            <ol className="mt-8">
              {lyrics.map((seg, i) => (
                <li key={i} className="grid gap-4 border-t border-white/[0.07] py-7 md:grid-cols-12 md:gap-10 animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="md:col-span-5">
                    <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">{seg.section}</p>
                    {seg.text && <p className="whitespace-pre-line font-serif text-xl italic leading-snug text-paper md:text-2xl">“{seg.text.replace(/^["“]|["”]$/g, "")}”</p>}
                  </div>
                  <p className="text-[16px] leading-[1.75] text-paper/70 md:col-span-7 md:text-[17px]">{seg.analysis}</p>
                </li>
              ))}
            </ol>
          )}
        </Section>

        {hasText(data.recordingNotes, data.artistCommentary) && (
          <Section id="studio" index={++n} eyebrow="In the studio" title="Making the record">
            <div className="space-y-10">
              <Prose text={data.recordingNotes} />
              {hasText(data.artistCommentary) && <Pullquote quote={data.artistCommentary} cite={[data.artist, data.artistCommentarySource].filter(Boolean).join(", ")} />}
            </div>
          </Section>
        )}

        {(hasText(data.culturalImpact) || versions.length > 0 || related.length > 0) && (
          <Section id="impact" index={++n} eyebrow="Cultural impact" title="Why it lasted">
            <Prose text={data.culturalImpact} />
            {(versions.length > 0 || related.length > 0) && (
              <div className="mt-10 grid gap-4 md:grid-cols-2">
                {versions.length > 0 && (
                  <div className="card p-6">
                    <p className="eyebrow mb-4">Versions & remixes</p>
                    <ul className="divide-y divide-white/[0.06]">
                      {versions.slice(0, 4).map((v, i) => (
                        <li key={i} className="flex items-center justify-between gap-4 py-3">
                          <button onClick={() => onSongClick(data.title, v.artist)} className="truncate text-left font-semibold transition hover:text-accent">{v.artist}</button>
                          <span className="shrink-0 font-mono text-[11px] uppercase text-paper/45">{[v.type, v.year].filter(Boolean).join(" · ")}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {related.length > 0 && (
                  <div className="card p-6">
                    <p className="eyebrow mb-4">If you like this</p>
                    <ul className="divide-y divide-white/[0.06]">
                      {related.slice(0, 4).map((s, i) => (
                        <li key={i}>
                          <button onClick={() => onSongClick(s.title, s.artist)} className="group flex w-full items-center gap-3 py-3 text-left">
                            <Disc3 size={18} className="shrink-0 text-paper/35 transition group-hover:text-accent" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold transition group-hover:text-accent">{s.title}</span>
                              <span className="block truncate text-sm text-paper/50">{s.artist}</span>
                            </span>
                            <ArrowUpRight size={16} className="text-paper/30 transition group-hover:text-accent" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Section>
        )}

        {trivia.length > 0 && (
          <Section index={++n} eyebrow="Did you know">
            <ol className="grid gap-4 md:grid-cols-2">
              {trivia.map((t, i) => (
                <li key={i} className="card flex gap-4 p-5">
                  <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[15px] leading-relaxed text-paper/75">{t}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        <SourceList sources={allSources} generatedBy={data.generatedBy} verified={data.verified} />
      </div>
    </article>
  );
};

export default SongView;

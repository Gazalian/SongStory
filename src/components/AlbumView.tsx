import React, { useMemo } from "react";
import { ArrowUpRight, Disc3 } from "lucide-react";
import type { AlbumData } from "../types";
import { ListenPanel } from "./ListenPanel";
import { Artwork, FactGrid, HeroBackdrop, Prose, Reveal, Section, SourceList, StoryBar, hasText } from "./ui";

interface AlbumViewProps {
  data: AlbumData;
  onBack: () => void;
  onArtistClick: (artist: string) => void;
  onSongClick: (title: string, artist: string) => void;
}

const AlbumView: React.FC<AlbumViewProps> = ({ data, onBack, onArtistClick, onSongClick }) => {
  const tracks = (data.tracklist || []).filter((t) => t.track);
  const reception = data.reception || { then: "", now: "" };
  const snap = data.snapshot;

  const nav = useMemo(
    () =>
      [
        { id: "overview", label: "Overview", show: true },
        { id: "vision", label: "Vision", show: hasText(data.artistIntent, data.themesAndConcepts) },
        { id: "tracks", label: "Tracks", show: tracks.length > 0 },
        { id: "making", label: "Making", show: hasText(data.recordingTimeline, data.coverArtStory) },
        { id: "reception", label: "Reception", show: hasText(reception.then, reception.now, data.culturalImpact) },
      ].filter((x) => x.show),
    [data, tracks.length, reception.then, reception.now]
  );

  let n = 0;
  return (
    <article className="pb-10">
      <StoryBar title={`${data.title} — ${data.artist}`} items={nav} onBack={onBack} />

      <header id="overview" className="relative grain scroll-mt-28">
        <HeroBackdrop src={data.imageUrl} />
        <div className="relative mx-auto grid max-w-6xl items-end gap-8 px-5 pb-10 pt-10 md:grid-cols-[300px_minmax(0,1fr)] md:gap-12 md:px-8 md:pt-16 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="animate-fade-up relative mx-auto w-full max-w-[300px] md:max-w-none">
            {/* Vinyl peeking out of the sleeve */}
            <div className="absolute inset-y-[4%] right-0 aspect-square translate-x-[14%] rounded-full bg-[repeating-radial-gradient(circle,#111_0_2px,#1b1b1b_2px_4px)] shadow-2xl" aria-hidden>
              <div className="absolute inset-[34%] rounded-full bg-accent/90" />
              <div className="absolute inset-[48%] rounded-full bg-ink" />
            </div>
            <Artwork src={data.imageUrl} alt={`${data.title} cover art`} rounded="rounded-xl" className="relative aspect-square w-full shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]" icon={<Disc3 size={64} />} />
          </div>
          <div className="animate-fade-up min-w-0 [animation-delay:120ms]">
            <p className="eyebrow mb-4">
              Album{data.year ? ` · ${data.year}` : ""}
              {snap?.trackCount ? ` · ${snap.trackCount} tracks` : ""}
            </p>
            <h1 className="text-balance text-5xl font-extrabold leading-[0.95] tracking-[-0.03em] md:text-7xl">{data.title}</h1>
            <button onClick={() => onArtistClick(data.artist)} className="group mt-3 inline-flex items-center gap-1 font-serif text-2xl italic text-paper/80 transition hover:text-accent md:text-3xl">
              by {data.artist}
              <ArrowUpRight size={20} className="opacity-0 transition group-hover:opacity-100" />
            </button>
            {data.genre && (
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="chip">{data.genre}</span>
              </div>
            )}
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
              ["Released", snap?.releaseDate],
              ["Label", snap?.label],
              ["Runtime", snap?.length],
              ["Tracks", snap?.trackCount],
              ["Producers", snap?.producer],
              ["Genre", data.genre],
            ]}
          />
        </Reveal>

        {hasText(data.artistIntent, data.themesAndConcepts) && (
          <Section id="vision" index={++n} eyebrow="The vision" title="What the artist set out to make">
            <Prose text={data.artistIntent} />
            {hasText(data.themesAndConcepts) && (
              <div className="mt-10">
                <p className="eyebrow mb-4">Themes & concepts</p>
                <Prose text={data.themesAndConcepts} />
              </div>
            )}
          </Section>
        )}

        {tracks.length > 0 && (
          <Section id="tracks" index={++n} eyebrow="Track by track" title="The tracklist">
            <ol className="overflow-hidden rounded-2xl border border-white/[0.07]">
              {tracks.map((t, i) => (
                <li key={i} className="border-b border-white/[0.06] last:border-0">
                  <button onClick={() => onSongClick(t.track, data.artist)} className="group grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-x-4 px-4 py-4 text-left transition hover:bg-white/[0.03] md:px-6">
                    <span className="pt-0.5 font-mono text-sm text-paper/35 group-hover:text-accent">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">
                      <span className="block font-bold transition group-hover:text-accent">{t.track}</span>
                      {t.description && <span className="mt-1 block text-sm leading-relaxed text-paper/55">{t.description}</span>}
                    </span>
                    <span className="flex items-center gap-3 pt-0.5">
                      {t.length && <span className="font-mono text-xs text-paper/40">{t.length}</span>}
                      <ArrowUpRight size={16} className="text-paper/25 transition group-hover:text-accent" />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {hasText(data.recordingTimeline, data.coverArtStory, data.collaborators, data.tourEra) && (
          <Section id="making" index={++n} eyebrow="The making" title="Studio, sleeve & collaborators">
            <Prose text={data.recordingTimeline} />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                ["Cover art", data.coverArtStory],
                ["Collaborators", data.collaborators],
                ["Tour & era", data.tourEra],
              ]
                .filter(([, v]) => hasText(v))
                .map(([label, v]) => (
                  <div key={label} className="card p-6">
                    <p className="eyebrow mb-3">{label}</p>
                    <p className="text-[15px] leading-relaxed text-paper/75">{v}</p>
                  </div>
                ))}
            </div>
          </Section>
        )}

        {hasText(reception.then, reception.now, data.culturalImpact) && (
          <Section id="reception" index={++n} eyebrow="Reception & legacy" title="How it landed — and how it aged">
            {hasText(reception.then, reception.now) && (
              <div className="mb-10 grid gap-4 md:grid-cols-2">
                {[["On release", reception.then], ["Today", reception.now]]
                  .filter(([, v]) => hasText(v))
                  .map(([label, v]) => (
                    <div key={label} className="card p-6">
                      <p className="eyebrow mb-3">{label}</p>
                      <p className="text-[15px] leading-relaxed text-paper/75">{v}</p>
                    </div>
                  ))}
              </div>
            )}
            <Prose text={data.culturalImpact} />
          </Section>
        )}

        {hasText(data.hiddenDetails) && (
          <Section index={++n} eyebrow="Hidden details">
            <Prose text={data.hiddenDetails} />
          </Section>
        )}

        <SourceList sources={data.sources} generatedBy={data.generatedBy} verified={data.verified} />
      </div>
    </article>
  );
};

export default AlbumView;

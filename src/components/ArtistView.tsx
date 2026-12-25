import React, { useMemo } from "react";
import { ArrowUpRight, Disc3, Globe, Instagram, Music2, Twitter, User, Youtube } from "lucide-react";
import type { ArtistData } from "../types";
import { ListenPanel } from "./ListenPanel";
import { Artwork, FactGrid, HeroBackdrop, Prose, Pullquote, Reveal, Section, SourceList, StoryBar, hasText } from "./ui";

interface ArtistViewProps {
  data: ArtistData;
  onBack: () => void;
  onSongClick: (title: string, artist: string) => void;
}

const TikTokIcon = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size} aria-hidden>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.65-1.58-1.02v5.74c-.05 1.93-.36 3.89-1.38 5.59-1.04 1.73-2.67 3.06-4.59 3.86-2.58 1.08-5.61.9-8.08-.66-2.07-1.3-3.46-3.48-3.79-5.93-.33-2.45.65-4.89 2.59-6.49 1.57-1.3 3.65-1.92 5.68-1.74v4.13c-.87-.16-1.79.02-2.52.56-.73.54-1.16 1.44-1.15 2.33.01.9.45 1.79 1.2 2.3.74.52 1.69.66 2.55.39.86-.27 1.57-.93 1.83-1.79.26-.86.26-1.79.26-2.73V.02h3.29z" />
  </svg>
);

const fmtFans = (n?: number) => (n ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n) : "");

const ArtistView: React.FC<ArtistViewProps> = ({ data, onBack, onSongClick }) => {
  const name = data.name || "Artist";
  const eras = (data.careerJourney || []).filter((e) => e.era);
  const disco = (data.discographyHighlights || []).filter((d) => d.title);
  const top = (data.topTracks || []).filter((t) => t.title);
  const trivia = (data.trivia || []).filter(Boolean);
  const quotes = (data.quotes || []).filter(Boolean);
  const s = data.socials || {};
  const socials = [
    { href: s.instagram, label: "Instagram", icon: <Instagram size={16} /> },
    { href: s.twitter, label: "X / Twitter", icon: <Twitter size={16} /> },
    { href: s.youtube, label: "YouTube", icon: <Youtube size={16} /> },
    { href: s.tiktok, label: "TikTok", icon: <TikTokIcon /> },
    { href: s.website, label: "Website", icon: <Globe size={16} /> },
  ].filter((x) => x.href);

  const nav = useMemo(
    () =>
      [
        { id: "overview", label: "Overview", show: true },
        { id: "story", label: "Story", show: hasText(data.earlyLife) },
        { id: "career", label: "Journey", show: eras.length > 0 },
        { id: "sound", label: "Sound", show: hasText(data.musicalStyle) },
        { id: "music", label: "Music", show: disco.length > 0 || top.length > 0 },
      ].filter((x) => x.show),
    [data, eras.length, disco.length, top.length]
  );

  let n = 0;
  return (
    <article className="pb-10">
      <StoryBar title={name} items={nav} onBack={onBack} />

      <header id="overview" className="relative grain scroll-mt-28">
        <HeroBackdrop src={data.imageUrl} />
        <div className="relative mx-auto grid max-w-6xl items-end gap-8 px-5 pb-10 pt-10 md:grid-cols-[300px_minmax(0,1fr)] md:gap-12 md:px-8 md:pt-16 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="animate-fade-up mx-auto w-full max-w-[300px] md:max-w-none">
            <Artwork src={data.imageUrl} alt={name} rounded="rounded-[28px]" className="aspect-[4/5] w-full shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]" icon={<User size={64} />} />
          </div>
          <div className="animate-fade-up min-w-0 [animation-delay:120ms]">
            <p className="eyebrow mb-4">Artist{data.origin ? ` · ${data.origin}` : ""}</p>
            <h1 className="text-balance text-5xl font-extrabold uppercase leading-[0.92] tracking-[-0.03em] md:text-7xl lg:text-8xl">{name}</h1>
            {hasText(data.bio) && <p className="mt-5 max-w-2xl font-serif text-2xl italic leading-snug text-paper/80 md:text-3xl">{data.bio}</p>}
            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socials.map((x) => (
                  <a key={x.label} href={x.href} target="_blank" rel="noreferrer" aria-label={x.label} title={x.label} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-paper/70 transition hover:border-accent/50 hover:text-accent">
                    {x.icon}
                  </a>
                ))}
              </div>
            )}
            <div className="mt-7">
              <ListenPanel links={data.links} previewUrl={data.previewUrl} label={`${name} top track`} />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-16 px-5 md:space-y-20 md:px-8">
        <Reveal>
          <FactGrid
            facts={[
              ["Origin", data.origin],
              ["Active", data.yearsActive],
              ["Genre", data.genre],
              ["Deezer fans", fmtFans(data.fans)],
              ["Awards", data.awards && data.awards.length < 60 ? data.awards : ""],
            ]}
          />
        </Reveal>

        {hasText(data.earlyLife) && (
          <Section id="story" index={++n} eyebrow="Early life" title="Where it started">
            <Prose text={data.earlyLife} />
          </Section>
        )}

        {eras.length > 0 && (
          <Section id="career" index={++n} eyebrow="Career journey" title="The road so far">
            <ol className="relative">
              {eras.map((e, i) => (
                <li key={i} className="grid gap-2 border-t border-white/[0.07] py-6 md:grid-cols-12 md:gap-10">
                  <div className="md:col-span-4">
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">{e.years || `Chapter ${i + 1}`}</p>
                    <h3 className="mt-2 text-xl font-bold leading-tight">{e.era}</h3>
                  </div>
                  <p className="text-[16px] leading-[1.75] text-paper/70 md:col-span-8 md:text-[17px]">{e.description}</p>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {hasText(data.musicalStyle) && (
          <Section id="sound" index={++n} eyebrow="Musical DNA" title="The sound">
            <Prose text={data.musicalStyle} />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                ["Awards", data.awards],
                ["Collaborations", data.collaborations],
                ["Live moments", data.liveMoments],
              ]
                .filter(([, v]) => hasText(v))
                .map(([label, v]) => (
                  <div key={label} className="card p-6">
                    <p className="eyebrow mb-3">{label}</p>
                    <p className="text-[15px] leading-relaxed text-paper/75">{v}</p>
                  </div>
                ))}
            </div>
            {quotes[0] && (
              <div className="mt-12">
                <Pullquote quote={quotes[0]} cite={name} />
              </div>
            )}
          </Section>
        )}

        {(disco.length > 0 || top.length > 0) && (
          <Section id="music" index={++n} eyebrow="Essential listening" title="Start here">
            {top.length > 0 && (
              <>
                <p className="eyebrow mb-4">Most played right now</p>
                <div className="no-scrollbar -mx-5 mb-10 flex snap-x gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
                  {top.map((t, i) => (
                    <button key={i} onClick={() => onSongClick(t.title, name)} className="group w-36 shrink-0 snap-start text-left md:w-auto">
                      <Artwork src={t.imageUrl} alt={t.album} rounded="rounded-xl" className="aspect-square w-full transition group-hover:brightness-110" icon={<Music2 size={28} />} />
                      <p className="mt-2 line-clamp-1 text-sm font-bold transition group-hover:text-accent">{t.title}</p>
                      <p className="line-clamp-1 text-xs text-paper/45">{t.album}</p>
                    </button>
                  ))}
                </div>
              </>
            )}
            {disco.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {disco.map((d, i) => (
                  <button key={i} onClick={() => onSongClick(d.title, name)} className="card group flex items-center gap-4 p-4 text-left transition hover:border-white/15 hover:bg-white/[0.05]">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-paper/60 group-hover:text-accent">
                      {d.type === "album" ? <Disc3 size={20} /> : <Music2 size={20} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold transition group-hover:text-accent">{d.title}</span>
                      <span className="font-mono text-[11px] uppercase text-paper/45">{[d.type, d.year].filter(Boolean).join(" · ")}</span>
                    </span>
                    <ArrowUpRight size={16} className="text-paper/25 transition group-hover:text-accent" />
                  </button>
                ))}
              </div>
            )}
          </Section>
        )}

        {trivia.length > 0 && (
          <Section index={++n} eyebrow="Fan lore">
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

        <SourceList sources={data.sources} generatedBy={data.generatedBy} verified={data.verified} />
      </div>
    </article>
  );
};

export default ArtistView;

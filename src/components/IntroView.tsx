import React, { useEffect, useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import { imageService } from "../services/imageService";
import { BuiltByZynda, ZyndaMark } from "./brand/Zynda";

interface IntroViewProps {
  onEnter: (searchTerm?: string) => void;
}

const SLIDES = [
  { name: "Asake", subtitle: "Mr. Money With The Vibe" },
  { name: "Billie Eilish", subtitle: "Hit Me Hard and Soft" },
  { name: "Frank Ocean", subtitle: "Blonde" },
  { name: "Burna Boy", subtitle: "African Giant" },
  { name: "Kendrick Lamar", subtitle: "To Pimp A Butterfly" },
  { name: "Fleetwood Mac", subtitle: "Rumours" },
];

const IntroView: React.FC<IntroViewProps> = ({ onEnter }) => {
  const [current, setCurrent] = useState(0);
  const [images, setImages] = useState<Record<number, string>>({});

  useEffect(() => {
    SLIDES.forEach(async (s, i) => {
      const url = (await imageService.getAlbumImage(s.subtitle, s.name).catch(() => null)) || (await imageService.getArtistImage(s.name).catch(() => null));
      if (url) setImages((prev) => ({ ...prev, [i]: url.replace("600x600bb", "1000x1000bb") }));
    });
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCurrent((c) => (c + 1) % SLIDES.length), 4200);
    return () => clearInterval(t);
  }, []);

  const enter = (search?: boolean) => {
    if (navigator.vibrate) navigator.vibrate(20);
    const s = SLIDES[current];
    onEnter(search ? `${s.subtitle} ${s.name}` : undefined);
  };

  const slide = SLIDES[current];

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-ink text-paper">
      {/* Cross-fading cover art */}
      {SLIDES.map((s, i) =>
        images[i] ? (
          <img
            key={s.name}
            src={images[i]}
            alt=""
            aria-hidden
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === current ? "opacity-45 animate-slow-zoom" : "opacity-0"}`}
          />
        ) : null
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/40" aria-hidden />
      <div className="absolute inset-0 grain" aria-hidden />

      {/* Top */}
      <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 md:px-8">
        <span className="flex items-baseline gap-1 text-lg font-extrabold tracking-tight">
          SongStory<span className="h-1.5 w-1.5 rounded-full bg-lime" />
        </span>
        <ZyndaMark size={28} assemble className="text-paper" />
      </div>

      {/* Center */}
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pb-10 md:justify-center md:px-8 md:pb-0">
        <p className="eyebrow animate-fade-up mb-5">Now featuring</p>
        <div key={current} className="animate-fade-up">
          <h1 className="text-balance text-6xl font-extrabold leading-[0.9] tracking-[-0.04em] md:text-8xl lg:text-[120px]">{slide.subtitle}</h1>
          <p className="mt-3 font-serif text-2xl italic text-paper/75 md:text-4xl">{slide.name}</p>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button onClick={() => enter(false)} className="btn h-14 bg-lime px-7 text-base text-ink hover:brightness-105">
            <Play size={18} fill="currentColor" /> Enter SongStory
          </button>
          <button onClick={() => enter(true)} className="btn h-14 border border-white/15 bg-white/[0.04] px-6 text-base text-paper backdrop-blur hover:bg-white/[0.1]">
            Read this story <ArrowRight size={18} />
          </button>
        </div>

        {/* Slide indicator */}
        <div className="mt-10 flex gap-1.5" aria-hidden>
          {SLIDES.map((_, i) => (
            <span key={i} className={`h-1 rounded-full transition-all duration-500 ${i === current ? "w-8 bg-paper" : "w-3 bg-paper/25"}`} />
          ))}
        </div>
      </div>

      {/* Footer credit */}
      <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-t border-white/[0.08] px-5 py-5 md:px-8">
        <BuiltByZynda size={24} />
        <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-paper/40 sm:block">Music · Culture · Stories</span>
      </div>
    </div>
  );
};

export default IntroView;

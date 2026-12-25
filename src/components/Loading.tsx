import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { ZyndaMark } from "./brand/Zynda";

export interface LoadingSubject {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  type?: string;
}

const STEPS = [
  "Matching the official catalogue",
  "Researching interviews & sources",
  "Cross-checking the facts",
  "Writing the story",
];

const Loading: React.FC<{ subject?: LoadingSubject; mode?: "search" | "story" }> = ({ subject, mode = "story" }) => {
  const [step, setStep] = useState(0);
  const steps = mode === "search" ? ["Searching Apple Music & Deezer", "Ranking the best matches"] : STEPS;

  useEffect(() => {
    // Stage labels advance on a gentle schedule; the last one holds until data arrives.
    const delays = mode === "search" ? [1200] : [1500, 6000, 14000];
    const timers = delays.map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [mode]);

  return (
    <div className="relative flex min-h-[calc(100vh-120px)] w-full items-center justify-center overflow-hidden px-6 py-16" role="status" aria-live="polite">
      {subject?.imageUrl && (
        <img src={subject.imageUrl} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl animate-slow-zoom" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/70 to-ink" aria-hidden />

      <div className="relative flex w-full max-w-md flex-col items-center text-center">
        {subject?.imageUrl ? (
          <div className="mb-8 flex flex-col items-center gap-8">
            <img src={subject.imageUrl} alt="" className="h-40 w-40 rounded-2xl object-cover shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] animate-fade-up" />
            <ZyndaMark size={40} assemble breathe className="text-paper" />
          </div>
        ) : (
          <ZyndaMark size={88} assemble breathe className="mb-10 text-paper" />
        )}

        {subject && (
          <>
            <p className="eyebrow mb-2">{subject.type || "Loading"}</p>
            <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">{subject.title}</h2>
            {subject.subtitle && <p className="mt-1 font-serif text-xl italic text-paper/70">{subject.subtitle}</p>}
          </>
        )}

        <ul className="mt-10 w-full space-y-3 text-left">
          {steps.map((label, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <li key={label} className={`flex items-center gap-3 text-sm transition-opacity duration-500 ${i > step ? "opacity-30" : "opacity-100"}`}>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${done ? "border-accent bg-accent text-ink" : active ? "border-accent" : "border-white/20"}`}>
                  {done ? <Check size={12} strokeWidth={3} /> : active ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> : null}
                </span>
                <span className={active ? "font-semibold text-paper" : "text-paper/60"}>{label}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 -translate-x-full bg-gradient-to-r from-transparent via-accent to-transparent animate-shimmer" />
        </div>
      </div>
    </div>
  );
};

export default Loading;

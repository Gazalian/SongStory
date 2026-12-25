import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, ExternalLink, Sparkles } from "lucide-react";
import type { Source } from "../types";
import { ZyndaMark } from "./brand/Zynda";

// ── Reveal on scroll ────────────────────────────────────────────────────

export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setShown(true), io.disconnect()), { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

// ── Text ────────────────────────────────────────────────────────────────

/** Renders AI long-form text as properly separated paragraphs. */
export function Prose({ text, className = "" }: { text?: string; className?: string }) {
  if (!text?.trim()) return null;
  const paras = text
    .split(/\n\s*\n|\r\n\s*\r\n/)
    .flatMap((p) => (p.length > 900 && !p.includes("\n") ? splitLong(p) : [p]))
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  return (
    <div className={`prose-story ${className}`}>
      {paras.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/** Splits a single very long paragraph into ~3-sentence chunks. */
function splitLong(p: string): string[] {
  const sentences = p.match(/[^.!?]+[.!?]+["”’)]?\s*/g) || [p];
  const out: string[] = [];
  for (let i = 0; i < sentences.length; i += 3) out.push(sentences.slice(i, i + 3).join("").trim());
  return out;
}

export const hasText = (...v: Array<string | undefined | null>) => v.some((x) => x && x.trim());

// ── Layout primitives ───────────────────────────────────────────────────

/** Numbered section with consistent heading alignment. */
export function Section({
  id,
  index,
  eyebrow,
  title,
  children,
  className = "",
}: {
  id?: string;
  index?: number;
  eyebrow: string;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-28 ${className}`}>
      <Reveal>
        <div className="mb-6 flex items-baseline gap-3 border-t border-white/[0.08] pt-6">
          {index !== undefined && <span className="font-mono text-[11px] text-accent">{String(index).padStart(2, "0")}</span>}
          <span className="eyebrow">{eyebrow}</span>
        </div>
        {title && <h2 className="mb-6 font-serif text-4xl leading-[1.05] text-paper md:text-5xl text-balance">{title}</h2>}
        {children}
      </Reveal>
    </section>
  );
}

/** Label/value grid — equal columns so values always line up. */
export function FactGrid({ facts, className = "" }: { facts: Array<[string, React.ReactNode]>; className?: string }) {
  const visible = facts.filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (!visible.length) return null;
  // Columns follow the number of facts so rows never end in empty slabs.
  const md = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3"][Math.min(visible.length, 3)];
  const lg = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4", "lg:grid-cols-5", "lg:grid-cols-6"][Math.min(visible.length, 6)];
  return (
    <dl className={`grid ${visible.length === 1 ? "grid-cols-1" : "grid-cols-2"} ${md} ${lg} overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-2 ${className}`}>
      {visible.map(([label, value]) => (
        <div key={label} className="p-4 shadow-[0_0_0_0.5px_rgba(255,255,255,0.08)] md:p-5">
          <dt className="eyebrow mb-2 !text-[10px]">{label}</dt>
          <dd className="text-sm font-semibold leading-snug text-paper md:text-[15px]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Pullquote({ quote, cite }: { quote: string; cite?: string }) {
  return (
    <figure className="relative my-2 border-l-2 border-accent pl-6 md:pl-8">
      <blockquote className="font-serif text-2xl italic leading-snug text-paper md:text-3xl">“{quote.replace(/^["“]|["”]$/g, "")}”</blockquote>
      {cite && <figcaption className="eyebrow mt-4">— {cite}</figcaption>}
    </figure>
  );
}

export function SourceList({ sources = [], generatedBy, verified }: { sources?: Source[]; generatedBy?: string; verified?: boolean }) {
  return (
    <section className="mt-20 border-t border-white/[0.08] pt-8">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="eyebrow">Sources &amp; provenance</span>
        {verified && (
          <span className="chip !border-accent/30 !text-accent">
            <BadgeCheck size={13} /> Matched to Apple Music / Deezer catalogue
          </span>
        )}
        {generatedBy && (
          <span className="chip">
            <Sparkles size={12} /> {generatedBy}
          </span>
        )}
      </div>
      {sources.length > 0 ? (
        <ol className="grid gap-2 sm:grid-cols-2">
          {sources.map((s, i) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="group flex items-start gap-3 rounded-xl border border-white/[0.06] p-3 text-sm text-paper/70 transition hover:border-white/15 hover:bg-white/[0.03] hover:text-paper"
              >
                <span className="font-mono text-[11px] text-paper/35 pt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 font-semibold">{s.title}</span>
                  <span className="line-clamp-1 text-xs text-paper/40">{hostOf(s.url)}</span>
                </span>
                <ExternalLink size={14} className="mt-0.5 shrink-0 opacity-40 group-hover:opacity-80" />
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-paper/40">No web sources were returned for this story. Treat unverified details with care.</p>
      )}
    </section>
  );
}

const hostOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};

// ── Sticky story bar ────────────────────────────────────────────────────

export interface NavItem { id: string; label: string }

/** Sticky top bar with back button, section tabs (scroll-spy) and reading progress. */
export function StoryBar({ title, items, onBack }: { title: string; items: NavItem[]; onBack: () => void }) {
  const [active, setActive] = useState(items[0]?.id);
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0);
      setScrolled(window.scrollY > 280);
      // Scroll-spy: last section whose top passed 35% of the viewport.
      let current = items[0]?.id;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) current = it.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  return (
    <div className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink/75 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 md:px-8">
        <button onClick={onBack} className="flex h-9 shrink-0 items-center gap-2 rounded-full pl-2 pr-3 text-sm font-semibold text-paper/80 transition hover:bg-white/[0.06] hover:text-paper" aria-label="Back to search">
          <ArrowLeft size={18} />
          <span className="hidden sm:inline">Search</span>
        </button>
        <div className="h-5 w-px bg-white/10" />
        <div className={`hidden min-w-0 items-center gap-2 transition-opacity md:flex ${scrolled ? "opacity-100" : "opacity-0"}`}>
          <span className="truncate text-sm font-bold max-w-[220px]">{title}</span>
        </div>
        <nav className="no-scrollbar ml-auto flex items-center gap-1 overflow-x-auto">
          {items.map((it) => (
            <a
              key={it.id}
              href={`#${it.id}`}
              onClick={(e) => { e.preventDefault(); document.getElementById(it.id)?.scrollIntoView({ behavior: "smooth" }); }}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition ${active === it.id ? "bg-paper text-ink" : "text-paper/55 hover:text-paper"}`}
            >
              {it.label}
            </a>
          ))}
        </nav>
        <ZyndaMark size={20} className="ml-1 hidden text-paper sm:block" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px">
        <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

// ── Artwork with graceful fallback ──────────────────────────────────────

export function Artwork({ src, alt, className = "", rounded = "rounded-2xl", icon }: { src?: string; alt: string; className?: string; rounded?: string; icon?: React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-accent/30 to-ink-3 text-paper/30 ${rounded} ${className}`} aria-label={alt}>
        {icon}
      </div>
    );
  }
  return <img src={src} alt={alt} onError={() => setFailed(true)} className={`object-cover ${rounded} ${className}`} loading="lazy" />;
}

/** Blurred cover-art backdrop for hero areas. */
export function HeroBackdrop({ src }: { src?: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {src && <img src={src} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-3xl saturate-150" />}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(var(--accent)/0.18),transparent_60%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/70 to-ink" />
    </div>
  );
}

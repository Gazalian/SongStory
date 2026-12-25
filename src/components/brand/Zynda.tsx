import React from "react";

/* Zynda Labs mark — geometry from the brand manual.
   Master artboard 64×64, every corner radius 3px.
   Bars inherit currentColor; the hinge is always lime and never recoloured.
   No containers, glows or shadows on the mark (brand rules). */

export const ZYNDA_URL = "https://zyndalabs.com";
const LIME = "#C7FF2F";
const EASE = "cubic-bezier(.22,1,.36,1)";

export function ZyndaMark({
  size = 32,
  assemble = false,
  breathe = false,
  className = "",
  title = "Zynda Labs",
}: {
  size?: number;
  /** Plays the 1.5s assembly once (respects reduced motion via CSS). */
  assemble?: boolean;
  /** Subtle hold-state breathing after assembly. */
  breathe?: boolean;
  className?: string;
  title?: string;
}) {
  const size16 = Math.max(16, size); // brand minimum size: 16px
  return (
    <svg
      width={size16}
      height={size16}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={title}
      className={`block shrink-0 ${breathe ? "animate-breathe" : ""} ${className}`}
      style={{ transformOrigin: "32px 32px" }}
    >
      <rect
        x="20" y="8" width="36" height="14" rx="3" fill="currentColor"
        style={assemble ? { transformOrigin: "38px 15px", animation: `z-top 1.15s ${EASE} both` } : undefined}
      />
      <rect
        x="8" y="42" width="36" height="14" rx="3" fill="currentColor"
        style={assemble ? { transformOrigin: "26px 49px", animation: `z-bottom 1.15s ${EASE} .06s both` } : undefined}
      />
      {assemble ? (
        <rect
          x="21" y="21" width="22" height="22" rx="3" fill={LIME}
          style={{ transformOrigin: "32px 32px", animation: `z-hinge 1.39s ${EASE} .14s both` }}
        />
      ) : (
        <rect x="21" y="21" width="22" height="22" rx="3" fill={LIME} transform="rotate(45 32 32)" />
      )}
    </svg>
  );
}

/** Horizontal lockup: symbol + ZYNDA / LABS in Manrope (ratio per manual). */
export function ZyndaLockup({ markSize = 28, className = "" }: { markSize?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <ZyndaMark size={markSize} />
      <span className="flex flex-col leading-none">
        <span className="font-extrabold leading-none" style={{ fontSize: markSize * 0.62, letterSpacing: "-0.01em" }}>
          ZYNDA
        </span>
        <span
          className="font-bold leading-none opacity-55"
          style={{ fontSize: markSize * 0.215, letterSpacing: "0.32em", marginTop: markSize * 0.11 }}
        >
          LABS
        </span>
      </span>
    </span>
  );
}

/** "Built by Zynda Labs" credit, linking to the studio. */
export function BuiltByZynda({ className = "", size = 26 }: { className?: string; size?: number }) {
  return (
    <a
      href={ZYNDA_URL}
      target="_blank"
      rel="noreferrer"
      className={`group inline-flex items-center gap-3 text-paper/90 transition hover:text-paper ${className}`}
      aria-label="Built by Zynda Labs — visit zyndalabs.com"
    >
      <span className="eyebrow !text-paper/45 group-hover:!text-paper/70 transition">Built by</span>
      <ZyndaLockup markSize={size} />
    </a>
  );
}

/** Slim footer used on every screen. */
export function ZyndaFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`border-t border-white/[0.06] ${className}`}>
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row md:px-8">
        <BuiltByZynda />
        <p className="text-center text-xs text-paper/40 sm:text-right">
          SongStory is a Zynda Labs product · Music data from Apple Music &amp; Deezer · Stories researched with AI and may contain errors.
        </p>
      </div>
    </footer>
  );
}

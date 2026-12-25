import React, { useRef } from "react";
import { ArrowRight, ArrowUpRight, Clock, Disc3, Mic2, Music, Search, X } from "lucide-react";
import { EntityType, type SearchResult } from "../types";
import { BuiltByZynda, ZyndaLockup, ZYNDA_URL } from "./brand/Zynda";
import { Artwork } from "./ui";

interface SearchViewProps {
  query: string;
  setQuery: (q: string) => void;
  onSearch: (term: string) => void;
  onReset: () => void;
  results: SearchResult[];
  onSelectResult: (r: SearchResult) => void;
  recentSearches: string[];
  error: string | null;
}

const SUGGESTIONS = ["Asake", "Burna Boy — Last Last", "Tems", "Wizkid — Made in Lagos", "Frank Ocean — Blonde", "Kendrick Lamar", "Rema — Calm Down", "Fela Kuti — Zombie"];

const TYPE_LABEL: Record<string, string> = { song: "Song", album: "Album", artist: "Artist" };
const TypeIcon = ({ type, size = 22 }: { type: EntityType; size?: number }) =>
  type === EntityType.Artist ? <Mic2 size={size} /> : type === EntityType.Album ? <Disc3 size={size} /> : <Music size={size} />;

const SearchView: React.FC<SearchViewProps> = ({ query, setQuery, onSearch, onReset, results, onSelectResult, recentSearches, error }) => {
  const hasResults = results.length > 0;
  const input = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) onSearch(query);
  };

  const run = (term: string) => {
    setQuery(term);
    onSearch(term.replace(/\s+—\s+/g, " "));
  };

  return (
    <div className="relative">
      {/* Top bar */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <button onClick={onReset} className="flex items-baseline gap-1 text-lg font-extrabold tracking-tight" aria-label="SongStory home">
          SongStory<span className="h-1.5 w-1.5 rounded-full bg-lime" />
        </button>
        <a href={ZYNDA_URL} target="_blank" rel="noreferrer" className="text-paper/80 transition hover:text-paper" aria-label="Zynda Labs">
          <ZyndaLockup markSize={24} />
        </a>
      </div>

      <div className={`mx-auto max-w-6xl px-5 md:px-8 ${hasResults ? "pt-6" : "pt-[10vh] md:pt-[14vh]"}`}>
        {/* Headline */}
        {!hasResults && (
          <div className="animate-fade-up mb-10 max-w-3xl">
            <p className="eyebrow mb-5">The stories behind the music</p>
            <h1 className="text-balance text-5xl font-extrabold leading-[0.95] tracking-[-0.035em] md:text-7xl lg:text-[88px]">
              Every song has a <span className="font-serif font-normal italic tracking-normal text-lime">story.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-paper/60">
              Backstories, meanings, credits and cultural impact — researched from real sources and matched to the official catalogue.
            </p>
          </div>
        )}

        {/* Search */}
        <form onSubmit={submit} className={`animate-fade-up relative ${hasResults ? "" : "max-w-3xl"} [animation-delay:80ms]`} role="search">
          <div className="group flex h-16 items-center gap-3 rounded-2xl border border-white/10 bg-ink-2/90 pl-5 pr-2 shadow-[0_20px_60px_-30px_rgba(0,0,0,.9)] backdrop-blur-xl transition focus-within:border-lime/50 md:h-[72px]">
            <Search size={22} className="shrink-0 text-paper/40 transition group-focus-within:text-lime" />
            <input
              ref={input}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Song, album or artist…"
              className="h-full min-w-0 flex-1 bg-transparent text-lg font-medium text-paper placeholder:text-paper/35 focus:outline-none md:text-xl [&::-webkit-search-cancel-button]:hidden"
              autoFocus={!hasResults}
              aria-label="Search music"
              maxLength={120}
            />
            {query && (
              <button type="button" onClick={() => { onReset(); input.current?.focus(); }} className="rounded-full p-2 text-paper/40 transition hover:bg-white/[0.06] hover:text-paper" aria-label="Clear search">
                <X size={18} />
              </button>
            )}
            <button type="submit" className="btn h-12 shrink-0 bg-lime px-5 text-ink hover:brightness-105 md:h-14 md:px-6" aria-label="Search">
              <span className="hidden sm:inline">Search</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </form>

        {!hasResults && (
          <div className="animate-fade-up mt-6 [animation-delay:160ms]">
            <BuiltByZynda size={22} />
          </div>
        )}

        {error && (
          <div className="mt-6 max-w-3xl rounded-2xl border border-red-400/20 bg-red-500/[0.07] p-4 text-sm font-medium text-red-200" role="alert">
            {error}
          </div>
        )}

        {/* Results */}
        {hasResults && (
          <div className="mt-10 pb-16">
            <div className="mb-5 flex items-baseline justify-between">
              <p className="eyebrow">Best matches</p>
              <p className="font-mono text-[11px] text-paper/40">{results.length} results</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((r, i) => (
                <li key={r.id} className="animate-fade-up h-full" style={{ animationDelay: `${i * 40}ms` }}>
                  <button
                    onClick={() => onSelectResult(r)}
                    className="group flex h-full w-full items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-left transition hover:border-white/15 hover:bg-white/[0.05]"
                  >
                    <Artwork
                      src={r.imageUrl}
                      alt={r.title}
                      rounded={r.type === EntityType.Artist ? "rounded-full" : "rounded-xl"}
                      className="h-16 w-16 shrink-0"
                      icon={<TypeIcon type={r.type} />}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-lime/80">{TYPE_LABEL[r.type] || r.type}</span>
                      <span className="block truncate font-bold leading-tight">{r.title}</span>
                      <span className="block truncate text-sm text-paper/55">{r.subtitle}</span>
                      {r.context && <span className="mt-0.5 block truncate text-xs text-paper/35">{r.context}</span>}
                    </span>
                    <ArrowUpRight size={18} className="shrink-0 text-paper/25 transition group-hover:text-lime" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Discovery */}
        {!hasResults && (
          <div className="animate-fade-up mt-16 grid gap-10 pb-24 md:grid-cols-2 [animation-delay:240ms]">
            {recentSearches.length > 0 && (
              <div>
                <p className="eyebrow mb-4 flex items-center gap-2"><Clock size={12} /> Jump back in</p>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((t) => (
                    <button key={t} onClick={() => run(t)} className="chip !px-4 !py-2 !text-sm transition hover:border-white/25 hover:text-paper">{t}</button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="eyebrow mb-4">Try one of these</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((t) => (
                  <button key={t} onClick={() => run(t)} className="chip !px-4 !py-2 !text-sm transition hover:border-lime/50 hover:text-lime">{t}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchView;

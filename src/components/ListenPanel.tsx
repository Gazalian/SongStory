import React, { useEffect, useRef, useState } from "react";
import { AudioLines, Pause, Play } from "lucide-react";
import type { ListenLinks } from "../types";

const SpotifyIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden>
    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
  </svg>
);
const AppleIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden>
    <path d="M16.5 2.5v11.3a3.2 3.2 0 1 1-1.8-2.9V6.3L9 7.6v8.2a3.2 3.2 0 1 1-1.8-2.9V5.2z" />
  </svg>
);
const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden>
    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.6a6.4 6.4 0 1 1 0 12.8 6.4 6.4 0 0 1 0-12.8zm-1.9 3.3v6.2L15.3 12z" />
  </svg>
);

/** Platform links + inline 30-second preview. */
export function ListenPanel({ links, previewUrl, label }: { links?: ListenLinks; previewUrl?: string; label: string }) {
  if (!links && !previewUrl) return null;
  return (
    <div className="flex flex-col gap-3">
      {previewUrl && <PreviewPlayer src={previewUrl} label={label} />}
      {links && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <PlatformLink href={links.spotify} label="Spotify" icon={<SpotifyIcon />} className="bg-[#1DB954] text-ink hover:bg-[#1ed760]" />
          <PlatformLink href={links.appleMusic} label="Apple Music" icon={<AppleIcon />} exact={links.exactApple} className="bg-paper text-ink hover:bg-white" />
          <PlatformLink href={links.youtubeMusic} label="YouTube Music" icon={<YouTubeIcon />} className="border border-white/12 bg-white/[0.04] text-paper hover:bg-white/[0.09]" />
          <PlatformLink href={links.deezer} label="Deezer" icon={<AudioLines size={18} />} exact={links.exactDeezer} className="border border-white/12 bg-white/[0.04] text-paper hover:bg-white/[0.09]" />
        </div>
      )}
    </div>
  );
}

function PlatformLink({ href, label, icon, className, exact }: { href: string; label: string; icon: React.ReactNode; className: string; exact?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={exact ? `Open on ${label}` : `Search on ${label}`}
      className={`btn h-10 px-4 text-[13px] ${className}`}
    >
      {icon}
      <span>{label}</span>
    </a>
  );
}

function PreviewPlayer({ src, label }: { src: string; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const a = audio.current;
    return () => a?.pause();
  }, [src]);

  if (failed) return null;

  const toggle = async () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      try { await a.play(); } catch { setFailed(true); }
    } else a.pause();
  };

  return (
    <div className="flex items-center gap-3 rounded-full border border-white/10 bg-ink/60 p-1.5 pr-5 backdrop-blur-md sm:max-w-md">
      <button
        onClick={toggle}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-ink transition hover:brightness-110 active:scale-95"
        aria-label={playing ? "Pause preview" : `Play 30-second preview of ${label}`}
      >
        {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <span className="truncate text-xs font-bold">{playing ? "Now playing" : "Play preview"}</span>
          <span className="flex h-3 items-end gap-[2px]" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`w-[3px] origin-bottom rounded-full bg-accent ${playing ? "animate-eq" : "scale-y-[.3]"}`} style={{ height: 12, animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setProgress(0); }}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          setProgress(a.duration ? (a.currentTime / a.duration) * 100 : 0);
        }}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

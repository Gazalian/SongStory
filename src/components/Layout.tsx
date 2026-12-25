import React from "react";
import { useArtworkColor } from "../hooks/useArtworkColor";
import { ZyndaFooter } from "./brand/Zynda";

interface LayoutProps {
  children: React.ReactNode;
  /** Cover art of the current story; its dominant colour becomes the accent. */
  artworkUrl?: string;
}

const Layout: React.FC<LayoutProps> = ({ children, artworkUrl }) => {
  const accent = useArtworkColor(artworkUrl);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-ink text-paper" style={{ ["--accent" as any]: accent }}>
      {/* Ambient background, tinted by the current artwork */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
        <div className="absolute -top-1/3 left-1/2 h-[80vh] w-[120vw] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px] transition-colors duration-1000" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,#0B0B0B_70%)]" />
      </div>

      <main className="relative z-10 flex min-h-screen flex-col">
        <div className="flex-1">{children}</div>
        <ZyndaFooter />
      </main>
    </div>
  );
};

export default Layout;

import { useEffect, useState } from "react";

const DEFAULT = "199 255 47"; // Zynda lime
const cache = new Map<string, string>();

/** Picks a vivid, readable accent colour (as "r g b") from a cover image. */
export function useArtworkColor(url?: string): string {
  const [rgb, setRgb] = useState<string>(() => (url && cache.get(url)) || DEFAULT);

  useEffect(() => {
    if (!url) return setRgb(DEFAULT);
    const hit = cache.get(url);
    if (hit) return setRgb(hit);

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 32;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 32, 32);
        const { data } = ctx.getImageData(0, 0, 32, 32);

        // Weighted average favouring saturated, mid-bright pixels.
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < data.length; i += 4) {
          const [pr, pg, pb] = [data[i], data[i + 1], data[i + 2]];
          const max = Math.max(pr, pg, pb), min = Math.min(pr, pg, pb);
          const sat = max === 0 ? 0 : (max - min) / max;
          const light = max / 255;
          const weight = sat * sat * (light > 0.15 && light < 0.97 ? 1 : 0.05) + 0.001;
          r += pr * weight; g += pg * weight; b += pb * weight; w += weight;
        }
        let [cr, cg, cb] = [r / w, g / w, b / w];

        // Lift to a readable accent on a near-black background.
        const max = Math.max(cr, cg, cb) || 1;
        const lift = Math.max(1, 215 / max);
        [cr, cg, cb] = [cr, cg, cb].map((v) => Math.min(255, Math.round(v * lift)));
        // Push saturation a little so near-grey covers still get character.
        const avg = (cr + cg + cb) / 3;
        [cr, cg, cb] = [cr, cg, cb].map((v) => Math.max(0, Math.min(255, Math.round(avg + (v - avg) * 1.25))));

        const value = `${cr} ${cg} ${cb}`;
        cache.set(url, value);
        if (!cancelled) setRgb(value);
      } catch {
        /* tainted canvas — keep default */
      }
    };
    img.src = url;
    return () => { cancelled = true; };
  }, [url]);

  return rgb;
}

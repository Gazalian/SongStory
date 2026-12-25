/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0B0B0B", 2: "#121212", 3: "#1A1A1A" },
        paper: "#F5F3EE",
        lime: "#C7FF2F",
        accent: "rgb(var(--accent) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Manrope", "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        eq: { "0%,100%": { transform: "scaleY(.25)" }, "50%": { transform: "scaleY(1)" } },
        "slow-zoom": { from: { transform: "scale(1.05)" }, to: { transform: "scale(1.15)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "z-top": { from: { opacity: "0", transform: "translate(26px,-22px) rotate(11deg)" }, to: { opacity: "1", transform: "none" } },
        "z-bottom": { from: { opacity: "0", transform: "translate(-26px,22px) rotate(-9deg)" }, to: { opacity: "1", transform: "none" } },
        "z-hinge": {
          "0%": { opacity: "0", transform: "rotate(8deg) scale(.82)" },
          "10%": { opacity: "1", transform: "rotate(8deg) scale(.82)" },
          "88%": { transform: "rotate(48.5deg) scale(1.02)" },
          "100%": { opacity: "1", transform: "rotate(45deg) scale(1)" },
        },
        breathe: { "0%,100%": { transform: "scale(1)" }, "50%": { transform: "scale(1.045)" } },
      },
      animation: {
        "fade-up": "fade-up .7s cubic-bezier(.22,1,.36,1) both",
        "fade-in": "fade-in .6s ease both",
        eq: "eq 1.1s ease-in-out infinite",
        "slow-zoom": "slow-zoom 14s ease-in-out infinite alternate",
        shimmer: "shimmer 1.6s infinite",
        breathe: "breathe 5.2s ease-in-out 1.5s infinite",
      },
    },
  },
  plugins: [],
};

import type { Config } from "tailwindcss";

// Design tokens are transcribed verbatim from design_handoff_ahsp/README.md.
// The handoff governs on any conflict. Accent is the one themeable colour: it
// reads from a CSS custom property (set in index.css) so a screen can swap the
// blue/green/red accent without a rebuild.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: {
          app: "#F6F5F2",
          raised: "#FCFBF9",
          sunken: "#FAF9F6",
          input: "#FFFFFF",
        },
        border: {
          divider: "#E6E3DD",
          row: "#EEEBE5",
          control: "#DCD8D1",
          subtle: "#E2DED7",
        },
        text: {
          primary: "#26251F",
          heading: "#221F1B",
          secondary: "#57534B",
          muted: "#6B6862",
          subtle: "#8A857C",
          label: "#A29D93",
          faint: "#B0ABA1",
        },
        accent: {
          // Themeable — resolves against the --ahsp-accent CSS var.
          DEFAULT: "var(--ahsp-accent)",
          hover: "var(--ahsp-accent-hover)",
        },
        caveat: {
          // "needs enrichment" / warnings (amber family)
          enrich: "#9A6B1E",
          "enrich-dark": "#7A5417",
          "enrich-mid": "#8A6B36",
        },
        positive: {
          live: "#7FB98A",
        },
        negative: {
          fail: "#9A3B2E",
        },
        // Confidence fill ladder — bar darkens as certainty rises.
        confidence: {
          high: "#2A2723",
          medium: "#57534B",
          low: "#8A857C",
          faint: "#B4AFA6",
          track: "#E9E6E0",
        },
      },
      fontFamily: {
        "plex-sans": ["'IBM Plex Sans'", "sans-serif"],
        "plex-mono": ["'IBM Plex Mono'", "monospace"],
      },
      spacing: {
        "0.5": "2px",
        "1": "4px",
        "1.5": "6px",
        "2": "8px",
        "3": "12px",
        "4": "16px",
        "4.5": "18px",
        "5.5": "22px",
      },
      borderRadius: {
        chip: "4px",
        seg: "5px",
        control: "6px",
        notice: "7px",
        card: "8px",
        "card-lg": "10px",
        tile: "11px",
        "tile-lg": "14px",
      },
      boxShadow: {
        // Kept extremely subtle per the handoff.
        card: "0 1px 2px rgba(38,37,31,.04)",
        dropdown: "0 10px 28px rgba(38,37,31,.12)",
      },
      keyframes: {
        "ahsp-scan": {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(560%)" },
        },
        "ahsp-shimmer": {
          "0%": { backgroundPosition: "180% 0" },
          "100%": { backgroundPosition: "-180% 0" },
        },
        "ahsp-breathe": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: ".28" },
        },
        "ahsp-poll": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.6)", opacity: ".4" },
        },
      },
      animation: {
        "ahsp-scan": "ahsp-scan 1.05s linear infinite",
        "ahsp-shimmer": "ahsp-shimmer 1.5s linear infinite",
        "ahsp-breathe": "ahsp-breathe 1.6s ease-in-out infinite",
        "ahsp-poll": "ahsp-poll 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;

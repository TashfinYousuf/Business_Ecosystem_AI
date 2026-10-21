/**
 * frontend/web/tailwind.config.ts
 * Wolf Dark Ash & Metallic Steel Design System Palette.
 * Replaces harsh yellow/gold with sleek Wolf Ice (#38bdf8) and Gunmetal Ash surfaces.
 */

import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0b0d12", // Deep Wolf Charcoal Ash
        surface: {
          DEFAULT: "#12161f",  // Dark Ash Card Surface
          hover: "#191f2c",    // Gunmetal Hover State
          border: "#222938",   // Subtle Steel Hairline Border
        },
        wolf: {
          gold: "#38bdf8",     // Remapped from yellow to Wolf Ice Blue for legacy compatibility
          accent: "#38bdf8",   // Primary Wolf Ice Accent
          silver: "#cbd5e1",   // Metallic Wolf Silver
          green: "#10b981",    // Emerald Positive Metric
          red: "#f43f5e",      // Rose Risk / Due Alert
          muted: "#8b95a5",    // Muted Ash Secondary Text
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "SF Mono", "monospace"],
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
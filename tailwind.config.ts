import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#4a7c6f",
        "primary-dark": "#355950",
        "primary-tint": "#e9efee",
        // Tailwind's neutral-500 (#737373) on the page background (#f7f6f2)
        // is 4.38:1, below WCAG AA's 4.5:1 for small text (accessibility
        // scan, 11 December 2026). One step darker passes everywhere.
        neutral: { 500: "#666666" },
      },
    },
  },
  plugins: [],
};

export default config;

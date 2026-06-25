import type { Config } from "tailwindcss";

// Theme colors are wired to CSS variables (see app/globals.css) so the whole UI
// flips between light and dark by toggling a `.dark` class on <html>.
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pm: {
          bg: "var(--pm-bg)",
          panel: "var(--pm-panel)",
          sidebar: "var(--pm-sidebar)",
          border: "var(--pm-border)",
          text: "var(--pm-text)",
          muted: "var(--pm-muted)",
          faint: "var(--pm-faint)",
          hover: "var(--pm-hover)",
          active: "var(--pm-active)",
          orange: "var(--pm-orange)",
          orangeDark: "var(--pm-orange-dark)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;

"use client";

import { useStore } from "@/lib/store";
import { EnvironmentSelector } from "./EnvironmentSelector";
import { MoonIcon, SettingsIcon, SunIcon } from "./ui/Icons";

export function TopBar() {
  const { theme, toggleTheme, openComingSoon } = useStore();

  return (
    <header className="flex items-center justify-between border-b border-pm-border bg-pm-panel px-3 py-2">
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded bg-pm-orange text-sm font-bold text-white">
          A
        </div>
        <span className="text-sm font-semibold text-pm-text">API Client Platform</span>
        <span className="ml-2 rounded bg-pm-active px-2 py-0.5 text-[10px] font-medium text-pm-muted">
          My Workspace
        </span>
      </div>

      <div className="flex items-center gap-2">
        <EnvironmentSelector />
        <button
          onClick={toggleTheme}
          title="Toggle theme"
          className="rounded-md border border-pm-border p-1.5 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
        >
          {theme === "light" ? <MoonIcon size={15} /> : <SunIcon size={15} />}
        </button>
        <button
          onClick={() => openComingSoon("Settings")}
          title="Settings"
          className="rounded-md border border-pm-border p-1.5 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
        >
          <SettingsIcon size={15} />
        </button>
      </div>
    </header>
  );
}

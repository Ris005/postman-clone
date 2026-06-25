"use client";

import { useStore } from "@/lib/store";
import { GlobeIcon, LayersIcon } from "./ui/Icons";

export function StatusBar() {
  const collections = useStore((s) => s.collections);
  const activeEnv = useStore((s) => s.environments.find((e) => e.is_active));
  const tabCount = useStore((s) => s.tabs.length);
  const requestCount = collections.reduce((n, c) => n + c.requests.length, 0);

  return (
    <footer className="flex items-center justify-between border-t border-pm-border bg-pm-panel px-3 py-1 text-[11px] text-pm-muted">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          Online
        </span>
        <span>
          {collections.length} collections · {requestCount} requests · {tabCount} open
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <LayersIcon size={12} />
          {activeEnv ? activeEnv.name : "No Environment"}
        </span>
        <span className="flex items-center gap-1.5">
          <GlobeIcon size={12} />
          API Client Platform v1.0
        </span>
      </div>
    </footer>
  );
}

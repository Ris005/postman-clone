"use client";

import { useStore } from "@/lib/store";
import { Modal } from "./ui/Modal";

const PLACEHOLDER_FEATURES = [
  "Team workspaces, sharing & collaboration",
  "Mock servers",
  "API documentation generation",
  "Monitors / scheduled runs",
];

export function ComingSoonModal() {
  const { comingSoon, closeComingSoon } = useStore();

  return (
    <Modal open={comingSoon.open} title={comingSoon.title} onClose={closeComingSoon} width={460}>
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-pm-active text-2xl">
          🚧
        </div>
        <div className="text-sm font-semibold text-pm-text">Coming soon</div>
        <p className="max-w-xs text-xs leading-relaxed text-pm-muted">
          This area is a placeholder in the current build. The following capabilities are planned:
        </p>
        <ul className="mt-1 space-y-1 text-xs text-pm-muted">
          {PLACEHOLDER_FEATURES.map((f) => (
            <li key={f}>• {f}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

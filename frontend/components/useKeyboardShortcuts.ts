"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";

/**
 * Global shortcuts:
 *   ⌘/Ctrl + Enter → send the active request
 *   ⌘/Ctrl + S     → save the active request (opens the modal if it's new)
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const state = useStore.getState();
      const tab = state.tabs.find((t) => t.id === state.activeTabId);
      if (!tab) return;

      if (e.key === "Enter") {
        e.preventDefault();
        state.send(tab.id);
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (tab.savedRequestId) state.saveRequest(tab.id);
        else state.openSaveModal(tab.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

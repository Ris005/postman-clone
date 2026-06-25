"use client";

import { useEffect, useRef, useState } from "react";
import { ActivityRail } from "@/components/ActivityRail";
import { CodeModal } from "@/components/CodeModal";
import { ComingSoonModal } from "@/components/ComingSoonModal";
import { EnvironmentModal } from "@/components/EnvironmentModal";
import { RequestBuilder } from "@/components/RequestBuilder";
import { RequestTabsBar } from "@/components/RequestTabsBar";
import { ResponseViewer } from "@/components/ResponseViewer";
import { SaveRequestModal } from "@/components/SaveRequestModal";
import { Sidebar } from "@/components/Sidebar";
import { StatusBar } from "@/components/StatusBar";
import { TopBar } from "@/components/TopBar";
import { useKeyboardShortcuts } from "@/components/useKeyboardShortcuts";
import { Toaster } from "@/components/ui/Toaster";
import { useStore } from "@/lib/store";

export default function Workspace() {
  const { tabs, activeTabId, init } = useStore();
  const [sidebarWidth, setSidebarWidth] = useState(290);
  const [responseHeight, setResponseHeight] = useState(320);
  const didInit = useRef(false);
  useKeyboardShortcuts();

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    try {
      if (localStorage.getItem("pm-theme") === "dark") {
        useStore.setState({ theme: "dark" });
        document.documentElement.classList.add("dark");
      }
    } catch {
      /* ignore */
    }
    init();
  }, [init]);

  const startSidebarResize = (e: React.MouseEvent) => {
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: MouseEvent) =>
      setSidebarWidth(Math.min(560, Math.max(200, startW + ev.clientX - startX)));
    endDragOn(onMove);
  };

  const startResponseResize = (e: React.MouseEvent) => {
    const startY = e.clientY;
    const startH = responseHeight;
    const onMove = (ev: MouseEvent) =>
      setResponseHeight(
        Math.min(window.innerHeight - 260, Math.max(120, startH - (ev.clientY - startY))),
      );
    endDragOn(onMove);
  };

  const endDragOn = (onMove: (ev: MouseEvent) => void) => {
    document.body.classList.add("select-none");
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.classList.remove("select-none");
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const activeTab = tabs.find((t) => t.id === activeTabId);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <ActivityRail />
        <div style={{ width: sidebarWidth }} className="shrink-0 overflow-hidden">
          <Sidebar />
        </div>
        <div
          onMouseDown={startSidebarResize}
          className="resizer-col w-px shrink-0 bg-pm-border transition-colors"
        />

        <main className="flex min-w-0 flex-1 flex-col">
          <RequestTabsBar />
          {activeTab ? (
            <>
              <RequestBuilder tab={activeTab} />
              <div
                onMouseDown={startResponseResize}
                className="resizer-row h-px shrink-0 bg-pm-border transition-colors"
              />
              <div
                style={{ height: responseHeight }}
                className="min-h-0 shrink-0 border-t border-pm-border bg-pm-bg"
              >
                <ResponseViewer tab={activeTab} />
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-pm-faint">
              Loading workspace…
            </div>
          )}
        </main>
      </div>
      <StatusBar />

      <Toaster />
      <SaveRequestModal />
      <EnvironmentModal />
      <CodeModal />
      <ComingSoonModal />
    </div>
  );
}

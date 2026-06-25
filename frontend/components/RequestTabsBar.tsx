"use client";

import { useStore } from "@/lib/store";
import { cn, methodColor } from "@/lib/utils";
import { CloseIcon, PlusIcon } from "./ui/Icons";

export function RequestTabsBar() {
  const { tabs, activeTabId, setActiveTab, closeTab, newTab } = useStore();

  return (
    <div className="flex items-stretch border-b border-pm-border bg-pm-panel">
      <div className="flex flex-1 items-stretch overflow-x-auto">
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "group flex max-w-[200px] cursor-pointer items-center gap-2 border-r border-pm-border px-3 py-2",
                active ? "bg-pm-bg" : "hover:bg-pm-hover",
              )}
            >
              <span
                className="text-[10px] font-bold uppercase"
                style={{ color: methodColor(tab.request.method) }}
              >
                {tab.request.method}
              </span>
              <span
                className={cn(
                  "flex-1 truncate text-xs",
                  active ? "text-pm-text" : "text-pm-muted",
                )}
              >
                {tab.name}
              </span>
              {tab.dirty ? (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-pm-orange" title="Unsaved changes" />
              ) : null}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className={cn(
                  "shrink-0 rounded p-0.5 text-pm-faint hover:bg-pm-active hover:text-pm-text",
                  !tab.dirty && "opacity-0 group-hover:opacity-100",
                )}
              >
                <CloseIcon size={12} />
              </button>
            </div>
          );
        })}
      </div>
      <button
        onClick={newTab}
        className="flex items-center px-3 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
        title="New tab"
      >
        <PlusIcon size={15} />
      </button>
    </div>
  );
}

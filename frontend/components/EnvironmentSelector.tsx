"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronDownIcon, LayersIcon, SettingsIcon } from "./ui/Icons";

export function EnvironmentSelector() {
  const { environments, setActiveEnvironment, setEnvModalOpen } = useStore();
  const [open, setOpen] = useState(false);
  const active = environments.find((e) => e.is_active);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-md border border-pm-border bg-pm-bg px-3 py-1.5 text-xs text-pm-text hover:bg-pm-hover"
      >
        <LayersIcon size={14} className="text-pm-muted" />
        <span className="max-w-[140px] truncate">{active ? active.name : "No Environment"}</span>
        <ChevronDownIcon size={13} className="text-pm-muted" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1 w-60 rounded-md border border-pm-border bg-pm-bg py-1 shadow-lg">
            <button
              onClick={() => {
                setActiveEnvironment(null);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-pm-text hover:bg-pm-hover"
            >
              <span className="w-4">{!active && <CheckIcon size={13} className="text-pm-orange" />}</span>
              No Environment
            </button>
            <div className="my-1 border-t border-pm-border" />
            {environments.map((env) => (
              <button
                key={env.id}
                onClick={() => {
                  setActiveEnvironment(env.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-pm-hover",
                  env.is_active ? "text-pm-text" : "text-pm-muted",
                )}
              >
                <span className="w-4">
                  {env.is_active && <CheckIcon size={13} className="text-pm-orange" />}
                </span>
                <span className="flex-1 truncate">{env.name}</span>
                <span className="text-[10px] text-pm-faint">{env.variables.length} vars</span>
              </button>
            ))}
            <div className="my-1 border-t border-pm-border" />
            <button
              onClick={() => {
                setEnvModalOpen(true);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-pm-text hover:bg-pm-hover"
            >
              <SettingsIcon size={13} className="text-pm-muted" />
              Manage Environments
            </button>
          </div>
        </>
      )}
    </div>
  );
}

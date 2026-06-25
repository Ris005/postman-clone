"use client";

import { useStore, type SidebarTab } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ActivityIcon,
  ClockIcon,
  CodeIcon,
  CollectionIcon,
  LayersIcon,
  ServerIcon,
} from "./ui/Icons";

const NAV: { key: SidebarTab; icon: typeof CollectionIcon; label: string }[] = [
  { key: "collections", icon: CollectionIcon, label: "Collections" },
  { key: "history", icon: ClockIcon, label: "History" },
];

const COMING_SOON: { icon: typeof CodeIcon; label: string }[] = [
  { icon: CodeIcon, label: "APIs" },
  { icon: ServerIcon, label: "Mock Servers" },
  { icon: ActivityIcon, label: "Monitors" },
];

export function ActivityRail() {
  const { sidebarTab, setSidebarTab, setEnvModalOpen, openComingSoon } = useStore();

  const RailButton = ({
    label,
    active,
    onClick,
    children,
  }: {
    label: string;
    active?: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      title={label}
      onClick={onClick}
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors",
        active ? "bg-pm-active text-pm-orange" : "text-pm-muted hover:bg-pm-hover hover:text-pm-text",
      )}
    >
      {active && (
        <span className="absolute -left-1.5 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-pm-orange" />
      )}
      {children}
    </button>
  );

  return (
    <div className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-pm-border bg-pm-sidebar py-2">
      {NAV.map((item) => (
        <RailButton
          key={item.key}
          label={item.label}
          active={sidebarTab === item.key}
          onClick={() => setSidebarTab(item.key)}
        >
          <item.icon size={19} />
        </RailButton>
      ))}
      <RailButton label="Environments" onClick={() => setEnvModalOpen(true)}>
        <LayersIcon size={19} />
      </RailButton>

      <div className="flex-1" />

      {COMING_SOON.map((item) => (
        <RailButton key={item.label} label={`${item.label} (coming soon)`} onClick={() => openComingSoon(item.label)}>
          <item.icon size={19} />
        </RailButton>
      ))}
    </div>
  );
}

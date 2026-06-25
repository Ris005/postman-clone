"use client";

import type { KeyValue } from "@/lib/types";
import { TrashIcon } from "./ui/Icons";

interface Props {
  items: KeyValue[];
  onChange: (items: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

/**
 * Postman-style key/value table. A trailing "ghost" row is always shown; typing
 * into it appends a real row. Because React reconciles inputs by position, focus
 * stays put as the ghost row is promoted to a real one.
 */
export function KeyValueEditor({
  items,
  onChange,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
}: Props) {
  const updateRow = (index: number, patch: Partial<KeyValue>) =>
    onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it)));

  const removeRow = (index: number) => onChange(items.filter((_, i) => i !== index));

  const appendRow = (patch: Partial<KeyValue>) =>
    onChange([...items, { key: "", value: "", enabled: true, ...patch }]);

  const rows = [...items, { key: "", value: "", enabled: true }];

  return (
    <div className="overflow-hidden rounded border border-pm-border">
      <div className="flex border-b border-pm-border bg-pm-panel text-[11px] font-semibold uppercase tracking-wide text-pm-muted">
        <div className="w-9 shrink-0" />
        <div className="flex-1 border-l border-pm-border px-3 py-1.5">Key</div>
        <div className="flex-1 border-l border-pm-border px-3 py-1.5">Value</div>
        <div className="w-9 shrink-0 border-l border-pm-border" />
      </div>

      {rows.map((row, index) => {
        const isGhost = index === items.length;
        return (
          <div
            key={index}
            className="group flex border-b border-pm-border last:border-b-0 hover:bg-pm-hover/50"
          >
            <div className="flex w-9 shrink-0 items-center justify-center">
              {!isGhost && (
                <input
                  type="checkbox"
                  checked={row.enabled}
                  onChange={(e) => updateRow(index, { enabled: e.target.checked })}
                  className="h-3.5 w-3.5 accent-pm-orange"
                />
              )}
            </div>
            <input
              value={row.key}
              placeholder={keyPlaceholder}
              onChange={(e) =>
                isGhost ? appendRow({ key: e.target.value }) : updateRow(index, { key: e.target.value })
              }
              className="flex-1 border-l border-pm-border bg-transparent px-3 py-1.5 font-mono text-xs text-pm-text placeholder:text-pm-faint focus:bg-pm-bg"
            />
            <input
              value={row.value}
              placeholder={valuePlaceholder}
              onChange={(e) =>
                isGhost
                  ? appendRow({ value: e.target.value })
                  : updateRow(index, { value: e.target.value })
              }
              className="flex-1 border-l border-pm-border bg-transparent px-3 py-1.5 font-mono text-xs text-pm-text placeholder:text-pm-faint focus:bg-pm-bg"
            />
            <div className="flex w-9 shrink-0 items-center justify-center border-l border-pm-border">
              {!isGhost && (
                <button
                  onClick={() => removeRow(index)}
                  className="text-pm-faint opacity-0 hover:text-red-500 group-hover:opacity-100"
                  title="Remove"
                >
                  <TrashIcon size={13} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

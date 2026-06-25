"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { KeyValue } from "@/lib/types";
import { cn } from "@/lib/utils";
import { KeyValueEditor } from "./KeyValueEditor";
import { Button, Modal } from "./ui/Modal";
import { CheckIcon, PlusIcon, TrashIcon } from "./ui/Icons";

const NEW = -1; // sentinel id for an unsaved, in-progress environment

export function EnvironmentModal() {
  const {
    envModalOpen,
    setEnvModalOpen,
    environments,
    createEnvironment,
    updateEnvironment,
    deleteEnvironment,
    setActiveEnvironment,
  } = useStore();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [vars, setVars] = useState<KeyValue[]>([]);

  const loadEnv = (id: number) => {
    const env = environments.find((e) => e.id === id);
    if (!env) return;
    setSelectedId(id);
    setName(env.name);
    setVars(env.variables.map((v) => ({ key: v.key, value: v.value, enabled: v.enabled })));
  };

  // When opened, select the active env (or the first one).
  useEffect(() => {
    if (!envModalOpen) return;
    const target = environments.find((e) => e.is_active) ?? environments[0];
    if (target) loadEnv(target.id);
    else startNew();
  }, [envModalOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const startNew = () => {
    setSelectedId(NEW);
    setName("");
    setVars([]);
  };

  const cleanVars = () => vars.filter((v) => v.key.trim() !== "");

  const handleSave = async () => {
    if (name.trim() === "") return;
    if (selectedId === NEW) {
      const created = await createEnvironment(name.trim(), cleanVars());
      if (created) loadEnv(created.id);
    } else if (selectedId != null) {
      await updateEnvironment(selectedId, { name: name.trim(), variables: cleanVars() });
    }
  };

  const handleDelete = async () => {
    if (selectedId == null || selectedId === NEW) return;
    if (!confirm("Delete this environment?")) return;
    await deleteEnvironment(selectedId);
    setSelectedId(null);
  };

  const selectedEnv = environments.find((e) => e.id === selectedId);

  return (
    <Modal
      open={envModalOpen}
      title="Manage Environments"
      onClose={() => setEnvModalOpen(false)}
      width={720}
    >
      <div className="flex h-[440px] gap-4">
        {/* Environment list */}
        <div className="flex w-48 shrink-0 flex-col rounded border border-pm-border">
          <div className="flex items-center justify-between border-b border-pm-border px-2 py-1.5">
            <span className="text-[11px] font-semibold uppercase text-pm-muted">Environments</span>
            <button onClick={startNew} title="New environment" className="text-pm-muted hover:text-pm-text">
              <PlusIcon size={15} />
            </button>
          </div>
          <div className="flex-1 overflow-auto p-1">
            {environments.map((env) => (
              <button
                key={env.id}
                onClick={() => loadEnv(env.id)}
                className={cn(
                  "flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-xs hover:bg-pm-hover",
                  selectedId === env.id ? "bg-pm-active text-pm-text" : "text-pm-muted",
                )}
              >
                {env.is_active && <CheckIcon size={12} className="text-pm-orange" />}
                <span className="flex-1 truncate">{env.name}</span>
              </button>
            ))}
            {selectedId === NEW && (
              <div className="rounded bg-pm-active px-2 py-1.5 text-xs text-pm-text">New environment</div>
            )}
          </div>
        </div>

        {/* Editor */}
        {selectedId == null ? (
          <div className="flex flex-1 items-center justify-center text-xs text-pm-faint">
            Select or create an environment.
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="mb-3 flex items-center gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Environment name"
                className="flex-1 rounded border border-pm-border bg-pm-bg px-2.5 py-2 text-xs font-medium text-pm-text focus:border-pm-orange"
              />
              {selectedEnv && !selectedEnv.is_active && (
                <Button onClick={() => setActiveEnvironment(selectedEnv.id)}>Set active</Button>
              )}
              {selectedId !== NEW && (
                <Button variant="danger" onClick={handleDelete}>
                  <TrashIcon size={13} />
                </Button>
              )}
            </div>
            <div className="mb-2 text-[11px] font-semibold uppercase text-pm-muted">
              Variables — reference as <code className="text-pm-orange">{"{{key}}"}</code>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              <KeyValueEditor
                items={vars}
                onChange={setVars}
                keyPlaceholder="variable"
                valuePlaceholder="value"
              />
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEnvModalOpen(false)}>
                Close
              </Button>
              <Button variant="primary" onClick={handleSave} disabled={name.trim() === ""}>
                Save
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

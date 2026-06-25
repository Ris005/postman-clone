"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { Button, Modal } from "./ui/Modal";

export function SaveRequestModal() {
  const { saveModal, closeSaveModal, collections, tabs, saveRequest, createCollection } = useStore();
  const tab = tabs.find((t) => t.id === saveModal.tabId);

  const [name, setName] = useState("");
  const [collectionId, setCollectionId] = useState<number | null>(null);

  useEffect(() => {
    if (saveModal.open && tab) {
      setName(tab.name === "Untitled Request" ? "" : tab.name);
      setCollectionId(tab.collectionId ?? collections[0]?.id ?? null);
    }
  }, [saveModal.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const canSave = name.trim() !== "" && collectionId != null;

  const handleSave = async () => {
    if (!tab || !canSave || collectionId == null) return;
    await saveRequest(tab.id, { collectionId, name: name.trim() });
    closeSaveModal();
  };

  return (
    <Modal
      open={saveModal.open}
      title="Save Request"
      onClose={closeSaveModal}
      footer={
        <>
          <Button variant="ghost" onClick={closeSaveModal}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={!canSave}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-pm-muted">Request name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Get all posts"
            className="w-full rounded border border-pm-border bg-pm-bg px-2.5 py-2 text-xs text-pm-text focus:border-pm-orange"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-pm-muted">Save to collection</label>
          {collections.length === 0 ? (
            <div className="flex items-center justify-between rounded border border-dashed border-pm-border px-3 py-3 text-xs text-pm-faint">
              No collections yet.
              <Button
                onClick={async () => {
                  await createCollection("My Collection");
                }}
              >
                Create one
              </Button>
            </div>
          ) : (
            <select
              value={collectionId ?? ""}
              onChange={(e) => setCollectionId(Number(e.target.value))}
              className="w-full rounded border border-pm-border bg-pm-bg px-2.5 py-2 text-xs text-pm-text focus:border-pm-orange"
            >
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </Modal>
  );
}

"use client";

import { useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { Collection, Folder, HistoryEntry, SavedRequest } from "@/lib/types";
import { cn, methodColor, relativeTime, statusColor } from "@/lib/utils";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  CollectionIcon,
  DownloadIcon,
  EditIcon,
  FolderIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from "./ui/Icons";

function MethodBadge({ method }: { method: string }) {
  return (
    <span
      className="w-10 shrink-0 text-right text-[10px] font-bold uppercase"
      style={{ color: methodColor(method) }}
    >
      {method === "DELETE" ? "DEL" : method === "OPTIONS" ? "OPTS" : method}
    </span>
  );
}

function RequestRow({ req }: { req: SavedRequest }) {
  const { openSavedRequest, deleteSavedRequest, activeTabId, tabs } = useStore();
  const isOpen = tabs.find((t) => t.id === activeTabId)?.savedRequestId === req.id;
  return (
    <div
      onClick={() => openSavedRequest(req)}
      className={cn(
        "group flex cursor-pointer items-center gap-2 rounded py-1 pl-2 pr-2 hover:bg-pm-hover",
        isOpen && "bg-pm-active",
      )}
    >
      <MethodBadge method={req.method} />
      <span className="flex-1 truncate text-xs text-pm-text">{req.name}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (confirm(`Delete request “${req.name}”?`)) deleteSavedRequest(req.id);
        }}
        className="text-pm-faint opacity-0 hover:text-red-500 group-hover:opacity-100"
      >
        <TrashIcon size={13} />
      </button>
    </div>
  );
}

function FolderRow({ folder, requests }: { folder: Folder; requests: SavedRequest[] }) {
  const [open, setOpen] = useState(true);
  const deleteFolder = useStore((s) => s.deleteFolder);
  const children = requests.filter((r) => r.folder_id === folder.id);
  return (
    <div>
      <div className="group flex items-center gap-1 rounded py-1 pl-2 pr-2 hover:bg-pm-hover">
        <button onClick={() => setOpen(!open)} className="text-pm-muted">
          {open ? <ChevronDownIcon size={13} /> : <ChevronRightIcon size={13} />}
        </button>
        <FolderIcon size={13} className="text-pm-muted" />
        <span className="flex-1 truncate text-xs text-pm-text">{folder.name}</span>
        <button
          onClick={() => confirm(`Delete folder “${folder.name}”?`) && deleteFolder(folder.id)}
          className="text-pm-faint opacity-0 hover:text-red-500 group-hover:opacity-100"
        >
          <TrashIcon size={12} />
        </button>
      </div>
      {open && (
        <div className="ml-4 border-l border-pm-border pl-1">
          {children.map((r) => (
            <RequestRow key={r.id} req={r} />
          ))}
          {children.length === 0 && (
            <div className="py-1 pl-3 text-[11px] text-pm-faint">Empty folder</div>
          )}
        </div>
      )}
    </div>
  );
}

function CollectionRow({ collection }: { collection: Collection }) {
  const [open, setOpen] = useState(true);
  const {
    renameCollection,
    deleteCollection,
    createFolder,
    refreshCollections,
    openSavedRequest,
    exportCollection,
  } = useStore();

  const rootRequests = collection.requests.filter((r) => r.folder_id === null);

  const addRequest = async () => {
    const { api } = await import("@/lib/api");
    const created = await api.createRequest({
      collection_id: collection.id,
      name: "New Request",
      method: "GET",
      url: "",
    });
    await refreshCollections();
    openSavedRequest(created);
  };

  return (
    <div className="mb-0.5">
      <div className="group flex items-center gap-1 rounded py-1.5 pl-1 pr-1 hover:bg-pm-hover">
        <button onClick={() => setOpen(!open)} className="text-pm-muted">
          {open ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
        </button>
        <CollectionIcon size={14} className="text-pm-orange" />
        <span className="flex-1 truncate text-xs font-semibold text-pm-text">{collection.name}</span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
          <button onClick={addRequest} title="Add request" className="text-pm-muted hover:text-pm-text">
            <PlusIcon size={14} />
          </button>
          <button
            onClick={async () => {
              const name = prompt("Folder name:");
              if (name?.trim()) await createFolder(collection.id, name.trim());
            }}
            title="Add folder"
            className="text-pm-muted hover:text-pm-text"
          >
            <FolderIcon size={13} />
          </button>
          <button
            onClick={() => {
              const name = prompt("Rename collection:", collection.name);
              if (name?.trim()) renameCollection(collection.id, name.trim());
            }}
            title="Rename"
            className="text-pm-muted hover:text-pm-text"
          >
            <EditIcon size={13} />
          </button>
          <button
            onClick={() => exportCollection(collection.id)}
            title="Export (Postman v2)"
            className="text-pm-muted hover:text-pm-text"
          >
            <DownloadIcon size={13} />
          </button>
          <button
            onClick={() =>
              confirm(`Delete collection “${collection.name}” and all its requests?`) &&
              deleteCollection(collection.id)
            }
            title="Delete"
            className="text-pm-muted hover:text-red-500"
          >
            <TrashIcon size={13} />
          </button>
        </div>
      </div>

      {open && (
        <div className="ml-3 border-l border-pm-border pl-1">
          {collection.folders.map((f) => (
            <FolderRow key={f.id} folder={f} requests={collection.requests} />
          ))}
          {rootRequests.map((r) => (
            <RequestRow key={r.id} req={r} />
          ))}
          {collection.folders.length === 0 && rootRequests.length === 0 && (
            <div className="py-1 pl-3 text-[11px] text-pm-faint">No requests yet</div>
          )}
        </div>
      )}
    </div>
  );
}

function CollectionsPanel({ query }: { query: string }) {
  const { collections, createCollection, importPostmanCollection } = useStore();
  const fileInput = useRef<HTMLInputElement>(null);

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-importing the same file
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      await importPostmanCollection(data);
    } catch {
      useStore.getState().pushToast("error", "Could not parse that file as JSON.");
    }
  };
  const filtered = useMemo(() => {
    if (!query) return collections;
    const q = query.toLowerCase();
    return collections
      .map((c) => ({
        ...c,
        requests: c.requests.filter(
          (r) => r.name.toLowerCase().includes(q) || r.url.toLowerCase().includes(q),
        ),
      }))
      .filter((c) => c.name.toLowerCase().includes(q) || c.requests.length > 0);
  }, [collections, query]);

  return (
    <div className="flex-1 overflow-auto px-2 py-1">
      <div className="mb-1 flex items-center justify-between px-1 py-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-pm-muted">
          Collections
        </span>
        <div className="flex items-center gap-0.5">
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={onImportFile}
          />
          <button
            onClick={() => fileInput.current?.click()}
            title="Import Postman collection"
            className="rounded p-1 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
          >
            <UploadIcon size={15} />
          </button>
          <button
            onClick={async () => {
              const name = prompt("New collection name:");
              if (name?.trim()) await createCollection(name.trim());
            }}
            title="New collection"
            className="rounded p-1 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
          >
            <PlusIcon size={15} />
          </button>
        </div>
      </div>
      {filtered.map((c) => (
        <CollectionRow key={c.id} collection={c} />
      ))}
      {filtered.length === 0 && (
        <div className="px-2 py-6 text-center text-xs text-pm-faint">
          {query ? "No matches." : "No collections yet."}
        </div>
      )}
    </div>
  );
}

function HistoryRow({ entry }: { entry: HistoryEntry }) {
  const { openHistoryEntry, deleteHistoryEntry } = useStore();
  return (
    <div
      onClick={() => openHistoryEntry(entry)}
      className="group flex cursor-pointer items-center gap-2 rounded py-1.5 pl-2 pr-2 hover:bg-pm-hover"
    >
      <MethodBadge method={entry.method} />
      <span className="flex-1 truncate text-xs text-pm-text" title={entry.url}>
        {entry.url.replace(/^https?:\/\//, "")}
      </span>
      {entry.status_code != null && (
        <span className="text-[10px] font-semibold" style={{ color: statusColor(entry.status_code) }}>
          {entry.status_code}
        </span>
      )}
      <span className="w-12 shrink-0 text-right text-[10px] text-pm-faint group-hover:hidden">
        {relativeTime(entry.created_at)}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          deleteHistoryEntry(entry.id);
        }}
        className="hidden text-pm-faint hover:text-red-500 group-hover:block"
      >
        <TrashIcon size={13} />
      </button>
    </div>
  );
}

function HistoryPanel({ query }: { query: string }) {
  const { history, clearHistory } = useStore();
  const filtered = query
    ? history.filter((h) => h.url.toLowerCase().includes(query.toLowerCase()))
    : history;

  return (
    <div className="flex-1 overflow-auto px-2 py-1">
      <div className="mb-1 flex items-center justify-between px-1 py-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-pm-muted">History</span>
        {history.length > 0 && (
          <button
            onClick={() => confirm("Clear all history?") && clearHistory()}
            title="Clear history"
            className="rounded p-1 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
          >
            <TrashIcon size={14} />
          </button>
        )}
      </div>
      {filtered.map((h) => (
        <HistoryRow key={h.id} entry={h} />
      ))}
      {filtered.length === 0 && (
        <div className="px-2 py-6 text-center text-xs text-pm-faint">
          {query ? "No matches." : "No history yet."}
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const sidebarTab = useStore((s) => s.sidebarTab);
  const [query, setQuery] = useState("");

  return (
    <div className="flex h-full flex-col bg-pm-sidebar">
      <div className="flex items-center gap-2 border-b border-pm-border px-3 py-2.5">
        {sidebarTab === "collections" ? (
          <CollectionIcon size={15} className="text-pm-orange" />
        ) : (
          <ClockIcon size={15} className="text-pm-orange" />
        )}
        <span className="text-sm font-semibold capitalize text-pm-text">{sidebarTab}</span>
      </div>

      <div className="border-b border-pm-border p-2">
        <div className="flex items-center gap-2 rounded border border-pm-border bg-pm-bg px-2 py-1.5">
          <SearchIcon size={13} className="text-pm-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={sidebarTab === "collections" ? "Search requests" : "Search history"}
            className="flex-1 bg-transparent text-xs text-pm-text placeholder:text-pm-faint focus:outline-none"
          />
        </div>
      </div>

      {sidebarTab === "collections" ? (
        <CollectionsPanel query={query} />
      ) : (
        <HistoryPanel query={query} />
      )}
    </div>
  );
}

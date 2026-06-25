// Global application state (Zustand). Holds the persisted entities (collections,
// environments, history) plus ephemeral UI state (open tabs, toasts, theme, modals).

import { create } from "zustand";
import { api } from "./api";
import { collectionToPostman, postmanToCollection } from "./postman";
import type {
  Collection,
  Environment,
  HistoryEntry,
  KeyValue,
  RequestSpec,
  RunResponse,
  SavedRequest,
  Variable,
} from "./types";
import {
  buildUrlFromParams,
  createEmptyRequest,
  downloadJson,
  genId,
  paramsFromUrl,
  toRequestSpec,
} from "./utils";

const TABS_STORAGE_KEY = "pm-tabs";

export type BuilderTab = "params" | "authorization" | "headers" | "body";
export type ResponseTab = "body" | "headers";
export type SidebarTab = "collections" | "history";
export type Theme = "light" | "dark";

export interface Tab {
  id: string;
  name: string;
  request: RequestSpec;
  response: RunResponse | null;
  loading: boolean;
  savedRequestId: number | null;
  collectionId: number | null;
  builderTab: BuilderTab;
  responseTab: ResponseTab;
  dirty: boolean;
}

export interface Toast {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface AppState {
  // Data
  collections: Collection[];
  environments: Environment[];
  history: HistoryEntry[];
  loadingData: boolean;

  // Tabs
  tabs: Tab[];
  activeTabId: string | null;

  // UI
  sidebarTab: SidebarTab;
  theme: Theme;
  toasts: Toast[];
  saveModal: { open: boolean; tabId: string | null };
  envModalOpen: boolean;
  codeModalOpen: boolean;
  comingSoon: { open: boolean; title: string };

  // Lifecycle
  init: () => Promise<void>;
  refreshCollections: () => Promise<void>;
  refreshEnvironments: () => Promise<void>;
  refreshHistory: () => Promise<void>;

  // Tabs
  newTab: () => void;
  openSavedRequest: (req: SavedRequest) => void;
  openHistoryEntry: (entry: HistoryEntry) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  patchRequest: (id: string, patch: Partial<RequestSpec>) => void;
  setUrl: (id: string, url: string) => void;
  setParams: (id: string, params: KeyValue[]) => void;
  setBuilderTab: (id: string, tab: BuilderTab) => void;
  setResponseTab: (id: string, tab: ResponseTab) => void;
  send: (id: string) => Promise<void>;

  // Collections / requests
  createCollection: (name: string) => Promise<void>;
  renameCollection: (id: number, name: string) => Promise<void>;
  deleteCollection: (id: number) => Promise<void>;
  createFolder: (collectionId: number, name: string) => Promise<void>;
  deleteFolder: (id: number) => Promise<void>;
  saveRequest: (tabId: string, opts?: { collectionId: number; name: string }) => Promise<void>;
  deleteSavedRequest: (id: number) => Promise<void>;
  exportCollection: (id: number) => void;
  importPostmanCollection: (data: unknown) => Promise<void>;

  // Environments
  activeEnvironment: () => Environment | undefined;
  setActiveEnvironment: (id: number | null) => Promise<void>;
  createEnvironment: (name: string, variables: Variable[]) => Promise<Environment | undefined>;
  updateEnvironment: (id: number, body: { name?: string; variables?: Variable[] }) => Promise<void>;
  deleteEnvironment: (id: number) => Promise<void>;

  // History
  clearHistory: () => Promise<void>;
  deleteHistoryEntry: (id: number) => Promise<void>;

  // UI
  setSidebarTab: (tab: SidebarTab) => void;
  toggleTheme: () => void;
  pushToast: (type: Toast["type"], message: string) => void;
  dismissToast: (id: string) => void;
  openSaveModal: (tabId: string) => void;
  closeSaveModal: () => void;
  setEnvModalOpen: (open: boolean) => void;
  setCodeModalOpen: (open: boolean) => void;
  openComingSoon: (title: string) => void;
  closeComingSoon: () => void;
}

// ---- Tab draft persistence (survives refresh) ----------------------------- //
function persistTabs(tabs: Tab[], activeTabId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const slim = tabs.map((t) => ({ ...t, response: null, loading: false }));
    localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify({ tabs: slim, activeTabId }));
  } catch {
    /* quota / serialization issues are non-fatal */
  }
}

function loadPersistedTabs(): { tabs: Tab[]; activeTabId: string | null } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(TABS_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!Array.isArray(data?.tabs) || data.tabs.length === 0) return null;
    const tabs = data.tabs.map((t: Partial<Tab>) =>
      makeTab({ ...t, request: toRequestSpec(t.request ?? {}), response: null, loading: false }),
    );
    return { tabs, activeTabId: data.activeTabId ?? tabs[0].id };
  } catch {
    return null;
  }
}

function makeTab(seed?: Partial<Tab>): Tab {
  return {
    id: genId(),
    name: "Untitled Request",
    request: createEmptyRequest(),
    response: null,
    loading: false,
    savedRequestId: null,
    collectionId: null,
    builderTab: "params",
    responseTab: "body",
    dirty: false,
    ...seed,
  };
}

export const useStore = create<AppState>((set, get) => {
  const updateTab = (id: string, updater: (tab: Tab) => Tab) =>
    set((state) => ({ tabs: state.tabs.map((t) => (t.id === id ? updater(t) : t)) }));

  return {
    collections: [],
    environments: [],
    history: [],
    loadingData: true,

    tabs: [],
    activeTabId: null,

    sidebarTab: "collections",
    theme: "light",
    toasts: [],
    saveModal: { open: false, tabId: null },
    envModalOpen: false,
    codeModalOpen: false,
    comingSoon: { open: false, title: "" },

    // ---- Lifecycle --------------------------------------------------------- //
    init: async () => {
      // Read persisted tabs BEFORE any set() (set() triggers the persist subscriber).
      const restored = loadPersistedTabs();
      set({ loadingData: true });
      try {
        const [collections, environments, history] = await Promise.all([
          api.listCollections(),
          api.listEnvironments(),
          api.listHistory(),
        ]);
        set({ collections, environments, history, loadingData: false });
      } catch (err) {
        set({ loadingData: false });
        get().pushToast("error", `Failed to reach backend: ${(err as Error).message}`);
      }
      if (restored) {
        set({ tabs: restored.tabs, activeTabId: restored.activeTabId });
      } else if (get().tabs.length === 0) {
        get().newTab();
      }
    },
    refreshCollections: async () => set({ collections: await api.listCollections() }),
    refreshEnvironments: async () => set({ environments: await api.listEnvironments() }),
    refreshHistory: async () => set({ history: await api.listHistory() }),

    // ---- Tabs -------------------------------------------------------------- //
    newTab: () => {
      const tab = makeTab();
      set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
    },
    openSavedRequest: (req) => {
      const existing = get().tabs.find((t) => t.savedRequestId === req.id);
      if (existing) {
        set({ activeTabId: existing.id });
        return;
      }
      const tab = makeTab({
        name: req.name,
        request: toRequestSpec(req),
        savedRequestId: req.id,
        collectionId: req.collection_id,
      });
      set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
    },
    openHistoryEntry: (entry) => {
      const tab = makeTab({
        name: entry.name || `${entry.method} ${entry.url}`,
        request: toRequestSpec(entry.request),
      });
      set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
    },
    closeTab: (id) => {
      const { tabs, activeTabId } = get();
      const index = tabs.findIndex((t) => t.id === id);
      const remaining = tabs.filter((t) => t.id !== id);
      let nextActive = activeTabId;
      if (activeTabId === id) {
        const neighbour = remaining[index] || remaining[index - 1];
        nextActive = neighbour ? neighbour.id : null;
      }
      set({ tabs: remaining, activeTabId: nextActive });
      if (remaining.length === 0) get().newTab();
    },
    setActiveTab: (id) => set({ activeTabId: id }),
    patchRequest: (id, patch) =>
      updateTab(id, (t) => ({ ...t, request: { ...t.request, ...patch }, dirty: true })),
    setUrl: (id, url) =>
      updateTab(id, (t) => ({
        ...t,
        // Typing in the URL bar updates the params table but leaves the URL as-is.
        request: { ...t.request, url, params: paramsFromUrl(url) },
        dirty: true,
      })),
    setParams: (id, params) =>
      updateTab(id, (t) => ({
        ...t,
        // Editing the params table rewrites the URL query string.
        request: { ...t.request, params, url: buildUrlFromParams(t.request.url, params) },
        dirty: true,
      })),
    setBuilderTab: (id, builderTab) => updateTab(id, (t) => ({ ...t, builderTab })),
    setResponseTab: (id, responseTab) => updateTab(id, (t) => ({ ...t, responseTab })),

    send: async (id) => {
      const tab = get().tabs.find((t) => t.id === id);
      if (!tab) return;
      if (!tab.request.url.trim()) {
        get().pushToast("error", "Enter a request URL first.");
        return;
      }
      updateTab(id, (t) => ({ ...t, loading: true }));
      try {
        const response = await api.run({ ...tab.request, name: tab.name });
        updateTab(id, (t) => ({ ...t, loading: false, response, responseTab: "body" }));
        if (!response.success && response.error) {
          get().pushToast("error", response.error);
        }
        get().refreshHistory();
      } catch (err) {
        updateTab(id, (t) => ({ ...t, loading: false }));
        get().pushToast("error", `Request failed: ${(err as Error).message}`);
      }
    },

    // ---- Collections / requests ------------------------------------------- //
    createCollection: async (name) => {
      await api.createCollection({ name });
      await get().refreshCollections();
      get().pushToast("success", `Collection “${name}” created.`);
    },
    renameCollection: async (id, name) => {
      await api.updateCollection(id, { name });
      await get().refreshCollections();
    },
    deleteCollection: async (id) => {
      await api.deleteCollection(id);
      await get().refreshCollections();
      get().pushToast("info", "Collection deleted.");
    },
    createFolder: async (collectionId, name) => {
      await api.createFolder({ collection_id: collectionId, name });
      await get().refreshCollections();
    },
    deleteFolder: async (id) => {
      await api.deleteFolder(id);
      await get().refreshCollections();
    },
    saveRequest: async (tabId, opts) => {
      const tab = get().tabs.find((t) => t.id === tabId);
      if (!tab) return;
      try {
        if (tab.savedRequestId && !opts) {
          await api.updateRequest(tab.savedRequestId, { ...tab.request, name: tab.name });
          updateTab(tabId, (t) => ({ ...t, dirty: false }));
          get().pushToast("success", "Request saved.");
        } else if (opts) {
          const created = await api.createRequest({
            collection_id: opts.collectionId,
            name: opts.name,
            ...tab.request,
          });
          updateTab(tabId, (t) => ({
            ...t,
            name: created.name,
            savedRequestId: created.id,
            collectionId: created.collection_id,
            dirty: false,
          }));
          get().pushToast("success", `Saved “${created.name}”.`);
        }
        await get().refreshCollections();
      } catch (err) {
        get().pushToast("error", `Save failed: ${(err as Error).message}`);
      }
    },
    deleteSavedRequest: async (id) => {
      await api.deleteRequest(id);
      await get().refreshCollections();
      set((s) => ({
        tabs: s.tabs.map((t) =>
          t.savedRequestId === id ? { ...t, savedRequestId: null, dirty: true } : t,
        ),
      }));
    },
    exportCollection: (id) => {
      const collection = get().collections.find((c) => c.id === id);
      if (!collection) return;
      const safe = collection.name.replace(/[^\w.-]+/g, "_");
      downloadJson(`${safe}.postman_collection.json`, collectionToPostman(collection));
      get().pushToast("success", `Exported “${collection.name}”.`);
    },
    importPostmanCollection: async (data) => {
      try {
        const parsed = postmanToCollection(data);
        const collection = await api.createCollection({ name: parsed.name });
        const folderIds = new Map<string, number>();
        for (const folderName of parsed.folderNames) {
          const folder = await api.createFolder({ collection_id: collection.id, name: folderName });
          folderIds.set(folderName, folder.id);
        }
        for (let i = 0; i < parsed.requests.length; i++) {
          const { name, folderName, ...spec } = parsed.requests[i];
          await api.createRequest({
            collection_id: collection.id,
            folder_id: folderName ? (folderIds.get(folderName) ?? null) : null,
            name,
            sort_order: i,
            ...spec,
          });
        }
        await get().refreshCollections();
        get().pushToast("success", `Imported “${parsed.name}” (${parsed.requests.length} requests).`);
      } catch (err) {
        get().pushToast("error", `Import failed: ${(err as Error).message}`);
      }
    },

    // ---- Environments ------------------------------------------------------ //
    activeEnvironment: () => get().environments.find((e) => e.is_active),
    setActiveEnvironment: async (id) => {
      const current = get().environments.find((e) => e.is_active);
      if (id === null) {
        if (current) await api.updateEnvironment(current.id, { is_active: false });
      } else {
        await api.updateEnvironment(id, { is_active: true });
      }
      await get().refreshEnvironments();
    },
    createEnvironment: async (name, variables) => {
      try {
        const env = await api.createEnvironment({ name, variables });
        await get().refreshEnvironments();
        get().pushToast("success", `Environment “${name}” created.`);
        return env;
      } catch (err) {
        get().pushToast("error", `Failed: ${(err as Error).message}`);
        return undefined;
      }
    },
    updateEnvironment: async (id, body) => {
      await api.updateEnvironment(id, body);
      await get().refreshEnvironments();
      get().pushToast("success", "Environment saved.");
    },
    deleteEnvironment: async (id) => {
      await api.deleteEnvironment(id);
      await get().refreshEnvironments();
      get().pushToast("info", "Environment deleted.");
    },

    // ---- History ----------------------------------------------------------- //
    clearHistory: async () => {
      await api.clearHistory();
      await get().refreshHistory();
    },
    deleteHistoryEntry: async (id) => {
      await api.deleteHistoryEntry(id);
      await get().refreshHistory();
    },

    // ---- UI ---------------------------------------------------------------- //
    setSidebarTab: (sidebarTab) => set({ sidebarTab }),
    toggleTheme: () => {
      const theme: Theme = get().theme === "light" ? "dark" : "light";
      set({ theme });
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", theme === "dark");
        try {
          localStorage.setItem("pm-theme", theme);
        } catch {
          /* ignore */
        }
      }
    },
    pushToast: (type, message) => {
      const toast: Toast = { id: genId(), type, message };
      set((s) => ({ toasts: [...s.toasts, toast] }));
      setTimeout(() => get().dismissToast(toast.id), 3800);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    openSaveModal: (tabId) => set({ saveModal: { open: true, tabId } }),
    closeSaveModal: () => set({ saveModal: { open: false, tabId: null } }),
    setEnvModalOpen: (envModalOpen) => set({ envModalOpen }),
    setCodeModalOpen: (codeModalOpen) => set({ codeModalOpen }),
    openComingSoon: (title) => set({ comingSoon: { open: true, title } }),
    closeComingSoon: () => set({ comingSoon: { open: false, title: "" } }),
  };
});

// Persist open-tab drafts (without responses) on every change so a refresh
// restores your work. init() reads them back before its first set().
if (typeof window !== "undefined") {
  useStore.subscribe((state) => persistTabs(state.tabs, state.activeTabId));
}

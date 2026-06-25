// Thin typed wrapper around the backend REST API.

import type {
  Collection,
  Environment,
  Folder,
  HistoryEntry,
  RequestSpec,
  RunResponse,
  SavedRequest,
  Variable,
} from "./types";

function resolveBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!raw) return "http://localhost:8000";
  // Render's `fromService` wiring provides a bare host; add a scheme if missing.
  const withScheme = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  return withScheme.replace(/\/$/, "");
}

const BASE_URL = resolveBaseUrl();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      detail = data?.detail ?? detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(`${res.status} ${detail}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  // ---- Collections ---------------------------------------------------------
  listCollections: () => request<Collection[]>("/api/collections"),
  createCollection: (body: { name: string; description?: string | null }) =>
    request<Collection>("/api/collections", { method: "POST", body: JSON.stringify(body) }),
  updateCollection: (id: number, body: { name?: string; description?: string | null }) =>
    request<Collection>(`/api/collections/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteCollection: (id: number) =>
    request<void>(`/api/collections/${id}`, { method: "DELETE" }),

  // ---- Folders -------------------------------------------------------------
  createFolder: (body: { collection_id: number; name: string; parent_id?: number | null }) =>
    request<Folder>("/api/folders", { method: "POST", body: JSON.stringify(body) }),
  updateFolder: (id: number, body: { name?: string; parent_id?: number | null }) =>
    request<Folder>(`/api/folders/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteFolder: (id: number) => request<void>(`/api/folders/${id}`, { method: "DELETE" }),

  // ---- Saved requests ------------------------------------------------------
  createRequest: (
    body: Partial<RequestSpec> & {
      collection_id: number;
      folder_id?: number | null;
      name: string;
      sort_order?: number;
    },
  ) => request<SavedRequest>("/api/requests", { method: "POST", body: JSON.stringify(body) }),
  updateRequest: (id: number, body: Partial<SavedRequest>) =>
    request<SavedRequest>(`/api/requests/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteRequest: (id: number) => request<void>(`/api/requests/${id}`, { method: "DELETE" }),

  // ---- Environments --------------------------------------------------------
  listEnvironments: () => request<Environment[]>("/api/environments"),
  createEnvironment: (body: { name: string; variables: Variable[] }) =>
    request<Environment>("/api/environments", { method: "POST", body: JSON.stringify(body) }),
  updateEnvironment: (
    id: number,
    body: { name?: string; is_active?: boolean; variables?: Variable[] },
  ) => request<Environment>(`/api/environments/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteEnvironment: (id: number) =>
    request<void>(`/api/environments/${id}`, { method: "DELETE" }),

  // ---- History -------------------------------------------------------------
  listHistory: () => request<HistoryEntry[]>("/api/history"),
  clearHistory: () => request<void>("/api/history", { method: "DELETE" }),
  deleteHistoryEntry: (id: number) =>
    request<void>(`/api/history/${id}`, { method: "DELETE" }),

  // ---- Runner --------------------------------------------------------------
  run: (body: RequestSpec & { environment_id?: number | null; name?: string | null }) =>
    request<RunResponse>("/api/run", { method: "POST", body: JSON.stringify(body) }),
};

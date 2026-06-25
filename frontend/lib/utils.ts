// Formatting, color, JSON highlighting and URL <-> query-param sync helpers.

import type { KeyValue, RequestSpec } from "./types";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function genId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}

const METHOD_COLORS: Record<string, string> = {
  GET: "#16a34a",
  POST: "#d97706",
  PUT: "#2563eb",
  PATCH: "#7c3aed",
  DELETE: "#dc2626",
  HEAD: "#0891b2",
  OPTIONS: "#6b7280",
};

export function methodColor(method: string): string {
  return METHOD_COLORS[method.toUpperCase()] ?? "#6b7280";
}

export function statusColor(status: number | null): string {
  if (status == null) return "#6b7280";
  if (status >= 200 && status < 300) return "#16a34a";
  if (status >= 300 && status < 400) return "#0891b2";
  if (status >= 400 && status < 500) return "#d97706";
  return "#dc2626";
}

export function formatBytes(bytes: number | null): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTime(ms: number | null): string {
  if (ms == null) return "—";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function relativeTime(iso: string): string {
  const then = new Date(iso.endsWith("Z") ? iso : `${iso}Z`).getTime();
  const diff = Date.now() - then;
  if (Number.isNaN(diff)) return "";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/** Pretty-print a JSON string, or return null if it isn't valid JSON. */
export function prettyJson(text: string): string | null {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return null;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const JSON_TOKEN =
  /("(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false)\b|\bnull\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

/** Wrap JSON tokens in classed spans for syntax highlighting (returns HTML). */
export function highlightJson(json: string): string {
  return json.replace(JSON_TOKEN, (match) => {
    let cls = "tok-number";
    if (match.startsWith('"')) {
      cls = match.trimEnd().endsWith(":") ? "tok-key" : "tok-string";
    } else if (match === "true" || match === "false") {
      cls = "tok-boolean";
    } else if (match === "null") {
      cls = "tok-null";
    }
    return `<span class="${cls}">${escapeHtml(match)}</span>`;
  });
}

export function isJsonContentType(contentType: string | null): boolean {
  return !!contentType && /json/i.test(contentType);
}

/** Client-side preview of `{{variable}}` substitution (mirrors the backend resolver). */
export function resolveVarsPreview(text: string, vars: Record<string, string>): string {
  if (!text || !text.includes("{{")) return text;
  return text.replace(/\{\{\s*([^}\s]+)\s*\}\}/g, (m, key) => (key in vars ? vars[key] : m));
}

/** Trigger a browser download of an object as a pretty-printed JSON file. */
export function downloadJson(filename: string, data: unknown): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

// ---- URL <-> query param synchronisation ---------------------------------- //

export function paramsFromUrl(url: string): KeyValue[] {
  const qIndex = url.indexOf("?");
  if (qIndex === -1) return [];
  let query = url.slice(qIndex + 1);
  const hashIndex = query.indexOf("#");
  if (hashIndex !== -1) query = query.slice(0, hashIndex);
  if (!query) return [];

  return query.split("&").map((segment) => {
    const eq = segment.indexOf("=");
    const rawKey = eq === -1 ? segment : segment.slice(0, eq);
    const rawValue = eq === -1 ? "" : segment.slice(eq + 1);
    return { key: safeDecode(rawKey), value: safeDecode(rawValue), enabled: true };
  });
}

export function buildUrlFromParams(url: string, params: KeyValue[]): string {
  const base = url.split("?")[0];
  const active = params.filter((p) => p.enabled && p.key !== "");
  if (active.length === 0) return base;
  const query = active
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join("&");
  return `${base}?${query}`;
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    return s;
  }
}

// ---- Factories ------------------------------------------------------------- //

export function createEmptyRequest(): RequestSpec {
  return {
    method: "GET",
    url: "",
    params: [],
    headers: [],
    auth_type: "none",
    auth: {},
    body_mode: "none",
    body_raw: "",
    body_raw_language: "json",
    body_form_data: [],
    body_urlencoded: [],
  };
}

/** Pull a RequestSpec out of any partial (e.g. a saved request or history snapshot). */
export function toRequestSpec(source: Partial<RequestSpec>): RequestSpec {
  const base = createEmptyRequest();
  return {
    ...base,
    ...source,
    params: source.params ?? [],
    headers: source.headers ?? [],
    auth: source.auth ?? {},
    body_form_data: source.body_form_data ?? [],
    body_urlencoded: source.body_urlencoded ?? [],
  };
}

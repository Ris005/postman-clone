// Import / export Postman Collection v2.1 JSON.
// Export: our Collection -> Postman schema. Import: Postman JSON -> a flat list
// of requests (with an optional folder name) the store can persist via the API.

import type { AuthType, BodyMode, Collection, KeyValue, RawLanguage, RequestSpec, SavedRequest } from "./types";

const SCHEMA_V21 = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";

// --------------------------------------------------------------------------- //
// Export
// --------------------------------------------------------------------------- //
function urlToPostman(url: string, params: KeyValue[]) {
  return {
    raw: url,
    query: params.filter((p) => p.key).map((p) => ({ key: p.key, value: p.value, disabled: !p.enabled })),
  };
}

function bodyToPostman(req: SavedRequest) {
  if (req.body_mode === "raw" && req.body_raw) {
    return { mode: "raw", raw: req.body_raw, options: { raw: { language: req.body_raw_language } } };
  }
  if (req.body_mode === "x-www-form-urlencoded") {
    return {
      mode: "urlencoded",
      urlencoded: req.body_urlencoded.map((f) => ({ key: f.key, value: f.value, disabled: !f.enabled })),
    };
  }
  if (req.body_mode === "form-data") {
    return {
      mode: "formdata",
      formdata: req.body_form_data.map((f) => ({ key: f.key, value: f.value, type: "text", disabled: !f.enabled })),
    };
  }
  return undefined;
}

function authToPostman(req: SavedRequest) {
  if (req.auth_type === "bearer") {
    return { type: "bearer", bearer: [{ key: "token", value: req.auth.token ?? "", type: "string" }] };
  }
  if (req.auth_type === "basic") {
    return {
      type: "basic",
      basic: [
        { key: "username", value: req.auth.username ?? "", type: "string" },
        { key: "password", value: req.auth.password ?? "", type: "string" },
      ],
    };
  }
  return undefined;
}

function requestToItem(req: SavedRequest) {
  return {
    name: req.name,
    request: {
      method: req.method,
      header: req.headers.filter((h) => h.key).map((h) => ({ key: h.key, value: h.value, disabled: !h.enabled })),
      url: urlToPostman(req.url, req.params),
      body: bodyToPostman(req),
      auth: authToPostman(req),
    },
  };
}

export function collectionToPostman(collection: Collection) {
  const rootRequests = collection.requests.filter((r) => r.folder_id === null).map(requestToItem);
  const folderItems = collection.folders.map((folder) => ({
    name: folder.name,
    item: collection.requests.filter((r) => r.folder_id === folder.id).map(requestToItem),
  }));
  return {
    info: {
      name: collection.name,
      description: collection.description ?? undefined,
      schema: SCHEMA_V21,
    },
    item: [...folderItems, ...rootRequests],
  };
}

// --------------------------------------------------------------------------- //
// Import
// --------------------------------------------------------------------------- //
export interface ParsedRequest extends RequestSpec {
  name: string;
  folderName: string | null;
}

export interface ParsedCollection {
  name: string;
  folderNames: string[];
  requests: ParsedRequest[];
}

function kvList(items: any[]): KeyValue[] {
  return (items ?? []).map((i) => ({ key: i?.key ?? "", value: i?.value ?? "", enabled: !i?.disabled }));
}

function parseUrl(u: any): { url: string; params: KeyValue[] } {
  if (!u) return { url: "", params: [] };
  if (typeof u === "string") return { url: u, params: [] };
  return { url: u.raw ?? "", params: kvList(u.query) };
}

interface ParsedBody {
  body_mode: BodyMode;
  body_raw: string;
  body_raw_language: RawLanguage;
  body_form_data: KeyValue[];
  body_urlencoded: KeyValue[];
}

function parseBody(b: any): ParsedBody {
  const base: ParsedBody = {
    body_mode: "none",
    body_raw: "",
    body_raw_language: "json",
    body_form_data: [],
    body_urlencoded: [],
  };
  if (!b?.mode) return base;
  if (b.mode === "raw") {
    return { ...base, body_mode: "raw", body_raw: b.raw ?? "", body_raw_language: b.options?.raw?.language ?? "json" };
  }
  if (b.mode === "urlencoded") {
    return { ...base, body_mode: "x-www-form-urlencoded", body_urlencoded: kvList(b.urlencoded) };
  }
  if (b.mode === "formdata") {
    return { ...base, body_mode: "form-data", body_form_data: kvList(b.formdata) };
  }
  return base;
}

function parseAuth(a: any): { auth_type: AuthType; auth: Record<string, string> } {
  if (a?.type === "bearer") {
    const token = (a.bearer ?? []).find((x: any) => x.key === "token")?.value ?? "";
    return { auth_type: "bearer", auth: { token } };
  }
  if (a?.type === "basic") {
    const username = (a.basic ?? []).find((x: any) => x.key === "username")?.value ?? "";
    const password = (a.basic ?? []).find((x: any) => x.key === "password")?.value ?? "";
    return { auth_type: "basic", auth: { username, password } };
  }
  return { auth_type: "none", auth: {} };
}

function itemToRequest(item: any, folderName: string | null): ParsedRequest | null {
  if (!item?.request) return null;
  const req = item.request;
  const { url, params } = parseUrl(req.url);
  return {
    name: item.name ?? "Imported Request",
    folderName,
    method: (req.method ?? "GET").toUpperCase(),
    url,
    params,
    headers: kvList(req.header),
    ...parseAuth(req.auth),
    ...parseBody(req.body),
  };
}

export function postmanToCollection(data: any): ParsedCollection {
  const name = data?.info?.name ?? "Imported Collection";
  const requests: ParsedRequest[] = [];
  const folderNames: string[] = [];

  const walk = (items: any[], folderName: string | null) => {
    for (const item of items ?? []) {
      if (Array.isArray(item?.item)) {
        const fname = item.name ?? folderName;
        if (fname && !folderNames.includes(fname)) folderNames.push(fname);
        walk(item.item, fname); // nested folders are flattened to their nearest named folder
      } else {
        const parsed = itemToRequest(item, folderName);
        if (parsed) requests.push(parsed);
      }
    }
  };
  walk(data?.item, null);

  return { name, folderNames, requests };
}

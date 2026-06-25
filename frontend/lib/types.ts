// Shared types. Field names mirror the backend JSON contract (snake_case) so no
// mapping layer is needed between the API and the UI.

export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export const HTTP_METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
];

export type AuthType = "none" | "bearer" | "basic";
export type BodyMode = "none" | "raw" | "form-data" | "x-www-form-urlencoded";
export type RawLanguage = "json" | "text" | "xml" | "html";

export interface KeyValue {
  key: string;
  value: string;
  enabled: boolean;
}

/** The full definition of an HTTP request — shared by saved requests and the runner. */
export interface RequestSpec {
  method: string;
  url: string;
  params: KeyValue[];
  headers: KeyValue[];
  auth_type: AuthType;
  auth: Record<string, string>;
  body_mode: BodyMode;
  body_raw: string;
  body_raw_language: RawLanguage;
  body_form_data: KeyValue[];
  body_urlencoded: KeyValue[];
}

export interface SavedRequest extends RequestSpec {
  id: number;
  collection_id: number;
  folder_id: number | null;
  name: string;
  sort_order: number;
  created_at: string;
  updated_at: string | null;
}

export interface Folder {
  id: number;
  collection_id: number;
  parent_id: number | null;
  name: string;
  created_at: string;
}

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string | null;
  folders: Folder[];
  requests: SavedRequest[];
}

export interface Variable {
  id?: number;
  key: string;
  value: string;
  enabled: boolean;
}

export interface Environment {
  id: number;
  name: string;
  is_active: boolean;
  variables: Variable[];
  created_at: string;
  updated_at: string | null;
}

export interface ResponseHeader {
  key: string;
  value: string;
}

export interface RunResponse {
  success: boolean;
  status_code: number | null;
  status_text: string | null;
  response_time_ms: number | null;
  response_size: number | null;
  headers: ResponseHeader[];
  body: string | null;
  content_type: string | null;
  resolved_url: string | null;
  error: string | null;
  history_id: number | null;
}

export interface HistoryEntry {
  id: number;
  name: string | null;
  method: string;
  url: string;
  request: Partial<RequestSpec> & { environment_id?: number | null };
  success: boolean;
  status_code: number | null;
  status_text: string | null;
  error: string | null;
  response_time_ms: number | null;
  response_size: number | null;
  response: { headers: ResponseHeader[]; body: string | null; content_type: string | null } | null;
  created_at: string;
}

// Generate runnable code snippets (cURL / JS fetch / Python requests) from a
// request spec. Variables are resolved against the active environment so the
// snippet is copy-paste runnable, mirroring Postman's "Code" panel.

import type { RequestSpec } from "./types";
import { resolveVarsPreview } from "./utils";

export type SnippetLang = "curl" | "fetch" | "python";

const CONTENT_TYPES: Record<string, string> = {
  json: "application/json",
  xml: "application/xml",
  html: "text/html",
  text: "text/plain",
};

interface Normalized {
  method: string;
  url: string;
  headers: [string, string][];
  rawBody: string | null;
  formFields: [string, string][];
  bodyKind: "none" | "raw" | "urlencoded" | "form-data";
}

function normalize(req: RequestSpec, vars: Record<string, string>): Normalized {
  const r = (s: string) => resolveVarsPreview(s ?? "", vars);

  let url = r(req.url);
  const params = req.params
    .filter((p) => p.enabled && p.key)
    .map((p) => [r(p.key), r(p.value)] as [string, string]);
  if (params.length) {
    const qs = params.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
    url = `${url.split("?")[0]}?${qs}`;
  }

  const headers: [string, string][] = req.headers
    .filter((h) => h.enabled && h.key)
    .map((h) => [r(h.key), r(h.value)]);

  if (req.auth_type === "bearer" && req.auth.token) {
    headers.push(["Authorization", `Bearer ${r(req.auth.token)}`]);
  } else if (req.auth_type === "basic") {
    const token = toBase64(`${r(req.auth.username ?? "")}:${r(req.auth.password ?? "")}`);
    headers.push(["Authorization", `Basic ${token}`]);
  }

  let rawBody: string | null = null;
  let formFields: [string, string][] = [];
  let bodyKind: Normalized["bodyKind"] = "none";

  if (req.body_mode === "raw" && req.body_raw) {
    rawBody = r(req.body_raw);
    bodyKind = "raw";
    if (!headers.some(([k]) => k.toLowerCase() === "content-type")) {
      headers.push(["Content-Type", CONTENT_TYPES[req.body_raw_language] ?? "text/plain"]);
    }
  } else if (req.body_mode === "x-www-form-urlencoded") {
    bodyKind = "urlencoded";
    formFields = req.body_urlencoded.filter((f) => f.enabled && f.key).map((f) => [r(f.key), r(f.value)]);
  } else if (req.body_mode === "form-data") {
    bodyKind = "form-data";
    formFields = req.body_form_data.filter((f) => f.enabled && f.key).map((f) => [r(f.key), r(f.value)]);
  }

  return { method: req.method.toUpperCase(), url, headers, rawBody, formFields, bodyKind };
}

function toBase64(s: string): string {
  if (typeof btoa !== "undefined") return btoa(unescape(encodeURIComponent(s)));
  return s;
}

function toCurl(n: Normalized): string {
  const lines = [`curl --location --request ${n.method} '${n.url}'`];
  for (const [k, v] of n.headers) lines.push(`--header '${k}: ${v}'`);
  if (n.bodyKind === "raw" && n.rawBody != null) {
    lines.push(`--data-raw '${n.rawBody.replace(/'/g, "'\\''")}'`);
  } else if (n.bodyKind === "urlencoded") {
    for (const [k, v] of n.formFields) lines.push(`--data-urlencode '${k}=${v}'`);
  } else if (n.bodyKind === "form-data") {
    for (const [k, v] of n.formFields) lines.push(`--form '${k}=${v}'`);
  }
  return lines.join(" \\\n  ");
}

function toFetch(n: Normalized): string {
  const headers = Object.fromEntries(n.headers);
  const headerStr = JSON.stringify(headers, null, 2).replace(/\n/g, "\n  ");

  let preamble = "";
  let bodyLine = "";
  if (n.bodyKind === "raw" && n.rawBody != null) {
    bodyLine = `\n  body: ${JSON.stringify(n.rawBody)},`;
  } else if (n.bodyKind === "urlencoded") {
    bodyLine = `\n  body: new URLSearchParams(${JSON.stringify(Object.fromEntries(n.formFields))}),`;
  } else if (n.bodyKind === "form-data") {
    preamble =
      "const form = new FormData();\n" +
      n.formFields.map(([k, v]) => `form.append(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join("\n") +
      "\n\n";
    bodyLine = `\n  body: form,`;
  }

  return `${preamble}fetch(${JSON.stringify(n.url)}, {
  method: ${JSON.stringify(n.method)},
  headers: ${headerStr},${bodyLine}
})
  .then((res) => res.json())
  .then((data) => console.log(data))
  .catch((err) => console.error(err));`;
}

function toPython(n: Normalized): string {
  const lines = ["import requests", "", `url = ${pyStr(n.url)}`];
  lines.push(`headers = {${n.headers.map(([k, v]) => `\n    ${pyStr(k)}: ${pyStr(v)},`).join("")}\n}`);

  let kwargs = "headers=headers";
  if (n.bodyKind === "raw" && n.rawBody != null) {
    lines.push(`payload = ${pyStr(n.rawBody)}`);
    kwargs += ", data=payload";
  } else if (n.bodyKind === "urlencoded") {
    lines.push(`payload = {${n.formFields.map(([k, v]) => `\n    ${pyStr(k)}: ${pyStr(v)},`).join("")}\n}`);
    kwargs += ", data=payload";
  } else if (n.bodyKind === "form-data") {
    lines.push(`files = [${n.formFields.map(([k, v]) => `\n    (${pyStr(k)}, (None, ${pyStr(v)})),`).join("")}\n]`);
    kwargs += ", files=files";
  }

  lines.push("", `response = requests.request(${pyStr(n.method)}, url, ${kwargs})`, "print(response.text)");
  return lines.join("\n");
}

function pyStr(s: string): string {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;
}

export function generateSnippet(
  req: RequestSpec,
  lang: SnippetLang,
  vars: Record<string, string> = {},
): string {
  const n = normalize(req, vars);
  if (lang === "curl") return toCurl(n);
  if (lang === "fetch") return toFetch(n);
  return toPython(n);
}

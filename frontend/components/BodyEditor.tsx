"use client";

import type { BodyMode, RawLanguage, RequestSpec } from "@/lib/types";
import { prettyJson } from "@/lib/utils";
import { KeyValueEditor } from "./KeyValueEditor";
import { CodeEditor } from "./ui/CodeEditor";

interface Props {
  request: RequestSpec;
  onPatch: (patch: Partial<RequestSpec>) => void;
}

const MODES: { value: BodyMode; label: string }[] = [
  { value: "none", label: "none" },
  { value: "raw", label: "raw" },
  { value: "form-data", label: "form-data" },
  { value: "x-www-form-urlencoded", label: "x-www-form-urlencoded" },
];

const LANGUAGES: RawLanguage[] = ["json", "text", "xml", "html"];

export function BodyEditor({ request, onPatch }: Props) {
  const beautify = () => {
    const pretty = prettyJson(request.body_raw);
    if (pretty) onPatch({ body_raw: pretty });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-4 border-b border-pm-border px-4 py-2">
        {MODES.map((m) => (
          <label key={m.value} className="flex cursor-pointer items-center gap-1.5 text-xs text-pm-text">
            <input
              type="radio"
              name="body-mode"
              checked={request.body_mode === m.value}
              onChange={() => onPatch({ body_mode: m.value })}
              className="accent-pm-orange"
            />
            {m.label}
          </label>
        ))}

        {request.body_mode === "raw" && (
          <div className="ml-auto flex items-center gap-2">
            <select
              value={request.body_raw_language}
              onChange={(e) => onPatch({ body_raw_language: e.target.value as RawLanguage })}
              className="rounded border border-pm-border bg-pm-bg px-2 py-1 text-xs text-pm-text"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l.toUpperCase()}
                </option>
              ))}
            </select>
            {request.body_raw_language === "json" && (
              <button
                onClick={beautify}
                className="rounded border border-pm-border px-2 py-1 text-xs text-pm-muted hover:bg-pm-hover hover:text-pm-text"
              >
                Beautify
              </button>
            )}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {request.body_mode === "none" && (
          <p className="p-4 text-xs text-pm-faint">This request does not have a body.</p>
        )}

        {request.body_mode === "raw" && (
          <div className="h-full overflow-auto">
            <CodeEditor
              value={request.body_raw}
              onChange={(v) => onPatch({ body_raw: v })}
              language={request.body_raw_language}
              height="100%"
              minHeight="200px"
              placeholder={
                request.body_raw_language === "json" ? '{\n  "key": "value"\n}' : "Request body…"
              }
            />
          </div>
        )}

        {request.body_mode === "form-data" && (
          <div className="h-full overflow-auto p-4">
            <KeyValueEditor
              items={request.body_form_data}
              onChange={(body_form_data) => onPatch({ body_form_data })}
            />
          </div>
        )}

        {request.body_mode === "x-www-form-urlencoded" && (
          <div className="h-full overflow-auto p-4">
            <KeyValueEditor
              items={request.body_urlencoded}
              onChange={(body_urlencoded) => onPatch({ body_urlencoded })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

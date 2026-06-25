"use client";

import { useStore, type BuilderTab, type Tab } from "@/lib/store";
import { HTTP_METHODS, type RequestSpec } from "@/lib/types";
import { cn, methodColor, resolveVarsPreview } from "@/lib/utils";
import { AuthEditor } from "./AuthEditor";
import { BodyEditor } from "./BodyEditor";
import { KeyValueEditor } from "./KeyValueEditor";
import { CodeIcon, SaveIcon, SendIcon } from "./ui/Icons";

const SUBTABS: { key: BuilderTab; label: string }[] = [
  { key: "params", label: "Params" },
  { key: "authorization", label: "Authorization" },
  { key: "headers", label: "Headers" },
  { key: "body", label: "Body" },
];

function countActive(items: { key: string; enabled: boolean }[]): number {
  return items.filter((i) => i.enabled && i.key.trim() !== "").length;
}

export function RequestBuilder({ tab }: { tab: Tab }) {
  const { setUrl, patchRequest, setParams, setBuilderTab, send, saveRequest, openSaveModal, setCodeModalOpen } =
    useStore();
  const activeEnv = useStore((s) => s.environments.find((e) => e.is_active));
  const request = tab.request;
  const onPatch = (patch: Partial<RequestSpec>) => patchRequest(tab.id, patch);

  const envVars = Object.fromEntries(
    (activeEnv?.variables ?? []).filter((v) => v.enabled && v.key).map((v) => [v.key, v.value]),
  );
  const resolvedUrl = resolveVarsPreview(request.url, envVars);
  const showResolved = request.url.includes("{{") && resolvedUrl !== request.url;

  const handleSave = () => {
    if (tab.savedRequestId) saveRequest(tab.id);
    else openSaveModal(tab.id);
  };

  const paramCount = countActive(request.params);
  const headerCount = countActive(request.headers);
  const hasAuth = request.auth_type !== "none";
  const hasBody = request.body_mode !== "none";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Method + URL + actions */}
      <div className="flex items-center gap-2 px-3 py-3">
        <div className="flex flex-1 items-center rounded-md border border-pm-border bg-pm-bg focus-within:border-pm-orange">
          <select
            value={request.method}
            onChange={(e) => onPatch({ method: e.target.value })}
            className="cursor-pointer rounded-l-md bg-transparent py-2 pl-3 pr-2 text-xs font-bold focus:outline-none"
            style={{ color: methodColor(request.method) }}
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m} style={{ color: methodColor(m) }}>
                {m}
              </option>
            ))}
          </select>
          <div className="h-5 w-px bg-pm-border" />
          <input
            value={request.url}
            onChange={(e) => setUrl(tab.id, e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send(tab.id)}
            placeholder="Enter request URL — try {{base_url}}/posts"
            spellCheck={false}
            className="flex-1 bg-transparent px-3 py-2 font-mono text-xs text-pm-text placeholder:text-pm-faint focus:outline-none"
          />
        </div>

        <button
          onClick={() => send(tab.id)}
          disabled={tab.loading}
          className="flex items-center gap-1.5 rounded-md bg-pm-orange px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-pm-orangeDark disabled:opacity-60"
        >
          <SendIcon size={14} />
          {tab.loading ? "Sending…" : "Send"}
        </button>

        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 rounded-md border border-pm-border px-3 py-2 text-xs font-medium text-pm-text hover:bg-pm-hover"
          title="Save request (⌘S)"
        >
          <SaveIcon size={14} />
          Save
        </button>
        <button
          onClick={() => setCodeModalOpen(true)}
          className="flex items-center rounded-md border border-pm-border px-2.5 py-2 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
          title="Generate code snippet"
        >
          <CodeIcon size={15} />
        </button>
      </div>

      {/* Resolved-URL preview (when the URL references {{variables}}) */}
      {showResolved && (
        <div className="-mt-1 px-3 pb-2 font-mono text-[11px] text-pm-faint">
          <span className="text-pm-muted">→</span> {resolvedUrl}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex items-center gap-1 border-b border-pm-border px-3">
        {SUBTABS.map((st) => {
          const active = tab.builderTab === st.key;
          const badge =
            st.key === "params" && paramCount
              ? paramCount
              : st.key === "headers" && headerCount
                ? headerCount
                : null;
          const dot =
            (st.key === "authorization" && hasAuth) || (st.key === "body" && hasBody);
          return (
            <button
              key={st.key}
              onClick={() => setBuilderTab(tab.id, st.key)}
              className={cn(
                "relative -mb-px border-b-2 px-3 py-2 text-xs font-medium transition-colors",
                active
                  ? "border-pm-orange text-pm-text"
                  : "border-transparent text-pm-muted hover:text-pm-text",
              )}
            >
              {st.label}
              {badge != null && (
                <span className="ml-1.5 rounded-full bg-pm-active px-1.5 py-0.5 text-[10px] font-semibold text-pm-muted">
                  {badge}
                </span>
              )}
              {dot && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-pm-orange" />}
            </button>
          );
        })}
      </div>

      {/* Sub-tab content */}
      <div className="min-h-0 flex-1 overflow-auto">
        {tab.builderTab === "params" && (
          <div className="p-4">
            <div className="mb-2 text-xs font-semibold text-pm-muted">Query Params</div>
            <KeyValueEditor items={request.params} onChange={(p) => setParams(tab.id, p)} />
          </div>
        )}
        {tab.builderTab === "headers" && (
          <div className="p-4">
            <div className="mb-2 text-xs font-semibold text-pm-muted">Headers</div>
            <KeyValueEditor
              items={request.headers}
              onChange={(headers) => onPatch({ headers })}
              keyPlaceholder="Header"
            />
          </div>
        )}
        {tab.builderTab === "authorization" && <AuthEditor request={request} onPatch={onPatch} />}
        {tab.builderTab === "body" && <BodyEditor request={request} onPatch={onPatch} />}
      </div>
    </div>
  );
}

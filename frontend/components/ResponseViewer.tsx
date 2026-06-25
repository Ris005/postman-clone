"use client";

import { useEffect, useState } from "react";
import { useStore, type Tab } from "@/lib/store";
import { cn, formatBytes, formatTime, isJsonContentType, prettyJson, statusColor } from "@/lib/utils";
import { CodeEditor } from "./ui/CodeEditor";
import { AlertIcon, CopyIcon, SendIcon } from "./ui/Icons";

export function ResponseViewer({ tab }: { tab: Tab }) {
  const pushToast = useStore((s) => s.pushToast);
  const setResponseTab = useStore((s) => s.setResponseTab);
  const [rawView, setRawView] = useState(false);
  const response = tab.response;

  // Reset to pretty view whenever a new response arrives.
  useEffect(() => {
    setRawView(false);
  }, [response]);

  if (tab.loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-pm-muted">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-pm-border border-t-pm-orange" />
        <span className="text-xs">Sending request…</span>
      </div>
    );
  }

  if (!response) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-pm-faint">
        <SendIcon size={26} />
        <span className="text-xs">Send a request to see the response here.</span>
      </div>
    );
  }

  if (!response.success) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <AlertIcon size={26} className="text-red-500" />
        <div className="text-sm font-semibold text-pm-text">Could not send request</div>
        <div className="max-w-md text-xs text-pm-muted">{response.error}</div>
        {response.resolved_url && (
          <div className="font-mono text-[11px] text-pm-faint">{response.resolved_url}</div>
        )}
      </div>
    );
  }

  const body = response.body ?? "";
  const pretty = prettyJson(body);
  const isJson = isJsonContentType(response.content_type) || pretty !== null;
  const showPretty = !rawView && pretty !== null;
  const displayed = showPretty ? pretty! : body;

  const copyBody = async () => {
    try {
      await navigator.clipboard.writeText(body);
      pushToast("success", "Response body copied.");
    } catch {
      pushToast("error", "Clipboard unavailable.");
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Status / metrics bar */}
      <div className="flex items-center gap-4 border-b border-pm-border px-4 py-2 text-xs">
        <span
          className="rounded px-2 py-0.5 text-xs font-semibold"
          style={{
            color: statusColor(response.status_code),
            backgroundColor: `${statusColor(response.status_code)}1a`,
          }}
        >
          {response.status_code} {response.status_text}
        </span>
        <span className="text-pm-muted">
          Time <span className="font-semibold text-pm-text">{formatTime(response.response_time_ms)}</span>
        </span>
        <span className="text-pm-muted">
          Size <span className="font-semibold text-pm-text">{formatBytes(response.response_size)}</span>
        </span>
      </div>

      {/* Response tabs */}
      <div className="flex items-center gap-1 border-b border-pm-border px-3">
        {(["body", "headers"] as const).map((rt) => (
          <button
            key={rt}
            onClick={() => setResponseTab(tab.id, rt)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-xs font-medium capitalize transition-colors",
              tab.responseTab === rt
                ? "border-pm-orange text-pm-text"
                : "border-transparent text-pm-muted hover:text-pm-text",
            )}
          >
            {rt}
            {rt === "headers" && (
              <span className="ml-1.5 rounded-full bg-pm-active px-1.5 py-0.5 text-[10px] font-semibold text-pm-muted">
                {response.headers.length}
              </span>
            )}
          </button>
        ))}

        {tab.responseTab === "body" && (
          <div className="ml-auto flex items-center gap-1 py-1">
            {pretty !== null && (
              <div className="flex overflow-hidden rounded border border-pm-border text-[11px]">
                <button
                  onClick={() => setRawView(false)}
                  className={cn("px-2 py-0.5", !rawView ? "bg-pm-active text-pm-text" : "text-pm-muted")}
                >
                  Pretty
                </button>
                <button
                  onClick={() => setRawView(true)}
                  className={cn("px-2 py-0.5", rawView ? "bg-pm-active text-pm-text" : "text-pm-muted")}
                >
                  Raw
                </button>
              </div>
            )}
            <button
              onClick={copyBody}
              className="rounded p-1 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
              title="Copy body"
            >
              <CopyIcon size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Response content */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab.responseTab === "body" ? (
          body === "" ? (
            <div className="p-4 text-xs text-pm-faint">Empty response body.</div>
          ) : (
            <CodeEditor value={displayed} readOnly language={isJson ? "json" : "text"} height="100%" />
          )
        ) : (
          <div className="h-full overflow-auto">
            <table className="w-full text-xs">
              <tbody>
                {response.headers.map((h, i) => (
                  <tr key={i} className="border-b border-pm-border">
                    <td className="w-1/3 px-4 py-1.5 font-mono font-semibold text-pm-text">{h.key}</td>
                    <td className="px-4 py-1.5 font-mono text-pm-muted">{h.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { generateSnippet, type SnippetLang } from "@/lib/codegen";
import { cn } from "@/lib/utils";
import { CodeEditor } from "./ui/CodeEditor";
import { Button, Modal } from "./ui/Modal";
import { CopyIcon } from "./ui/Icons";

const LANGS: { key: SnippetLang; label: string }[] = [
  { key: "curl", label: "cURL" },
  { key: "fetch", label: "JavaScript — Fetch" },
  { key: "python", label: "Python — Requests" },
];

export function CodeModal() {
  const { codeModalOpen, setCodeModalOpen, pushToast } = useStore();
  const tab = useStore((s) => s.tabs.find((t) => t.id === s.activeTabId));
  const activeEnv = useStore((s) => s.environments.find((e) => e.is_active));
  const [lang, setLang] = useState<SnippetLang>("curl");

  if (!tab) return null;

  const vars = Object.fromEntries(
    (activeEnv?.variables ?? []).filter((v) => v.enabled && v.key).map((v) => [v.key, v.value]),
  );
  const snippet = generateSnippet(tab.request, lang, vars);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      pushToast("success", "Snippet copied.");
    } catch {
      pushToast("error", "Clipboard unavailable.");
    }
  };

  return (
    <Modal
      open={codeModalOpen}
      title="Generate Code"
      onClose={() => setCodeModalOpen(false)}
      width={680}
      footer={
        <>
          <Button variant="ghost" onClick={() => setCodeModalOpen(false)}>
            Close
          </Button>
          <Button variant="primary" onClick={copy}>
            <span className="flex items-center gap-1.5">
              <CopyIcon size={13} /> Copy
            </span>
          </Button>
        </>
      }
    >
      <div className="flex gap-1 border-b border-pm-border pb-2">
        {LANGS.map((l) => (
          <button
            key={l.key}
            onClick={() => setLang(l.key)}
            className={cn(
              "rounded px-3 py-1.5 text-xs font-medium transition-colors",
              lang === l.key ? "bg-pm-active text-pm-text" : "text-pm-muted hover:bg-pm-hover",
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
      <div className="mt-3 overflow-hidden rounded border border-pm-border">
        <CodeEditor value={snippet} readOnly language="text" minHeight="260px" />
      </div>
    </Modal>
  );
}

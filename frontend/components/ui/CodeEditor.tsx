"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { json } from "@codemirror/lang-json";
import { html } from "@codemirror/lang-html";
import { xml } from "@codemirror/lang-xml";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import type { Extension } from "@codemirror/state";
import { useStore } from "@/lib/store";

// CodeMirror touches the DOM, so load it client-side only (no SSR pass).
const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => <div className="p-3 font-mono text-xs text-pm-faint">Loading editor…</div>,
});

export type EditorLanguage = "json" | "xml" | "html" | "text";

const languageExtension = (lang: EditorLanguage): Extension[] => {
  switch (lang) {
    case "json":
      return [json()];
    case "xml":
      return [xml()];
    case "html":
      return [html()];
    default:
      return [];
  }
};

const baseTheme = EditorView.theme({
  "&": { fontSize: "12.5px", backgroundColor: "transparent" },
  ".cm-content": { fontFamily: "var(--font-mono)" },
  ".cm-gutters": { backgroundColor: "transparent", border: "none" },
  ".cm-activeLineGutter": { backgroundColor: "transparent" },
  "&.cm-focused": { outline: "none" },
});

interface Props {
  value: string;
  onChange?: (value: string) => void;
  language?: EditorLanguage;
  readOnly?: boolean;
  placeholder?: string;
  height?: string;
  minHeight?: string;
}

export function CodeEditor({
  value,
  onChange,
  language = "json",
  readOnly = false,
  placeholder,
  height,
  minHeight = "180px",
}: Props) {
  const theme = useStore((s) => s.theme);
  const extensions = useMemo(
    () => [...languageExtension(language), EditorView.lineWrapping, baseTheme],
    [language],
  );

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      readOnly={readOnly}
      placeholder={placeholder}
      height={height}
      minHeight={minHeight}
      theme={theme === "dark" ? oneDark : "light"}
      extensions={extensions}
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: !readOnly,
        highlightActiveLineGutter: !readOnly,
        autocompletion: false,
        searchKeymap: false,
      }}
    />
  );
}

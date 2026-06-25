"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";
import { AlertIcon, CheckIcon, CloseIcon } from "./Icons";

const STYLES: Record<string, { border: string; icon: React.ReactNode }> = {
  success: { border: "border-l-green-500", icon: <CheckIcon size={16} className="text-green-500" /> },
  error: { border: "border-l-red-500", icon: <AlertIcon size={16} className="text-red-500" /> },
  info: { border: "border-l-blue-500", icon: <AlertIcon size={16} className="text-blue-500" /> },
};

export function Toaster() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={`pointer-events-auto flex w-80 items-start gap-2 rounded-md border border-pm-border border-l-4 bg-pm-bg px-3 py-2.5 shadow-lg ${STYLES[t.type].border}`}
          >
            <span className="mt-0.5 shrink-0">{STYLES[t.type].icon}</span>
            <span className="flex-1 text-xs leading-relaxed text-pm-text">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="shrink-0 text-pm-faint hover:text-pm-text">
              <CloseIcon size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CloseIcon } from "./Icons";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}

export function Modal({ open, title, onClose, children, footer, width = 520 }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[10vh]"
          onMouseDown={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="flex max-h-[80vh] flex-col rounded-lg border border-pm-border bg-pm-bg shadow-2xl"
            style={{ width }}
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between border-b border-pm-border px-4 py-3">
              <h2 className="text-sm font-semibold text-pm-text">{title}</h2>
              <button
                onClick={onClose}
                className="rounded p-1 text-pm-muted hover:bg-pm-hover hover:text-pm-text"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-auto px-4 py-4">{children}</div>
            {footer && (
              <div className="flex justify-end gap-2 border-t border-pm-border px-4 py-3">{footer}</div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Button({
  children,
  variant = "default",
  className = "",
  ...props
}: {
  variant?: "default" | "primary" | "ghost" | "danger";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const variants: Record<string, string> = {
    default: "border border-pm-border bg-pm-bg text-pm-text hover:bg-pm-hover",
    primary: "bg-pm-orange text-white hover:bg-pm-orangeDark border border-transparent",
    ghost: "text-pm-muted hover:bg-pm-hover hover:text-pm-text border border-transparent",
    danger: "border border-pm-border text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30",
  };
  return (
    <button
      className={`rounded px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

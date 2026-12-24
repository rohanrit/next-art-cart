"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const sizeClasses = {
  sm: "max-w-105",
  md: "max-w-140",
  lg: "max-w-190",
  xl: "max-w-275",
} as const;

export type ModalSize = keyof typeof sizeClasses;

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  ariaLabel,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  ariaLabel?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-80 flex items-start justify-center overflow-y-auto bg-slate-900/60 px-4 pb-8 pt-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`flex max-h-[calc(100vh-48px)] w-full ${sizeClasses[size]} flex-col rounded-14 border border-line bg-white shadow-2xl`}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? (typeof title === "string" ? title : "Dialog")}
      >
        <div className="flex items-start justify-between gap-3.5 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            {title ? <h2 className="m-0 text-17 tracking-n1">{title}</h2> : null}
            {description ? <p className="mb-0 mt-1.5 text-xs text-slate-400">{description}</p> : null}
          </div>
          <button
            className="grid h-9.5 w-9.5 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={17} />
          </button>
        </div>
        <div className="min-h-30 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

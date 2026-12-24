"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

type DraftPreviewProps = {
  url: string;
  label: string;
  compact?: boolean;
  caption?: string;
};

export function DraftPreview({ url, label, compact = false, caption }: DraftPreviewProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <div className="grid gap-2">
      <button
        type="button"
        className={
          compact
            ? "group relative grid aspect-[4/3] w-full cursor-zoom-in place-items-center overflow-hidden rounded-xl border border-line bg-slate-50 p-2 transition hover:border-brand-400 hover:shadow-[0_6px_18px_rgba(85,71,162,.12)]"
            : "grid min-h-35 cursor-zoom-in place-items-center overflow-hidden rounded-xl border border-line bg-slate-50 p-2 transition hover:border-brand-400"
        }
        onClick={() => setOpen(true)}
        aria-label={`Open ${label} full size`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="block max-h-40 w-full object-contain" />
        {compact && caption ? (
          <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-6 text-left text-11 font-semibold text-white">
            {caption}
          </span>
        ) : null}
      </button>
      {compact ? null : (
        <button
          type="button"
          className="inline-flex min-h-11 items-center justify-center gap-2.5 justify-self-start rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
          onClick={() => setOpen(true)}
        >
          Open full size
        </button>
      )}

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 max-mobile:p-2"
          role="dialog"
          aria-modal="true"
          aria-label={label}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-black/40 text-white transition hover:bg-black/60"
            onClick={() => setOpen(false)}
            aria-label="Close full size view"
            autoFocus
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={label}
            className="max-h-full max-w-full rounded-lg object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}

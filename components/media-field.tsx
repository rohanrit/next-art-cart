"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { MediaLibraryModal } from "@/components/media-library-modal";
import { resolveMediaPreview } from "@/lib/media";
import { FALLBACK_IMAGE } from "@/lib/image-assets";

type MediaFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  hint?: string;
};

const secondaryButtonClass =
  "inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

export function MediaField({ id, label, value, onChange, disabled = false, hint }: MediaFieldProps) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<{ path: string; url: string | null } | null>(null);

  useEffect(() => {
    let active = true;
    resolveMediaPreview(value)
      .then((url) => {
        if (active) setPreview({ path: value, url });
      })
      .catch(() => {
        if (active) setPreview({ path: value, url: null });
      });
    return () => {
      active = false;
    };
  }, [value]);

  const previewUrl = preview && preview.path === value ? preview.url : null;

  return (
    <div className="mb-4 grid gap-[7px]">
      <label htmlFor={id}>{label}</label>
      <input type="hidden" id={id} name={id} value={value} />
      <div className="flex items-center gap-3">
        <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[9px] border border-dashed border-[#cbd5e1] bg-[#f8fafc]">
          {previewUrl ? (
            <Image unoptimized className="h-full w-full object-contain" src={previewUrl} alt={`${label} preview`} width={72} height={72} />
          ) : (
            <Image unoptimized className="h-full w-full object-cover opacity-70" src={FALLBACK_IMAGE} alt={`${label} placeholder`} width={72} height={72} />
          )}
        </span>
        <span className="flex flex-wrap gap-2">
          <button className={secondaryButtonClass} type="button" onClick={() => setOpen(true)} disabled={disabled}>
            {value ? "Change" : "Browse & upload"}
          </button>
          {value ? (
            <button
              className="inline-flex min-h-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-[12px] font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              onClick={() => onChange("")}
              disabled={disabled}
            >
              Remove
            </button>
          ) : null}
        </span>
      </div>
      {hint ? <p className="m-0 text-[11.5px] leading-[1.5] text-[#475467]">{hint}</p> : null}
      <MediaLibraryModal
        open={open}
        onClose={() => setOpen(false)}
        value={value || null}
        onSelect={(next) => onChange(typeof next === "string" ? next : next?.[0] ?? "")}
        accept="image/*"
        disabled={disabled}
        scope="general"
      />
    </div>
  );
}

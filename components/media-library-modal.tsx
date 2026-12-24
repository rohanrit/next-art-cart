"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Check, FileText, Search, Upload, X } from "lucide-react";
import {
  isImageAsset,
  listMediaAssets,
  resolveMediaPreview,
  uploadMediaFile,
  type MediaAssetRow,
  type MediaScope,
} from "@/lib/media";
import { FALLBACK_IMAGE } from "@/lib/image-assets";

const PAGE_SIZE = 24;
const secondaryButtonClass = "inline-flex h-[38px] items-center justify-center gap-[7px] rounded-lg border border-slate-200 bg-white px-3.5 font-sans text-[13px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function matchesAccept(asset: MediaAssetRow, accept: string): boolean {
  const normalized = String(accept || "*/*").trim().toLowerCase();
  if (!normalized || normalized === "*/*") return true;
  if (normalized === "image/*") return isImageAsset(asset);
  const accepted = normalized.split(",").map((item) => item.trim()).filter(Boolean);
  if (accepted.length === 0) return true;
  return accepted.some((item) => {
    if (item === "image/*") return isImageAsset(asset);
    if (item.endsWith("/*")) return asset.mime_type.startsWith(item.slice(0, -1));
    return asset.mime_type === item || asset.file_name.toLowerCase().endsWith(item.replace(/^\./, "."));
  });
}

function toPaths(value: string | string[] | null): string[] {
  if (Array.isArray(value)) return value.filter((path) => Boolean(path));
  return value ? [value] : [];
}

type MediaLibraryModalProps = {
  open: boolean;
  onClose: () => void;
  value: string | string[] | null;
  onSelect: (value: string | string[] | null) => void;
  accept?: string;
  disabled?: boolean;
  multiple?: boolean;
  maxSelect?: number;
  scope?: MediaScope;
  projectId?: string | null;
};

export function MediaLibraryModal(props: MediaLibraryModalProps) {
  if (!props.open) return null;
  return <MediaLibraryModalContent {...props} />;
}

function MediaLibraryModalContent({
  open,
  onClose,
  value,
  onSelect,
  accept = "*/*",
  disabled = false,
  multiple = false,
  maxSelect,
  scope = "general",
  projectId = null,
}: MediaLibraryModalProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [assets, setAssets] = useState<MediaAssetRow[]>([]);
  const [previews, setPreviews] = useState<Record<string, string | null>>({});
  const [pendingSelection, setPendingSelection] = useState<string[]>(() => toPaths(value));
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(async (reset: boolean, currentCount: number) => {
    if (disabled) return;
    setLoading(true);
    setError("");
    const from = reset ? 0 : currentCount;
    try {
      const rows = await listMediaAssets({ search: debouncedQuery, from, to: from + PAGE_SIZE - 1 });
      setAssets((current) => (reset ? rows : [...current, ...rows]));
      const entries = await Promise.all(
        rows.map(async (row) => [row.storage_path, await resolveMediaPreview(row.storage_path)] as const),
      );
      setPreviews((current) => ({ ...current, ...Object.fromEntries(entries) }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load media files.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, disabled]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const asset = await uploadMediaFile(file, { scope, projectId });
      const preview = await resolveMediaPreview(asset.storage_path);
      setAssets((current) => [asset, ...current.filter((item) => item.id !== asset.id)]);
      setPreviews((current) => ({ ...current, [asset.storage_path]: preview }));
      if (multiple) {
        setPendingSelection((current) =>
          current.includes(asset.storage_path) || (maxSelect && current.length >= maxSelect)
            ? current
            : [...current, asset.storage_path],
        );
      } else {
        onSelect(asset.storage_path);
        onClose();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to upload file.");
    } finally {
      event.target.value = "";
      setUploading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      void load(true, 0);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const visibleAssets = assets.filter((asset) => matchesAccept(asset, accept));
  const selectedPaths = pendingSelection;
  const currentLabel = toPaths(value).map((path) => path.split("/").pop() ?? path).join(", ") || "No file attached";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-900/60 px-4 pb-8 pt-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100vh-48px)] w-full max-w-[1100px] flex-col rounded-[14px] border border-line bg-white shadow-[0_24px_60px_rgba(15,23,42,0.28)]" role="dialog" aria-modal="true" aria-label="Media gallery">
        <div className="flex items-start justify-between gap-3.5 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="m-0 text-[17px] tracking-[-0.01em]">Media gallery</h2>
            <p className="mt-1.5 text-[12px] text-slate-400">
              {multiple
                ? `Search uploaded files, click to build a selection, then attach. Selected: ${selectedPaths.length}${maxSelect ? ` / ${maxSelect}` : ""}`
                : `Search uploaded files, then click one to attach it. Current: ${currentLabel}`}
            </p>
          </div>
          <button className="grid h-[38px] w-[38px] place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50" type="button" onClick={onClose} aria-label="Close media gallery">
            <X size={17} />
          </button>
        </div>

        <div className="border-b border-slate-100 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="mb-0 flex h-[38px] min-w-[180px] flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3">
              <Search size={15} className="text-slate-400" />
              <input
                className="w-full border-0 bg-transparent p-0 font-sans text-[13px] text-slate-700 outline-none"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                placeholder="Search files by name…"
              />
            </label>
            <label className={`mb-0 ${secondaryButtonClass} cursor-pointer ${disabled || uploading ? "pointer-events-none opacity-50" : ""}`}>
              <input
                className="hidden"
                type="file"
                accept={accept}
                disabled={disabled || uploading}
                onChange={(event) => void handleUpload(event)}
              />
              <Upload size={15} /> {uploading ? "Uploading…" : "Upload"}
            </label>
          </div>
          {error ? <p className="mb-0 mt-2 text-[12px] text-red-600">{error}</p> : null}
        </div>

        <div className="min-h-[220px] flex-1 overflow-y-auto px-5 py-4">
          {visibleAssets.length === 0 ? (
            <p className="m-0 py-10 text-center text-[12.5px] text-slate-400">{loading ? "Loading media…" : "No matching files found."}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {visibleAssets.map((asset) => {
                const previewUrl = previews[asset.storage_path] ?? null;
                const active = selectedPaths.includes(asset.storage_path);
                const atLimit = Boolean(multiple && maxSelect && selectedPaths.length >= maxSelect && !active);
                return (
                  <button
                    className={`grid min-w-0 gap-2 rounded-xl border p-2.5 text-left transition ${active ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"}`}
                    key={asset.id}
                    type="button"
                    disabled={disabled || atLimit}
                    onClick={() => {
                      if (!multiple) {
                        onSelect(asset.storage_path);
                        onClose();
                        return;
                      }
                      setPendingSelection((current) => {
                        if (current.includes(asset.storage_path)) return current.filter((path) => path !== asset.storage_path);
                        if (maxSelect && current.length >= maxSelect) return current;
                        return [...current, asset.storage_path];
                      });
                    }}
                  >
                    {isImageAsset(asset) ? (
                      <Image unoptimized className="h-[100px] w-full rounded-lg border border-slate-200 bg-white object-contain" src={previewUrl ?? FALLBACK_IMAGE} alt={asset.file_name} width={200} height={100} />
                    ) : (
                      <span className="grid h-[100px] place-items-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-400"><FileText size={22} /></span>
                    )}
                    <span className="flex items-start gap-1 text-[12px] font-semibold text-slate-700">
                      {active ? <Check size={13} className="mt-0.5 shrink-0 text-indigo-600" /> : null}
                      <span className="truncate">{asset.file_name}</span>
                    </span>
                    <span className="text-[10.5px] text-slate-400">{asset.scope} · {Math.max(Math.ceil(asset.size_bytes / 1024), 1)} KB</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="mt-4 flex justify-center">
            <button className={secondaryButtonClass} type="button" disabled={loading} onClick={() => void load(false, assets.length)}>
              {loading ? "Loading…" : "Load more"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">
          {multiple && selectedPaths.length > 0 ? (
            <button
              className="inline-flex h-[38px] items-center rounded-lg border border-red-200 bg-red-50 px-3.5 text-[13px] font-semibold text-red-600 transition hover:bg-red-100"
              type="button"
              disabled={disabled}
              onClick={() => setPendingSelection([])}
            >
              Clear selection
            </button>
          ) : null}
          {!multiple && toPaths(value).length > 0 ? (
            <button
              className="inline-flex h-[38px] items-center rounded-lg border border-red-200 bg-red-50 px-3.5 text-[13px] font-semibold text-red-600 transition hover:bg-red-100"
              type="button"
              disabled={disabled}
              onClick={() => {
                onSelect(null);
                onClose();
              }}
            >
              Clear selection
            </button>
          ) : null}
          {multiple ? (
            <button
              className="inline-flex h-[38px] items-center gap-[7px] rounded-lg border-0 bg-[#4f46e5] px-3.5 font-sans text-[13px] font-semibold text-white transition hover:bg-[#4338ca] disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              disabled={disabled || selectedPaths.length === 0}
              onClick={() => {
                onSelect(selectedPaths);
                onClose();
              }}
            >
              Attach selected
            </button>
          ) : null}
          <button className={secondaryButtonClass} type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

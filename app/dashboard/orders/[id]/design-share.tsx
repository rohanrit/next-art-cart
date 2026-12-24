"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Upload, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { DraftGallery, isImageUrl } from "@/components/draft-gallery";
import { regenerateDesignShare, shareOrderDesign } from "./actions";
import { ShareLinkList, type ShareLinkToken } from "./share-link-list";

const DESIGN_BUCKET = "design-drafts";

function safeFileName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9._-]+/g, "_") || "file";
}

function fileNameFromUrl(url: string): string {
  try {
    const path = new URL(url).pathname;
    const name = path.split("/").pop();
    return name ? decodeURIComponent(name) : url;
  } catch {
    return url;
  }
}

type DesignShareProps = {
  orderId: string;
  label: string;
  tokens: ShareLinkToken[];
  latestDraftUrls?: string[];
  canCreate?: boolean;
};

export function DesignShare({ orderId, label, tokens, latestDraftUrls = [], canCreate = true }: DesignShareProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [urls, setUrls] = useState<string[]>([]);
  const [manualUrl, setManualUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadError("");
    setUploading(true);
    const client = createSupabaseBrowserClient();
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const path = `orders/${orderId}/${Date.now()}-${safeFileName(file.name)}`;
        const { error: uploadErr } = await client.storage
          .from(DESIGN_BUCKET)
          .upload(path, file, { cacheControl: "3600", upsert: false });
        if (uploadErr) {
          setUploadError(uploadErr.message);
          break;
        }
        const { data } = client.storage.from(DESIGN_BUCKET).getPublicUrl(path);
        if (data?.publicUrl) uploaded.push(data.publicUrl);
      }
      if (uploaded.length) setUrls((current) => [...current, ...uploaded]);
    } catch (caught) {
      setUploadError(caught instanceof Error ? caught.message : "The file could not be uploaded.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function addManualUrl() {
    const value = manualUrl.trim();
    if (!value) return;
    try {
      new URL(value);
    } catch {
      setUploadError("Enter a valid file URL that starts with http:// or https://.");
      return;
    }
    setUrls((current) => (current.includes(value) ? current : [...current, value]));
    setManualUrl("");
    setUploadError("");
  }

  function removeUrl(target: string) {
    setUrls((current) => current.filter((url) => url !== target));
  }

  function handleShare() {
    setError("");
    if (urls.length === 0) {
      setError("Add at least one draft design file or URL before sharing.");
      return;
    }
    startTransition(async () => {
      const result = await shareOrderDesign(orderId, urls);
      if (result.error) {
        setError(result.error ?? "The design share link could not be created.");
        return;
      }
      setUrls([]);
      router.refresh();
    });
  }

  function handleRegenerate() {
    setError("");
    startTransition(async () => {
      const result = await regenerateDesignShare(orderId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const gallery = latestDraftUrls.length > 1;

  return (
    <div className={gallery ? "grid gap-4" : "flex items-start gap-4 max-mobile:flex-col"}>
      {latestDraftUrls.length ? (
        <div className={gallery ? "" : "w-50 shrink-0 max-mobile:w-full"}>
          <DraftGallery urls={latestDraftUrls} label="Latest design draft" />
        </div>
      ) : null}
      <div className="grid min-w-0 flex-1 gap-4">
        {tokens.length ? (
        <div className="grid gap-2.5">
          <ShareLinkList path="design" tokens={tokens} />
          {canCreate ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-10 border border-slate-400 bg-white px-4 text-12.5 font-bold text-slate-700 transition duration-150 hover:bg-slate-75 disabled:cursor-wait disabled:opacity-60"
                type="button"
                onClick={handleRegenerate}
                disabled={pending}
              >
                {pending ? "Refreshing…" : "Regenerate link"}
              </button>
              <span className="text-11 leading-1.6 text-slate-600">
                Regenerating revokes the current link and reuses the last draft design.
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      {canCreate ? (
        <>
          <div>
            <label htmlFor="designDraftUrl">Draft design image or file URL *</label>
            <div className="flex items-center gap-2">
              <input
                className="min-h-10.5 min-w-0 flex-1 rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
                id="designDraftUrl"
                type="url"
                value={manualUrl}
                onChange={(event) => setManualUrl(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addManualUrl();
                  }
                }}
                placeholder="https://..."
              />
              <button
                className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-9 border border-slate-400 bg-white px-4 text-13 font-bold text-slate-700 transition hover:bg-slate-75 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={addManualUrl}
                disabled={!manualUrl.trim()}
              >
                Add URL
              </button>
              <input
                ref={inputRef}
                className="hidden"
                type="file"
                multiple
                onChange={(event) => handleFiles(event.target.files)}
              />
              <button
                className="inline-flex min-h-10.5 shrink-0 items-center justify-center gap-1.75 rounded-9 border border-transparent bg-brand px-4 text-13 font-bold text-white shadow-brand transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                {uploading ? "Uploading..." : "Browse"}
              </button>
            </div>
            <p className="m-0 text-11.5 leading-normal text-slate-600">
              Upload one or more files or paste a public link. Files are shared with the customer and printing partner.
            </p>
          </div>

          {uploadError ? (
            <p className="m-0 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">
              {uploadError}
            </p>
          ) : null}

          {urls.length > 0 ? (
            <ul className="m-0 grid list-none gap-2 p-0">
              {urls.map((url) => (
                <li key={url} className="flex items-center gap-3 rounded-10 border border-line bg-slate-25 p-2 overflow-hidden">
                  {isImageUrl(url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={fileNameFromUrl(url)} className="h-10 w-10 shrink-0 rounded object-cover max-w-full" />
                  ) : (
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-slate-100 text-slate-500">
                      <FileText size={18} />
                    </span>
                  )}
                  <a
                    className="min-w-0 flex-1 truncate text-12.5 font-semibold text-slate-700 hover:text-brand"
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    title={url}
                  >
                    {fileNameFromUrl(url)}
                  </a>
                  <button
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                    type="button"
                    onClick={() => removeUrl(url)}
                    aria-label={`Remove ${fileNameFromUrl(url)}`}
                  >
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <button
            type="button"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
            onClick={handleShare}
            disabled={pending || uploading || urls.length === 0}
          >
            {pending ? "Preparing link..." : urls.length > 0 ? "Create design link" : `Create ${label} link`}
          </button>
        </>
      ) : null}

      {error ? (
        <p className="m-0 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      </div>
    </div>
  );
}

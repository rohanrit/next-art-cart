"use client";

import { FileText } from "lucide-react";
import { DraftPreview } from "@/components/draft-preview";

export function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(url);
}

function fileNameFromUrl(url: string): string {
  try {
    const name = new URL(url).pathname.split("/").pop();
    return name ? decodeURIComponent(name) : url;
  } catch {
    return url;
  }
}

type DraftGalleryProps = {
  urls: string[];
  label: string;
  fileLinkLabel?: string;
};

export function DraftGallery({ urls, label, fileLinkLabel = "Open file" }: DraftGalleryProps) {
  if (urls.length === 0) return null;

  // Single attachment: keep the original preview/file link layout.
  if (urls.length === 1) {
    const url = urls[0];
    if (isImageUrl(url)) {
      return <DraftPreview url={url} label={label} />;
    }
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center justify-center gap-2.5 justify-self-start rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
      >
        <FileText size={16} aria-hidden="true" />
        {fileLinkLabel}
      </a>
    );
  }

  // Multiple attachments: gallery card view capped at 4 columns.
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {urls.map((url, index) =>
        isImageUrl(url) ? (
          <DraftPreview
            key={`${url}-${index}`}
            url={url}
            label={`${label} ${index + 1}`}
            compact
            caption={`${label} ${index + 1}`}
          />
        ) : (
          <a
            key={`${url}-${index}`}
            href={url}
            target="_blank"
            rel="noreferrer"
            className="grid aspect-[4/3] place-items-center gap-2 rounded-xl border border-line bg-slate-50 p-3 text-center transition hover:border-brand-400 hover:bg-white"
          >
            <FileText size={20} className="text-brand-800" aria-hidden="true" />
            <span className="line-clamp-2 text-11 font-semibold text-slate-700">
              {fileNameFromUrl(url)}
            </span>
          </a>
        ),
      )}
    </div>
  );
}

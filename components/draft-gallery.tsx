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
        className="inline-flex min-h-11 items-center justify-center gap-[10px] justify-self-start rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
      >
        <FileText size={16} aria-hidden="true" />
        {fileLinkLabel}
      </a>
    );
  }

  // Multiple attachments: gallery card view capped at 4 columns.
  return (
    <div className="grid grid-cols-2 gap-2.5 min-[640px]:grid-cols-3 lg:grid-cols-4">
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
            className="grid aspect-[4/3] place-items-center gap-2 rounded-xl border border-line bg-[#f8fafc] p-3 text-center transition hover:border-[#9b8bf0] hover:bg-white"
          >
            <FileText size={20} className="text-[#5547a2]" aria-hidden="true" />
            <span className="line-clamp-2 text-[11px] font-semibold text-[#344054]">
              {fileNameFromUrl(url)}
            </span>
          </a>
        ),
      )}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { ChevronDown, X } from "lucide-react";
import { shareOrderDesign } from "./actions";

type DesignShareProps = {
  orderId: string;
  label: string;
};

export function DesignShare({ orderId, label }: DesignShareProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [draftUrl, setDraftUrl] = useState("");
  const [selectedImages, setSelectedImages] = useState<
    { id: string; file_name: string; mime_type: string; size_bytes: number }[]
  >([]);
  const [galleryOpen, setGalleryOpen] = useState(false);

  function handleShare() {
    setError("");
    startTransition(async () => {
      const result = await shareOrderDesign(orderId, draftUrl, selectedImages);
      if (result.error) {
        setError(result.error ?? "The design share link could not be created.");
        return;
      }
      setLink(`${window.location.origin}/design/${result.token}`);
    });
  }

  // Open media library
  const openMediaLibrary = () => {
    // In a full implementation, this would open the media library modal
    // For now, we'll add a placeholder approach
    setGalleryOpen(true);
  };

  // Handle media selection from the modal
  const handleMediaSelect = (assets: any[]) => {
    setSelectedImages(
      assets.map((asset: any) => ({
        id: asset.id,
        file_name: asset.file_name,
        mime_type: asset.mime_type,
        size_bytes: asset.size_bytes,
      }))
    );
    setGalleryOpen(false);
  };

  return (
    <div>
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="designDraftUrl">Draft design image or file URL *</label>
        <div className="flex items-center gap-2">
          <input
            className="input flex-1"
            id="designDraftUrl"
            type="url"
            value={draftUrl}
            onChange={(event) => setDraftUrl(event.target.value)}
            placeholder="https://..."
            required
          />
          <button
            type="button"
            className="button button-ghost text-sm hover:text-primary"
            onClick={openMediaLibrary}
          >
            Browse
          </button>
        </div>
      </div>

      {selectedImages.length > 0 ? (
        <div className="mt-2 space-y-2 max-w-md">
          <strong className="text-sm font-medium">Selected images:</strong>
          {selectedImages.map((img) => (
            <div key={img.id} className="flex items-center gap-2 px-2 py-1 rounded border border-slate-300">
              <img
                src={`/placeholder-design.png`}
                alt={img.file_name}
                className="w-8 h-8 object-cover rounded"
              />
              <span className="text-xs capitalize">{img.file_name}</span>
              <button
                type="button"
                className="button-text hover:underline text-red-500 remove-image"
                data-id={img.id}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
        onClick={handleShare}
        disabled={pending || !draftUrl.trim() && selectedImages.length === 0}
      >
        {pending ? "Preparing link…" : draftUrl.trim() || selectedImages.length > 0 ? "Create design link" : `Create ${label} link`}
      </button>
    </div>
  );
}
"use client";

import "client-only";
import { createSupabaseBrowserClient } from "./supabase/client";

export const MEDIA_BUCKET = "crm-private";

export type MediaScope = "general" | "quotation" | "design" | "order";

export type MediaAssetRow = {
  id: string;
  storage_path: string;
  bucket_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  checksum: string | null;
  scope: MediaScope;
  project_id: string | null;
  uploaded_by: string | null;
  created_at: string;
};

function safeFileName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9._-]+/g, "_") || "file";
}

async function checksumFile(file: File): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  return `${file.name}:${file.size}:${file.lastModified}`;
}

export async function listMediaAssets(options: { search?: string; from?: number; to?: number } = {}): Promise<MediaAssetRow[]> {
  const client = createSupabaseBrowserClient();
  let query = client
    .from("media_assets")
    .select("id,storage_path,bucket_id,file_name,mime_type,size_bytes,checksum,scope,project_id,uploaded_by,created_at")
    .order("created_at", { ascending: false });
  const search = String(options.search ?? "").trim();
  if (search) query = query.ilike("file_name", `%${search}%`);
  query = query.range(options.from ?? 0, options.to ?? 79);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as MediaAssetRow[];
}

export async function uploadMediaFile(
  file: File,
  options: { scope: MediaScope; projectId?: string | null },
): Promise<MediaAssetRow> {
  const client = createSupabaseBrowserClient();
  const checksum = await checksumFile(file);
  const { data: existing, error: existingError } = await client
    .from("media_assets")
    .select("id,storage_path,bucket_id,file_name,mime_type,size_bytes,checksum,scope,project_id,uploaded_by,created_at")
    .eq("checksum", checksum)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  if (existing) return existing as MediaAssetRow;

  const scope = options.scope;
  const projectId = options.projectId?.trim() || "general";
  const c = globalThis.crypto;
  const unique =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID()
      : c && typeof c.getRandomValues === "function"
        ? Array.from(c.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("")
        : `${file.lastModified}-${file.size}`;
  const storagePath = `media/${scope}/${projectId}/${unique}-${safeFileName(file.name)}`;
  const { error: uploadError } = await client.storage
    .from(MEDIA_BUCKET)
    .upload(storagePath, file, { cacheControl: "3600", upsert: false });
  if (uploadError) throw new Error(uploadError.message);

  const { data, error: insertError } = await client
    .from("media_assets")
    .insert({
      storage_path: storagePath,
      bucket_id: MEDIA_BUCKET,
      file_name: file.name || safeFileName(file.name),
      mime_type: file.type || "application/octet-stream",
      size_bytes: file.size,
      checksum,
      scope,
      project_id: options.projectId?.trim() || null,
    })
    .select("id,storage_path,bucket_id,file_name,mime_type,size_bytes,checksum,scope,project_id,uploaded_by,created_at")
    .single();
  if (insertError) throw new Error(insertError.message);
  return data as MediaAssetRow;
}

export async function attachMediaAsset(storagePath: string | null | undefined, projectId: string | null | undefined): Promise<void> {
  const path = String(storagePath ?? "").trim();
  const project = String(projectId ?? "").trim();
  if (!path || !project || /^(https?:\/\/|data:image\/)/i.test(path)) return;
  const client = createSupabaseBrowserClient();
  const { error } = await client
    .from("media_assets")
    .update({ project_id: project })
    .eq("storage_path", path)
    .is("project_id", null);
  if (error) throw new Error(error.message);
}

export async function resolveMediaPreview(pathOrUrl: string | null | undefined, expiresIn = 3600): Promise<string | null> {
  const value = String(pathOrUrl ?? "").trim();
  if (!value) return null;
  if (/^(https?:\/\/|data:image\/)/i.test(value)) return value;

  const client = createSupabaseBrowserClient();
  const { data, error } = await client.storage.from(MEDIA_BUCKET).createSignedUrl(value, expiresIn);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export function isImageAsset(asset: Pick<MediaAssetRow, "mime_type" | "file_name">): boolean {
  return asset.mime_type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(asset.file_name);
}

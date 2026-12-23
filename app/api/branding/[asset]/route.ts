import { NextResponse } from "next/server";
import { cacheLife, cacheTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const MEDIA_BUCKET = "crm-private";

// Branding assets rarely change; let browsers and CDNs reuse them and rely on
// the "branding" cache tag (revalidated from the organization settings action)
// to refresh them when an admin updates the files.
const ASSET_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

const assetConfig = {
  logo: { column: "logo_path", fallback: "/theartcart-logo.png" },
  favicon: { column: "favicon_path", fallback: "/favicon-16x16.png" },
  "payment-qr": { column: "payment_qr_path", fallback: null },
} as const;

type BrandAsset = keyof typeof assetConfig;

function isBrandAsset(value: string): value is BrandAsset {
  return value in assetConfig;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  pdf: "application/pdf",
};

function contentTypeFor(path: string, type?: string) {
  if (type && type !== "application/octet-stream") return type;
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXTENSION[extension] ?? type ?? "application/octet-stream";
}

type BrandAssetPayload =
  | { kind: "file"; body: ArrayBuffer; contentType: string }
  | { kind: "redirect"; url: string }
  | { kind: "missing" };

async function loadBrandAsset(asset: BrandAsset): Promise<BrandAssetPayload> {
  "use cache";
  cacheLife("max");
  cacheTag("branding");

  const config = assetConfig[asset];

  try {
    const admin = createSupabaseAdminClient();
    const { data: settings, error: settingsError } = await admin
      .from("business_settings")
      .select("logo_path,favicon_path,payment_qr_path")
      .eq("id", 1)
      .maybeSingle();
    if (settingsError) {
      console.error(`Could not load branding settings for ${asset}.`, settingsError.message);
    }
    const raw = String((settings as Record<string, string | null> | null)?.[config.column] ?? "").trim();

    if (/^https?:\/\//i.test(raw)) {
      return { kind: "redirect", url: raw };
    }

    const path = raw.replace(/^\/+/, "");
    if (path) {
      const { data: file, error } = await admin.storage.from(MEDIA_BUCKET).download(path);
      if (error || !file) {
        console.error(`Could not download branding asset "${asset}" from ${MEDIA_BUCKET}/${path}.`, error?.message);
      } else {
        return {
          kind: "file",
          body: await file.arrayBuffer(),
          contentType: contentTypeFor(path, file.type),
        };
      }
    }
  } catch (error) {
    // Branding assets are optional; fall back to the bundled defaults below.
    console.error(`Branding asset "${asset}" could not be served.`, error);
  }

  return { kind: "missing" };
}

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  if (!isBrandAsset(asset)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const payload = await loadBrandAsset(asset);

  if (payload.kind === "file") {
    return new NextResponse(payload.body, {
      headers: {
        "Content-Type": payload.contentType,
        "Cache-Control": ASSET_CACHE_CONTROL,
      },
    });
  }

  if (payload.kind === "redirect") {
    return NextResponse.redirect(payload.url, {
      headers: { "Cache-Control": ASSET_CACHE_CONTROL },
    });
  }

  const fallback = assetConfig[asset].fallback;
  if (fallback) {
    return NextResponse.redirect(new URL(fallback, request.url), {
      headers: { "Cache-Control": ASSET_CACHE_CONTROL },
    });
  }
  return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}

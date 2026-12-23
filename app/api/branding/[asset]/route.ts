import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const MEDIA_BUCKET = "crm-private";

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

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  if (!isBrandAsset(asset)) {
    return new NextResponse("Not found", { status: 404 });
  }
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
      return NextResponse.redirect(raw);
    }

    const path = raw.replace(/^\/+/, "");
    if (path) {
      const { data: file, error } = await admin.storage.from(MEDIA_BUCKET).download(path);
      if (error || !file) {
        console.error(`Could not download branding asset "${asset}" from ${MEDIA_BUCKET}/${path}.`, error?.message);
      } else {
        return new NextResponse(file, {
          headers: {
            "Content-Type": contentTypeFor(path, file.type),
            "Cache-Control": "no-store",
          },
        });
      }
    }
  } catch (error) {
    // Branding assets are optional; fall back to the bundled defaults below.
    console.error(`Branding asset "${asset}" could not be served.`, error);
  }

  if (config.fallback) {
    return NextResponse.redirect(new URL(config.fallback, request.url));
  }
  return new NextResponse("Not found", { status: 404 });
}

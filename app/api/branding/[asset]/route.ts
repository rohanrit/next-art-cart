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

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  if (!isBrandAsset(asset)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const config = assetConfig[asset];

  try {
    const admin = createSupabaseAdminClient();
    const { data: settings } = await admin
      .from("business_settings")
      .select("logo_path,favicon_path,payment_qr_path")
      .eq("id", 1)
      .maybeSingle();
    const path = String((settings as Record<string, string | null> | null)?.[config.column] ?? "").trim();

    if (path) {
      const { data: file, error } = await admin.storage.from(MEDIA_BUCKET).download(path);
      if (!error && file) {
        return new NextResponse(file, {
          headers: {
            "Content-Type": file.type || "application/octet-stream",
            "Cache-Control": "no-store",
          },
        });
      }
    }
  } catch {
    // Branding assets are optional; fall back to the bundled defaults below.
  }

  if (config.fallback) {
    return NextResponse.redirect(new URL(config.fallback, request.url));
  }
  return new NextResponse("Not found", { status: 404 });
}

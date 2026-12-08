import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const brandSettingsSchema = z.object({
  businessName: z.string().optional(),
  facebookUrl: z.string().optional(),
  instagramUrl: z.string().optional(),
  hasLogo: z.boolean().optional(),
  hasFavicon: z.boolean().optional(),
  hasPaymentQr: z.boolean().optional(),
});

export type PublicBrandSettings = {
  businessName: string;
  facebookUrl: string;
  instagramUrl: string;
  hasLogo: boolean;
  hasFavicon: boolean;
  hasPaymentQr: boolean;
};

const fallback: PublicBrandSettings = {
  businessName: "TheArtCart",
  facebookUrl: "",
  instagramUrl: "",
  hasLogo: false,
  hasFavicon: false,
  hasPaymentQr: false,
};

export async function getPublicBrandSettings(): Promise<PublicBrandSettings> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_public_brand_settings");
    if (error) return fallback;
    const parsed = brandSettingsSchema.safeParse(data ?? {});
    if (!parsed.success) return fallback;
    return {
      businessName: parsed.data.businessName || fallback.businessName,
      facebookUrl: parsed.data.facebookUrl ?? "",
      instagramUrl: parsed.data.instagramUrl ?? "",
      hasLogo: parsed.data.hasLogo ?? false,
      hasFavicon: parsed.data.hasFavicon ?? false,
      hasPaymentQr: parsed.data.hasPaymentQr ?? false,
    };
  } catch {
    return fallback;
  }
}

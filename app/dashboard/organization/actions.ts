"use server";

import { z } from "zod";
import { io } from "next/cache";
import { updateTag } from "next/cache";
import { requireStaff } from "@/lib/auth";

export type OrganizationActionResult = { error?: string };

const optionalHttpUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), { error: "Enter a full link starting with http:// or https://." });

export async function saveOrganization(formData: FormData): Promise<OrganizationActionResult> {
  const parsed = z.object({
    businessName: z.string().trim().min(1).max(160),
    supportEmail: z.email(),
    countryCode: z.string().trim().min(2).max(8),
    whatsappNumber: z.string().trim().min(1).max(40),
    gstin: z.string().trim().max(30),
    facebookUrl: optionalHttpUrl,
    instagramUrl: optionalHttpUrl,
    logoPath: z.string().trim().max(500),
    faviconPath: z.string().trim().max(500),
    paymentQrPath: z.string().trim().max(500),
  }).safeParse({
    businessName: String(formData.get("businessName") ?? ""),
    supportEmail: String(formData.get("supportEmail") ?? ""),
    countryCode: String(formData.get("countryCode") ?? ""),
    whatsappNumber: String(formData.get("whatsappNumber") ?? ""),
    gstin: String(formData.get("gstin") ?? ""),
    facebookUrl: String(formData.get("facebookUrl") ?? ""),
    instagramUrl: String(formData.get("instagramUrl") ?? ""),
    logoPath: String(formData.get("logoPath") ?? ""),
    faviconPath: String(formData.get("faviconPath") ?? ""),
    paymentQrPath: String(formData.get("paymentQrPath") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the organization details." };

  const { supabase, user } = await requireStaff();
  await io();
  const { data: adminRoles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin");
  if (!adminRoles?.length) return { error: "Only administrators can update organization settings." };

  const { error } = await supabase
    .from("business_settings")
    .upsert({
      id: 1,
      business_name: parsed.data.businessName,
      support_email: parsed.data.supportEmail,
      country_code: parsed.data.countryCode,
      whatsapp_number: parsed.data.whatsappNumber,
      gstin: parsed.data.gstin,
      facebook_url: parsed.data.facebookUrl,
      instagram_url: parsed.data.instagramUrl,
      logo_path: parsed.data.logoPath || null,
      favicon_path: parsed.data.faviconPath || null,
      payment_qr_path: parsed.data.paymentQrPath || null,
      updated_by: user.id,
updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
  if (error) {
    console.error("Could not update organization settings.", error);
    return { error: "Organization settings could not be saved." };
  }
  // Refresh cached branding assets (logo, favicon, payment QR) on the next request.
  updateTag("branding");
  return {};
}

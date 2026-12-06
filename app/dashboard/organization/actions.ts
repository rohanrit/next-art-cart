"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";

export type OrganizationActionResult = { error?: string };

export async function saveOrganization(formData: FormData): Promise<OrganizationActionResult> {
  const parsed = z.object({
    businessName: z.string().trim().min(1).max(160),
    supportEmail: z.email(),
    countryCode: z.string().trim().min(2).max(8),
    whatsappNumber: z.string().trim().min(1).max(40),
    gstin: z.string().trim().max(30),
  }).safeParse({
    businessName: String(formData.get("businessName") ?? ""),
    supportEmail: String(formData.get("supportEmail") ?? ""),
    countryCode: String(formData.get("countryCode") ?? ""),
    whatsappNumber: String(formData.get("whatsappNumber") ?? ""),
    gstin: String(formData.get("gstin") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the organization details." };

  const { supabase, user } = await requireStaff();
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
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
  if (error) {
    console.error("Could not update organization settings.", error);
    return { error: "Organization settings could not be saved." };
  }
  return {};
}

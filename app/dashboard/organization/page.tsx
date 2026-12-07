import { requireStaff } from "@/lib/auth";
import { OrganizationForm } from "./organization-form";
import { Suspense } from "react";

export const instant = false;

export default async function OrganizationPage() {
  const { supabase, user } = await requireStaff();
  const [{ data: settings }, { data: roles }] = await Promise.all([
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch"><div><h1>Organization</h1><p>Business profile and support details.</p></div></div>
      <Suspense fallback={<div className="skeleton" style={{ height: 400 }} />}>
        <OrganizationForm
          organization={{
            business_name: settings?.business_name ?? "TheArtCart",
            support_email: settings?.support_email ?? "",
            country_code: settings?.country_code ?? "IN",
            whatsapp_number: settings?.whatsapp_number ?? "",
            gstin: settings?.gstin ?? "",
          }}
          isAdmin={Boolean(roles?.some((role) => role.role === "admin"))}
        />
      </Suspense>
    </>
  );
}

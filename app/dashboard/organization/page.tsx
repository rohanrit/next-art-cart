import { Suspense } from "react";
import { Building2 } from "lucide-react";
import { DashboardLoader } from "@/components/dashboard-loader";
import { requireStaff } from "@/lib/auth";
import { OrganizationForm } from "./organization-form";

export const instant = false;

export default async function OrganizationPage() {
  const { supabase, user } = await requireStaff();
  const [{ data: settings }, { data: roles }] = await Promise.all([
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <Building2 size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">Organization</h2>
              <p className="text-sm text-gray-700">Business profile and support details.</p>
            </div>
          </div>
        </div>
      </div>
      <Suspense fallback={<DashboardLoader label="Loading organization" />}>
        <OrganizationForm
          organization={{
            business_name: settings?.business_name ?? "TheArtCart",
            support_email: settings?.support_email ?? "",
            country_code: settings?.country_code ?? "IN",
            whatsapp_number: settings?.whatsapp_number ?? "",
            gstin: settings?.gstin ?? "",
            facebook_url: settings?.facebook_url ?? "",
            instagram_url: settings?.instagram_url ?? "",
            logo_path: settings?.logo_path ?? "",
            favicon_path: settings?.favicon_path ?? "",
            payment_qr_path: settings?.payment_qr_path ?? "",
          }}
          isAdmin={Boolean(roles?.some((role) => role.role === "admin"))}
          updatedAt={settings?.updated_at ?? null}
        />
      </Suspense>
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatDateTime } from "@/lib/format";
import { MediaField } from "@/components/media-field";
import { saveOrganization, type OrganizationActionResult } from "./actions";

type Organization = {
  business_name: string;
  support_email: string;
  country_code: string;
  whatsapp_number: string;
  gstin: string;
  facebook_url: string;
  instagram_url: string;
  logo_path: string;
  favicon_path: string;
  payment_qr_path: string;
};

const inputClass =
  "min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a] disabled:bg-[#f8fafc] disabled:text-[#667085]";

const sectionHeading =
  "col-span-full mb-2 mt-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600 max-[680px]:col-auto";

export function OrganizationForm({
  organization,
  isAdmin,
  updatedAt,
}: {
  organization: Organization;
  isAdmin: boolean;
  updatedAt?: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [logoPath, setLogoPath] = useState(organization.logo_path);
  const [faviconPath, setFaviconPath] = useState(organization.favicon_path);
  const [paymentQrPath, setPaymentQrPath] = useState(organization.payment_qr_path);

  function submit(formData: FormData) {
    setError("");
    setSuccess("");
    startTransition(async () => {
      const result: OrganizationActionResult = await saveOrganization(formData);
      if (result.error) setError(result.error);
      else {
        setSuccess("Organization settings saved.");
        router.refresh();
      }
    });
  }

  return (
    <form className="mb-[14px] rounded-[13px] border border-dashboard-border bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,.06)]" action={submit}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="m-0 text-[13px] font-bold uppercase tracking-[0.08em] text-slate-600">Business settings</h2>
          <p className="m-0 mt-1 text-[12px] text-slate-500">
            {updatedAt ? `Last updated ${formatDateTime(updatedAt)}` : "Not saved yet."}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold uppercase tracking-[0.04em] ${
            isAdmin ? "border-[#c7d2fe] bg-[#eef2ff] text-[#4338ca]" : "border-slate-300 bg-slate-50 text-slate-600"
          }`}
        >
          {isAdmin ? "Admin access" : "Read only"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
        <h3 className={sectionHeading}>Business profile</h3>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="businessName">Business name</label><input className={inputClass} id="businessName" name="businessName" defaultValue={organization.business_name} disabled={!isAdmin} required /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="gstin">GSTIN</label><input className={inputClass} id="gstin" name="gstin" defaultValue={organization.gstin} disabled={!isAdmin} /></div>
        <h3 className={sectionHeading}>Support contact</h3>
        <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto"><label htmlFor="supportEmail">Support email</label><input className={inputClass} id="supportEmail" name="supportEmail" type="email" defaultValue={organization.support_email} disabled={!isAdmin} required /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="countryCode">Country code</label><input className={inputClass} id="countryCode" name="countryCode" defaultValue={organization.country_code} disabled={!isAdmin} required /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="whatsappNumber">WhatsApp number</label><input className={inputClass} id="whatsappNumber" name="whatsappNumber" defaultValue={organization.whatsapp_number} disabled={!isAdmin} required /></div>
        <h3 className={sectionHeading}>Social links</h3>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="facebookUrl">Facebook URL</label><input className={inputClass} id="facebookUrl" name="facebookUrl" type="url" placeholder="https://facebook.com/your-page" defaultValue={organization.facebook_url} disabled={!isAdmin} /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="instagramUrl">Instagram URL</label><input className={inputClass} id="instagramUrl" name="instagramUrl" type="url" placeholder="https://instagram.com/your-page" defaultValue={organization.instagram_url} disabled={!isAdmin} /></div>
        <h3 className={sectionHeading}>Brand assets</h3>
        <MediaField id="logoPath" label="Logo" value={logoPath} onChange={setLogoPath} disabled={!isAdmin} hint="Shown in the site header and shared pages." />
        <MediaField id="faviconPath" label="Favicon" value={faviconPath} onChange={setFaviconPath} disabled={!isAdmin} hint="Browser tab icon. A square PNG works best." />
        <div className="col-span-full max-[680px]:col-auto">
          <MediaField id="paymentQrPath" label="Payment QR" value={paymentQrPath} onChange={setPaymentQrPath} disabled={!isAdmin} hint="Displayed to customers on shared quotations." />
        </div>
      </div>
      {error ? <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p> : null}
      {success ? <p className="my-[14px] rounded-[9px] bg-[#ecfdf3] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#067647]" role="status">{success}</p> : null}
      {isAdmin ? (
        <div className="flex gap-[10px] max-[680px]:flex-col max-[680px]:items-stretch">
          <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Saving…" : "Save organization"}</button>
        </div>
      ) : (
        <p className="m-0 text-[12px] text-[#475467]">Only administrators can update organization settings.</p>
      )}
    </form>
  );
}

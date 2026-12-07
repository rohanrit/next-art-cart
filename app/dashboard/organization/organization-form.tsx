"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveOrganization, type OrganizationActionResult } from "./actions";

type Organization = {
  business_name: string;
  support_email: string;
  country_code: string;
  whatsapp_number: string;
  gstin: string;
};

export function OrganizationForm({ organization, isAdmin }: { organization: Organization; isAdmin: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
      <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
        <div className="mb-4 grid gap-[7px]"><label htmlFor="businessName">Business name</label><input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="businessName" name="businessName" defaultValue={organization.business_name} disabled={!isAdmin} required /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="supportEmail">Support email</label><input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="supportEmail" name="supportEmail" type="email" defaultValue={organization.support_email} disabled={!isAdmin} required /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="countryCode">Country code</label><input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="countryCode" name="countryCode" defaultValue={organization.country_code} disabled={!isAdmin} required /></div>
        <div className="mb-4 grid gap-[7px]"><label htmlFor="whatsappNumber">WhatsApp number</label><input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="whatsappNumber" name="whatsappNumber" defaultValue={organization.whatsapp_number} disabled={!isAdmin} required /></div>
        <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto"><label htmlFor="gstin">GSTIN</label><input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="gstin" name="gstin" defaultValue={organization.gstin} disabled={!isAdmin} /></div>
      </div>
      {error ? <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p> : null}
      {success ? <p className="my-[14px] rounded-[9px] bg-[#ecfdf3] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#067647]" role="status">{success}</p> : null}
      {isAdmin ? <div className="flex gap-[10px] max-[680px]:flex-col max-[680px]:items-stretch"><button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Saving…" : "Save organization"}</button></div> : <p className="text-[#475467]" style={{ fontSize: 12 }}>Only administrators can update organization settings.</p>}
    </form>
  );
}

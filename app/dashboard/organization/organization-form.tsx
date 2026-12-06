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
    <form className="template-form" action={submit}>
      <div className="form-grid">
        <div className="field"><label htmlFor="businessName">Business name</label><input className="input" id="businessName" name="businessName" defaultValue={organization.business_name} disabled={!isAdmin} required /></div>
        <div className="field"><label htmlFor="supportEmail">Support email</label><input className="input" id="supportEmail" name="supportEmail" type="email" defaultValue={organization.support_email} disabled={!isAdmin} required /></div>
        <div className="field"><label htmlFor="countryCode">Country code</label><input className="input" id="countryCode" name="countryCode" defaultValue={organization.country_code} disabled={!isAdmin} required /></div>
        <div className="field"><label htmlFor="whatsappNumber">WhatsApp number</label><input className="input" id="whatsappNumber" name="whatsappNumber" defaultValue={organization.whatsapp_number} disabled={!isAdmin} required /></div>
        <div className="field field-wide"><label htmlFor="gstin">GSTIN</label><input className="input" id="gstin" name="gstin" defaultValue={organization.gstin} disabled={!isAdmin} /></div>
      </div>
      {error ? <p className="form-message form-message-error" role="alert">{error}</p> : null}
      {success ? <p className="form-message form-message-success" role="status">{success}</p> : null}
      {isAdmin ? <div className="template-form-actions"><button className="button button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save organization"}</button></div> : <p className="muted" style={{ fontSize: 12 }}>Only administrators can update organization settings.</p>}
    </form>
  );
}

"use client";

import { useActionState } from "react";
import Link from "next/link";
import { DateSelect } from "@/components/date-select";
import { countryCodes, enquiryInterests, enquirySources, enquiryThemes } from "@/lib/enquiry-options";
import { submitEnquiry, type EnquiryState } from "./actions";

const initialState: EnquiryState = {};

type EnquiryFormProps = {
  source: (typeof enquirySources)[number];
  referralCode: string;
};

export function EnquiryForm({ source, referralCode }: EnquiryFormProps) {
  const [state, formAction, pending] = useActionState(submitEnquiry, initialState);

  if (state.status === "success") {
    return (
      <section className="rounded-2xl border border-line bg-white p-6 shadow-[0_8px_25px_#18223008] max-[680px]:p-[17px]">
        <div className="my-[14px] rounded-[9px] bg-[#ecfdf3] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#067647]" role="status">{state.message}</div>
        <p className="text-[#475467]" style={{ fontSize: 13, lineHeight: 1.6 }}>
          A member of our team will contact you using the details you provided.
        </p>
        <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc] mt-3" href="/">Back to TheArtCart</Link>
      </section>
    );
  }

  return (
    <form action={formAction} className="rounded-2xl border border-line bg-white p-6 shadow-[0_8px_25px_#18223008] max-[680px]:p-[17px]">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="referralCode" value={referralCode} />
      <h2 className="mb-[14px] mt-[9px] border-b border-line pb-[10px] text-[13px] font-bold">Your contact details</h2>
      <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="name">Your name *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="name" name="name" autoComplete="name" required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="email">Email address *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="countryCode">Country code *</label>
          <select className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="countryCode" name="countryCode" defaultValue="" required>
            <option value="" disabled>Choose country</option>
            {countryCodes.map(([code, dialCode, countryName]) => (
              <option key={code} value={code}>{countryName} ({dialCode})</option>
            ))}
          </select>
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="whatsapp">WhatsApp number *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" required />
        </div>
      </div>

      <h2 className="mb-[14px] mt-[9px] border-b border-line pb-[10px] text-[13px] font-bold">Delivery address</h2>
      <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
        <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto">
          <label htmlFor="deliveryArea">Flat, house, street or area</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryArea" name="deliveryArea" autoComplete="street-address" />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="deliveryCity">City or district *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryCity" name="deliveryCity" autoComplete="address-level2" required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="deliveryState">State or province *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryState" name="deliveryState" autoComplete="address-level1" required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="deliveryCountry">Country *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryCountry" name="deliveryCountry" autoComplete="country-name" required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="deliveryPincode">Postal code *</label>
          <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryPincode" name="deliveryPincode" autoComplete="postal-code" required />
        </div>
      </div>

      <h2 className="mb-[14px] mt-[9px] border-b border-line pb-[10px] text-[13px] font-bold">Your requirements</h2>
      <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
        <DateSelect id="travelDate" name="travelDate" label="When are you travelling?" />
        <DateSelect id="targetDate" name="targetDate" label="By when do you need your order? *" required />
        <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto">
          <label htmlFor="theme">Theme *</label>
          <select className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="theme" name="theme" defaultValue="" required>
            <option value="" disabled>Choose a theme</option>
            {enquiryThemes.map((theme) => <option key={theme} value={theme}>{theme}</option>)}
          </select>
        </div>
        <fieldset className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto" style={{ border: 0, padding: 0, margin: "0 0 16px" }}>
          <legend className="text-[12px] font-bold text-[#344054]" style={{ marginBottom: 8 }}>What are you interested in? *</legend>
          <div className="grid grid-cols-2 gap-2 max-[680px]:grid-cols-1">
            {enquiryInterests.map((interest) => (
              <label className="flex min-h-10 items-center gap-[9px] rounded-[9px] border border-line px-[10px] py-2 text-[12px] text-[#475467]" key={interest.value}>
                <input type="checkbox" name="interests" value={interest.value} />
                {interest.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      {state.status === "error" && (
        <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{state.message}</p>
      )}
      <div className="mt-5 flex items-center justify-between gap-3 max-[680px]:flex-col max-[680px]:items-stretch">
        <small>* Required fields. Your details are used to prepare this enquiry.</small>
        <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>
          {pending ? "Submitting…" : "Send enquiry"}
        </button>
      </div>
    </form>
  );
}

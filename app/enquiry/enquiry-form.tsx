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
      <section className="rounded-2xl border border-line bg-white p-6 shadow-sm max-mobile:p-4.25">
        <div className="my-3.5 rounded-9 bg-emerald-50 px-3.25 py-2.75 text-xs leading-normal text-emerald-700" role="status">{state.message}</div>
        <p className="text-slate-600" style={{ fontSize: 13, lineHeight: 1.6 }}>
          A member of our team will contact you using the details you provided.
        </p>
        <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75 mt-3" href="/">Back to TheArtCart</Link>
      </section>
    );
  }

  return (
    <form action={formAction} className="rounded-2xl border border-line bg-white p-6 shadow-sm max-mobile:p-4.25">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="referralCode" value={referralCode} />
      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold">Your contact details</h2>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
        <div className="mb-4">
          <label htmlFor="name">Your name *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="name" name="name" autoComplete="name" required />
        </div>
        <div className="mb-4">
          <label htmlFor="email">Email address *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="mb-4">
          <label htmlFor="countryCode">Country code *</label>
          <select className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="countryCode" name="countryCode" defaultValue="" required>
            <option value="" disabled>Choose country</option>
            {countryCodes.map(([code, dialCode, countryName]) => (
              <option key={code} value={code}>{countryName} ({dialCode})</option>
            ))}
          </select>
        </div>
        <div className="mb-4">
          <label htmlFor="whatsapp">WhatsApp number *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" required />
        </div>
      </div>

      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold">Delivery address</h2>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
        <div className="col-span-full mb-4 max-mobile:col-auto">
          <label htmlFor="deliveryArea">Flat, house, street or area</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryArea" name="deliveryArea" autoComplete="street-address" />
        </div>
        <div className="mb-4">
          <label htmlFor="deliveryCity">City or district *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryCity" name="deliveryCity" autoComplete="address-level2" required />
        </div>
        <div className="mb-4">
          <label htmlFor="deliveryState">State or province *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryState" name="deliveryState" autoComplete="address-level1" required />
        </div>
        <div className="mb-4">
          <label htmlFor="deliveryCountry">Country *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryCountry" name="deliveryCountry" autoComplete="country-name" required />
        </div>
        <div className="mb-4">
          <label htmlFor="deliveryPincode">Postal code *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="deliveryPincode" name="deliveryPincode" autoComplete="postal-code" required />
        </div>
      </div>

      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold">Your requirements</h2>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
        <DateSelect id="travelDate" name="travelDate" label="When are you travelling?" />
        <DateSelect id="targetDate" name="targetDate" label="By when do you need your order? *" required />
        <div className="col-span-full mb-4 max-mobile:col-auto">
          <label htmlFor="theme">Theme *</label>
          <select className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="theme" name="theme" defaultValue="" required>
            <option value="" disabled>Choose a theme</option>
            {enquiryThemes.map((theme) => <option key={theme} value={theme}>{theme}</option>)}
          </select>
        </div>
        <fieldset className="col-span-full mb-4 max-mobile:col-auto" style={{ border: 0, padding: 0, margin: "0 0 16px" }}>
          <legend className="text-xs tracking-wide text-slate-600" style={{ marginBottom: 8 }}>What are you interested in? *</legend>
          <div className="grid grid-cols-2 gap-2 max-mobile:grid-cols-1">
            {enquiryInterests.map((interest) => (
              <label className="mb-0 flex min-h-10 items-center gap-2.25 rounded-9 border border-line px-2.5 py-2 text-xs text-slate-600" key={interest.value}>
                <input type="checkbox" name="interests" value={interest.value} />
                {interest.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      {state.status === "error" && (
        <p className="my-3.5 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">{state.message}</p>
      )}
      <div className="mt-5 flex items-center justify-between gap-3 max-mobile:flex-col max-mobile:items-stretch">
        <small>* Required fields. Your details are used to prepare this enquiry.</small>
        <button className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>
          {pending ? "Submitting…" : "Send enquiry"}
        </button>
      </div>
    </form>
  );
}

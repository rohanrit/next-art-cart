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
      <section className="form-card">
        <div className="form-message form-message-success" role="status">{state.message}</div>
        <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
          A member of our team will contact you using the details you provided.
        </p>
        <Link className="button button-quiet" href="/">Back to TheArtCart</Link>
      </section>
    );
  }

  return (
    <form action={formAction} className="form-card">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="referralCode" value={referralCode} />
      <h2 className="form-section-title">Your contact details</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="name">Your name *</label>
          <input className="input" id="name" name="name" autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="email">Email address *</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="countryCode">WhatsApp country code *</label>
          <select className="select" id="countryCode" name="countryCode" defaultValue="" required>
            <option value="" disabled>Choose code</option>
            {countryCodes.map(([code, dialCode]) => (
              <option key={code} value={code}>{code} ({dialCode})</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="whatsapp">WhatsApp number *</label>
          <input className="input" id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" required />
        </div>
      </div>

      <h2 className="form-section-title">Delivery address</h2>
      <div className="form-grid">
        <div className="field field-wide">
          <label htmlFor="deliveryArea">Flat, house, street or area</label>
          <input className="input" id="deliveryArea" name="deliveryArea" autoComplete="street-address" />
        </div>
        <div className="field">
          <label htmlFor="deliveryCity">City or district *</label>
          <input className="input" id="deliveryCity" name="deliveryCity" autoComplete="address-level2" required />
        </div>
        <div className="field">
          <label htmlFor="deliveryState">State or province *</label>
          <input className="input" id="deliveryState" name="deliveryState" autoComplete="address-level1" required />
        </div>
        <div className="field">
          <label htmlFor="deliveryCountry">Country *</label>
          <input className="input" id="deliveryCountry" name="deliveryCountry" autoComplete="country-name" required />
        </div>
        <div className="field">
          <label htmlFor="deliveryPincode">Postal code *</label>
          <input className="input" id="deliveryPincode" name="deliveryPincode" autoComplete="postal-code" required />
        </div>
      </div>

      <h2 className="form-section-title">Your requirements</h2>
      <div className="form-grid">
        <DateSelect id="travelDate" name="travelDate" label="When are you travelling?" />
        <DateSelect id="targetDate" name="targetDate" label="By when do you need your order? *" required />
        <div className="field field-wide">
          <label htmlFor="theme">Theme *</label>
          <select className="select" id="theme" name="theme" defaultValue="" required>
            <option value="" disabled>Choose a theme</option>
            {enquiryThemes.map((theme) => <option key={theme} value={theme}>{theme}</option>)}
          </select>
        </div>
        <fieldset className="field field-wide" style={{ border: 0, padding: 0, margin: "0 0 16px" }}>
          <legend className="field-label" style={{ marginBottom: 8 }}>What are you interested in? *</legend>
          <div className="check-grid">
            {enquiryInterests.map((interest) => (
              <label className="check-option" key={interest.value}>
                <input type="checkbox" name="interests" value={interest.value} />
                {interest.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field field-wide">
          <label htmlFor="interestOther">Tell us more about your other idea (optional)</label>
          <input className="input" id="interestOther" name="interestOther" />
        </div>
      </div>
      {state.status === "error" && (
        <p className="form-message form-message-error" role="alert">{state.message}</p>
      )}
      <div className="form-footer">
        <small>* Required fields. Your details are used to prepare this enquiry.</small>
        <button className="button button-primary" type="submit" disabled={pending}>
          {pending ? "Submitting…" : "Send enquiry"}
        </button>
      </div>
    </form>
  );
}

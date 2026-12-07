"use server";

import { z } from "zod";
import {
  enquiryInterestValues,
  enquirySources,
  enquiryThemes,
} from "@/lib/enquiry-options";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type EnquiryState = {
  status?: "success" | "error";
  message?: string;
};

const enquirySchema = z.object({
  name: z.string().trim().min(1, "Enter your name."),
  whatsapp: z.string().trim().min(1, "Enter your WhatsApp number."),
  countryCode: z.string().trim().min(1, "Choose a country code."),
  email: z.email("Enter a valid email address."),
  deliveryArea: z.string(),
  deliveryCity: z.string().trim().min(1, "Enter your city or district."),
  deliveryState: z.string().trim().min(1, "Enter your state or province."),
  deliveryCountry: z.string().trim().min(1, "Enter your country."),
  deliveryPincode: z.string().trim().min(1, "Enter your postal code."),
  targetDate: z.iso.date("Choose a valid needed-by date."),
  travelDate: z.union([z.literal(""), z.iso.date()]),
  theme: z.enum(enquiryThemes),
  interests: z.array(z.enum(enquiryInterestValues)).min(1),
  interestOther: z.string(),
  source: z.enum(enquirySources),
  referralCode: z.string(),
});

export async function submitEnquiry(
  _previousState: EnquiryState,
  formData: FormData
): Promise<EnquiryState> {
  const parsed = enquirySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
    countryCode: String(formData.get("countryCode") ?? ""),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    deliveryArea: String(formData.get("deliveryArea") ?? ""),
    deliveryCity: String(formData.get("deliveryCity") ?? ""),
    deliveryState: String(formData.get("deliveryState") ?? ""),
    deliveryCountry: String(formData.get("deliveryCountry") ?? ""),
    deliveryPincode: String(formData.get("deliveryPincode") ?? ""),
    targetDate: String(formData.get("targetDate") ?? ""),
    travelDate: String(formData.get("travelDate") ?? ""),
    theme: String(formData.get("theme") ?? ""),
    interests: formData.getAll("interests").map(String),
    interestOther: String(formData.get("interestOther") ?? ""),
    source: String(formData.get("source") ?? "website_form"),
    referralCode: String(formData.get("referralCode") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the form and try again.",
    };
  }

  const enquiry = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("submit_lead", {
    p_name: enquiry.name,
    p_whatsapp_number: enquiry.whatsapp,
    p_country_code: enquiry.countryCode,
    p_email: enquiry.email,
    p_delivery_area: enquiry.deliveryArea || null,
    p_delivery_city: enquiry.deliveryCity,
    p_delivery_state: enquiry.deliveryState,
    p_delivery_country: enquiry.deliveryCountry,
    p_delivery_pincode: enquiry.deliveryPincode,
    p_target_date: enquiry.targetDate,
    p_travel_date: enquiry.travelDate || null,
    p_theme: enquiry.theme,
    p_interests: enquiry.interests,
    p_interest_other: enquiry.interestOther || null,
    p_source: enquiry.source,
    p_referral_code: enquiry.referralCode || null,
  });

  if (error) {
    console.error("Could not submit a customer enquiry.", error);
    return {
      status: "error",
      message: "We couldn't submit your enquiry. Please check your details and try again.",
    };
  }

  return {
    status: "success",
    message: "Your enquiry has been received. Our team will be in touch soon.",
  };
}

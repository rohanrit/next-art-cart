"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type ShareQuotationResult = {
  token?: string;
  error?: string;
};

export async function shareQuotation(quotationId: string): Promise<ShareQuotationResult> {
  const parsedId = z.uuid().safeParse(quotationId);
  if (!parsedId.success) {
    return { error: "Invalid quotation." };
  }

  const { supabase } = await requireStaff();
  const { data: quotation, error: quotationError } = await supabase
    .from("quotations")
    .select("id,status")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (quotationError || !quotation) {
    console.error("Could not load quotation for sharing.", quotationError);
    return { error: "The quotation could not be found." };
  }

  if (quotation.status === "draft") {
    const { error } = await supabase.rpc("submit_quotation", {
      p_quotation_id: quotation.id,
    });
    if (error) {
      console.error("Could not submit quotation.", error);
      return { error: "The quotation could not be submitted. Add at least one product and try again." };
    }
  } else if (quotation.status !== "submitted") {
    return { error: "Only draft or submitted quotations can be shared." };
  }

  const { data: token, error: tokenError } = await supabase.rpc(
    "create_quotation_share_token",
    { p_quotation_id: quotation.id }
  );

  if (tokenError || !token) {
    console.error("Could not create quotation share link.", tokenError);
    return { error: "The quotation was submitted, but a customer link could not be created." };
  }

  const appUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "";
  if (appUrl) {
    const adminSupabase = createSupabaseAdminClient();
    const shareUrl = `${appUrl.replace(/\/$/, "")}/quote/${token}`;
    const { data: outbox } = await adminSupabase
      .from("customer_email_outbox")
      .select("id,metadata")
      .eq("quotation_id", parsedId.data)
      .eq("event_type", "quotation_shared")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (outbox) {
      await adminSupabase
        .from("customer_email_outbox")
        .update({
          metadata: {
            ...((outbox.metadata as Record<string, unknown>) ?? {}),
            shareUrl,
          },
        })
        .eq("id", outbox.id);
    }
  }

  return { token };
}

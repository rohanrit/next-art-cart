"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ApprovalState = {
  status?: "success" | "error";
  message?: string;
};

const approvalSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  approverName: z.string().trim().min(1, "Enter your name to approve this quotation.").max(160),
});

export async function approveQuotation(
  _previousState: ApprovalState,
  formData: FormData
): Promise<ApprovalState> {
  const parsed = approvalSchema.safeParse({
    token: String(formData.get("token") ?? ""),
    approverName: String(formData.get("approverName") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Enter your name to approve this quotation.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("approve_customer_quotation", {
    p_token: parsed.data.token,
    p_approver_name: parsed.data.approverName,
  });

  if (error) {
    return {
      status: "error",
      message: "Approval could not be completed. This link may have expired or the quotation may already be approved.",
    };
  }

  return {
    status: "success",
    message: "Quotation approved. Your order has been created.",
  };
}

"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type DesignDecisionState = {
  status?: "success" | "error";
  message?: string;
};

const decisionSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(1000),
});

export async function decideDesignTask(
  _previousState: DesignDecisionState,
  formData: FormData
): Promise<DesignDecisionState> {
  const parsed = decisionSchema.safeParse({
    token: String(formData.get("token") ?? ""),
    decision: String(formData.get("decision") ?? ""),
    note: String(formData.get("note") ?? ""),
  });

  if (!parsed.success) {
    return { status: "error", message: "Choose approve or reject to continue." };
  }

  if (parsed.data.decision === "rejected" && !parsed.data.note.trim()) {
    return { status: "error", message: "Add a note explaining the rejection." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("decide_design_task", {
    p_token: parsed.data.token,
    p_decision: parsed.data.decision,
    p_note: parsed.data.note,
  });

  if (error) {
    return {
      status: "error",
      message: "This action could not be completed. The link may have expired or already been used.",
    };
  }

  return {
    status: "success",
    message:
      parsed.data.decision === "approved"
        ? "Thank you — your approval has been recorded. The order will move to Printing."
        : "Your rejection has been recorded. The team will follow up with a new design.",
  };
}

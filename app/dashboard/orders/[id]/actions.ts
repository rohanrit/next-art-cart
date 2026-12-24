"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { nextStep, prevStep, workflowTimeline } from "@/lib/order-workflow";

export type WorkflowActionResult = { error?: string };
export type SharePartnerResult = { token?: string; error?: string };
export type ShareDesignResult = { token?: string; error?: string };
export type CheckDeadlinesResult = { notifications?: number; error?: string };

const packagingSchema = z.object({
  orderId: z.uuid(),
  action: z.enum(["advance", "return"]),
  note: z.string().max(1000).default(""),
});

export async function advancePackagingStage(
  orderId: string,
  action: "advance" | "return",
  note = ""
): Promise<WorkflowActionResult> {
  const parsed = packagingSchema.safeParse({ orderId, action, note });
  if (!parsed.success) {
    return { error: "The packaging update was not valid." };
  }

  const { supabase } = await requireStaff();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id,workflow_stage,workflow_substep")
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (error || !order) {
    console.error("Could not load the order for a packaging update.", error);
    return { error: "The order could not be found." };
  }

  if (order.workflow_stage !== "packaging") {
    return { error: "Packaging controls are only available while the order is in the Packaging stage." };
  }

  const current = { stage: order.workflow_stage, substep: order.workflow_substep };
  const target = parsed.data.action === "advance" ? nextStep(current) : prevStep(current);
  const actionRpc = target.stage === "completed" ? "complete" : parsed.data.action;

  const { error: rpcError } = await supabase.rpc("advance_order_stage", {
    p_order_id: order.id,
    p_stage: target.stage,
    p_substep: target.substep,
    p_action: actionRpc,
    p_note: parsed.data.note,
  });

  if (rpcError) {
    console.error("Could not update the order packaging stage.", rpcError);
    return { error: "The packaging stage could not be updated." };
  }

  return {};
}

const deliveryDocumentSchema = z.object({
  orderId: z.uuid(),
  deliveryMethod: z.enum(["courier", "pickup"]).default("courier"),
  carrierName: z.string().max(160).default(""),
  trackingNumber: z.string().max(160).default(""),
  notes: z.string().max(1000).default(""),
});

export async function generateDeliveryDocument(input: {
  orderId: string;
  deliveryMethod?: "courier" | "pickup";
  carrierName?: string;
  trackingNumber?: string;
  notes?: string;
}): Promise<WorkflowActionResult> {
  const parsed = deliveryDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "The delivery document request was not valid." };
  }

  const { orderId, deliveryMethod, notes } = parsed.data;
  const carrierName = parsed.data.carrierName.trim();
  const trackingNumber = parsed.data.trackingNumber.trim();

  if (deliveryMethod === "courier" && (!carrierName || !trackingNumber)) {
    return { error: "Courier partner name and tracking number are required to generate the delivery document." };
  }

  const { supabase } = await requireStaff();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id,workflow_stage,workflow_substep")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !order) {
    console.error("Could not load the order for the delivery document.", error);
    return { error: "The order could not be found." };
  }

  if (order.workflow_stage !== "delivery" || order.workflow_substep !== "delivery_dispatch") {
    if (order.workflow_stage === "delivery" || order.workflow_stage === "completed") return {};
    return { error: "The delivery document can only be generated at the Dispatch step." };
  }

  // Use the already-deployed dispatch-details RPC so courier name, tracking
  // number and notes are persisted before the delivery document is opened.
  const { error: detailsError } = await supabase.rpc("update_order_delivery_details", {
    p_order_id: order.id,
    p_delivery_method: deliveryMethod,
    p_carrier_name: carrierName,
    p_tracking_number: trackingNumber,
    p_dispatch_notes: notes,
  });
  if (detailsError) {
    console.error("Could not save the dispatch details for the delivery document.", detailsError);
    return { error: "The courier details could not be saved." };
  }

  const target = nextStep({ stage: order.workflow_stage, substep: order.workflow_substep });
  const { error: rpcError } = await supabase.rpc("advance_order_stage", {
    p_order_id: order.id,
    p_stage: target.stage,
    p_substep: target.substep,
    p_action: "advance",
    p_note: "Delivery document generated",
  });
  if (rpcError) {
    console.error("Could not complete the dispatch step.", rpcError);
    return { error: "The dispatch step could not be updated." };
  }

  return {};
}

const inputSchema = z.object({
  orderId: z.uuid(),
  action: z.enum(["advance", "return"]),
  note: z.string().max(1000),
  deliveryMethod: z.string().max(80).default(""),
  carrierName: z.string().max(160).default(""),
  trackingNumber: z.string().max(160).default(""),
  saveDeliveryDetails: z.boolean().default(true),
});

export async function advanceOrderStage(input: {
  orderId: string;
  action: "advance" | "return";
  note: string;
  deliveryMethod?: string;
  carrierName?: string;
  trackingNumber?: string;
  saveDeliveryDetails?: boolean;
}): Promise<WorkflowActionResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "The workflow update was not valid." };
  }

  const { supabase } = await requireStaff();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id,workflow_stage,workflow_substep")
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (error || !order) {
    console.error("Could not load the order for a workflow update.", error);
    return { error: "The order could not be found." };
  }

  if (order.workflow_stage === "design") {
    return { error: "Design decisions must be recorded through the secure design approval link." };
  }

  const current = { stage: order.workflow_stage, substep: order.workflow_substep };
  const target = parsed.data.action === "advance" ? nextStep(current) : prevStep(current);
  const action = target.stage === "completed" ? "complete" : parsed.data.action;

  const { error: rpcError } = await supabase.rpc("advance_order_stage", {
    p_order_id: order.id,
    p_stage: target.stage,
    p_substep: target.substep,
    p_action: action,
    p_note: parsed.data.note,
  });

  if (rpcError) {
    console.error("Could not update the order stage.", rpcError);
    return { error: "The order stage could not be updated." };
  }

  // Save the actual delivery/approval date when order reaches completed stage,
  // so it's separate from the original due_date field.
  if (target.stage === "completed") {
    const { error: dateError } = await supabase
      .from("orders")
      .update({ due_date_adjusted: new Date().toISOString() })
      .eq("id", order.id);
    if (dateError) {
      console.error("Could not save delivery approval date.", dateError);
      // Don't fail the workflow advance if date save fails
    }
  }

  if (order.workflow_stage === "delivery" && parsed.data.saveDeliveryDetails) {
    const { error: trackingError } = await supabase.rpc("update_order_delivery_details", {
      p_order_id: order.id,
      p_delivery_method: parsed.data.deliveryMethod,
      p_carrier_name: parsed.data.carrierName,
      p_tracking_number: parsed.data.trackingNumber,
      p_dispatch_notes: parsed.data.note,
    });
    if (trackingError) {
      console.error("Could not update delivery tracking details.", trackingError);
      return { error: "The workflow advanced, but delivery tracking details could not be saved." };
    }
  }

  return {};
}

export async function confirmPrintingApproval(
  orderId: string
): Promise<WorkflowActionResult> {
  const parsedId = z.uuid().safeParse(orderId);
  if (!parsedId.success) {
    return { error: "Invalid order." };
  }

  const { supabase } = await requireStaff();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id,workflow_stage,workflow_substep")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (error || !order) {
    console.error("Could not load the order for printing approval.", error);
    return { error: "The order could not be found." };
  }

  if (order.workflow_stage !== "printing" || order.workflow_substep !== "printing_approved") {
    return { error: "Printing approval can only be confirmed at the final printing step." };
  }

  // Reuse an open printing partner link or issue one, then record approval
  // through the same RPC used by partner links so the order advances to Packaging.
  const { data: existing, error: tokenError } = await supabase
    .from("order_partner_tokens")
    .select("token")
    .eq("order_id", order.id)
    .eq("partner_kind", "printing")
    .is("revoked_at", null)
    .is("decision", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (tokenError) {
    console.error("Could not load the printing partner link.", tokenError);
    return { error: "The existing printing partner link could not be loaded." };
  }

  let token = existing?.token ?? "";
  if (!token) {
    const { data: newToken, error: createError } = await supabase.rpc("create_order_partner_token", {
      p_order_id: order.id,
      p_kind: "printing",
    });
    if (createError || !newToken) {
      console.error("Could not create a printing partner link.", createError);
      return { error: "A printing partner link could not be prepared." };
    }
    token = newToken;
  }

  const { error: decisionError } = await supabase.rpc("decide_order_partner_task", {
    p_token: token,
    p_decision: "approved",
    p_note: "Printing approved by staff · proceeding to packaging",
  });
  if (decisionError) {
    console.error("Could not confirm printing approval.", decisionError);
    return { error: "The printing approval could not be confirmed." };
  }

  return {};
}

const partnerSchema = z.object({
  orderId: z.uuid(),
  kind: z.enum(["printing", "delivery"]),
});

export async function shareOrderPartner(
  orderId: string,
  kind: "printing" | "delivery"
): Promise<SharePartnerResult> {
  const parsed = partnerSchema.safeParse({ orderId, kind });
  if (!parsed.success) {
    return { error: "The partner link request was not valid." };
  }

  const { supabase } = await requireStaff();
  const { data: token, error } = await supabase.rpc("create_order_partner_token", {
    p_order_id: parsed.data.orderId,
    p_kind: parsed.data.kind,
  });

  if (error || !token) {
    console.error("Could not create an order partner link.", error);
    return { error: error?.message ?? "The partner link could not be created." };
  }

  return { token };
}

const designSchema = z.object({
  orderId: z.uuid(),
  draftUrls: z.array(z.string().trim().url().max(2048)).min(1).max(20),
});

export async function shareOrderDesign(
  orderId: string,
  draftUrls: string[]
): Promise<ShareDesignResult> {
  const parsed = designSchema.safeParse({ orderId, draftUrls });
  if (!parsed.success) {
    return { error: "Add at least one valid draft design file or URL before sharing." };
  }

  const { supabase } = await requireStaff();
  const draftPathValue = JSON.stringify(parsed.data.draftUrls);
  const { data: token, error } = await supabase.rpc("create_design_share_token", {
    p_order_id: parsed.data.orderId,
    p_design_draft_path: draftPathValue,
  });

  if (error || !token) {
    console.error("Could not create a design share link.", error);
    return { error: error?.message ?? "The design share link could not be created." };
  }

  return { token };
}

function parseDesignDraftUrls(value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return [];
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
    }
  } catch {
    // Older links stored a single URL as plain text.
  }
  return [trimmed];
}

export async function regenerateDesignShare(
  orderId: string
): Promise<ShareDesignResult> {
  const parsedId = z.uuid().safeParse(orderId);
  if (!parsedId.success) {
    return { error: "Invalid order." };
  }

  const { supabase } = await requireStaff();
  const { data: latest, error } = await supabase
    .from("design_share_tokens")
    .select("design_draft_path")
    .eq("order_id", parsedId.data)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Could not load the latest design share link.", error);
    return { error: "The existing design link could not be loaded." };
  }

  const draftUrls = parseDesignDraftUrls(latest?.design_draft_path ?? "");
  if (!draftUrls.length) {
    return { error: "Create a design link with a draft first, then regenerate it." };
  }

  // create_design_share_token revokes the current undecided link before issuing a new one.
  return shareOrderDesign(parsedId.data, draftUrls);
}

export async function regeneratePartnerShare(
  orderId: string,
  kind: "printing" | "delivery"
): Promise<SharePartnerResult> {
  const parsed = partnerSchema.safeParse({ orderId, kind });
  if (!parsed.success) {
    return { error: "The partner link request was not valid." };
  }

  const { supabase } = await requireStaff();
  const { data: tokens, error } = await supabase
    .from("order_partner_tokens")
    .select("id")
    .eq("order_id", parsed.data.orderId)
    .eq("partner_kind", parsed.data.kind)
    .is("revoked_at", null)
    .is("decision", null);

  if (error) {
    console.error("Could not load partner share links.", error);
    return { error: "The existing partner links could not be loaded." };
  }

  for (const token of tokens ?? []) {
    const { error: revokeError } = await supabase.rpc("revoke_order_partner_token", {
      p_token_id: token.id,
    });
    if (revokeError) {
      console.error("Could not revoke a partner share link.", revokeError);
      return { error: "The existing partner link could not be revoked." };
    }
  }

  return shareOrderPartner(parsed.data.orderId, parsed.data.kind);
}

export async function checkOrderDeadlines(
  orderId: string
): Promise<CheckDeadlinesResult> {
  const { supabase } = await requireStaff();
  const { error } = await supabase.rpc("check_order_deadlines", {
    p_order_id: orderId,
  });

  if (error) {
    console.error("Could not check order deadlines.", error);
    return { error: error?.message ?? "The deadlines could not be checked." };
  }

  return {};
}

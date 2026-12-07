"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { nextStep, prevStep } from "@/lib/order-workflow";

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

const inputSchema = z.object({
  orderId: z.uuid(),
  action: z.enum(["advance", "return"]),
  note: z.string().max(1000),
  deliveryMethod: z.string().max(80).default(""),
  carrierName: z.string().max(160).default(""),
  trackingNumber: z.string().max(160).default(""),
});

export async function advanceOrderStage(input: {
  orderId: string;
  action: "advance" | "return";
  note: string;
  deliveryMethod?: string;
  carrierName?: string;
  trackingNumber?: string;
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

  if (order.workflow_stage === "delivery") {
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
  draftUrl: z.string().trim().max(2048),
  selectedImages: z.array(
    z.object({
      id: z.string(),
      file_name: z.string(),
      mime_type: z.string(),
      size_bytes: z.number(),
    })
  ).optional(),
});

export async function shareOrderDesign(
  orderId: string,
  draftUrl = "",
  selectedImages: Array<{ id: string; file_name: string; mime_type: string; size_bytes: number }> = []
): Promise<ShareDesignResult> {
  const parsed = designSchema.safeParse({ orderId, draftUrl, selectedImages });
  if (!parsed.success) {
    return { error: "The design link request was not valid." };
  }
  if (!parsed.data.draftUrl && (!parsed.data.selectedImages || parsed.data.selectedImages.length === 0)) {
    return { error: "Add the draft design image or file link before sharing." };
  }

  const { supabase } = await requireStaff();
  const { data: token, error } = await supabase.rpc("create_design_share_token", {
    p_order_id: parsed.data.orderId,
    p_design_draft_path: parsed.data.draftUrl,
    p_selected_images: parsed.data.selectedImages,
  });

  if (error || !token) {
    console.error("Could not create a design share link.", error);
    return { error: error?.message ?? "The design share link could not be created." };
  }

  return { token };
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

"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";

const itemSchema = z.object({
  productId: z.uuid(),
  quantity: z.coerce.number().int().min(1).max(10000),
});

const quotationSchema = z.object({
  leadId: z.uuid(),
  dueDate: z.iso.date(),
  promisedDate: z.union([z.literal(""), z.iso.date()]),
  customizationBrief: z.string().max(4000),
  subtotal: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0),
  packagingAmount: z.coerce.number().min(0),
  taxAmount: z.coerce.number().min(0),
  totalAmount: z.coerce.number().min(0),
  paymentStatus: z.enum(["pending", "received"]),
  terms: z.string().max(4000),
  notes: z.string().max(4000),
  items: z.array(itemSchema).min(1),
});

export type CreateQuotationResult = {
  quotationId?: string;
  error?: string;
};

export async function createQuotation(formData: FormData): Promise<CreateQuotationResult> {
  const { supabase } = await requireStaff();
  const productIds = formData.getAll("productIds").map(String);
  const parsed = quotationSchema.safeParse({
    leadId: String(formData.get("leadId") ?? ""),
    dueDate: String(formData.get("dueDate") ?? ""),
    promisedDate: String(formData.get("promisedDate") ?? ""),
    customizationBrief: String(formData.get("customizationBrief") ?? ""),
    subtotal: formData.get("subtotal") ?? 0,
    discountAmount: formData.get("discountAmount") ?? 0,
    packagingAmount: formData.get("packagingAmount") ?? 0,
    taxAmount: formData.get("taxAmount") ?? 0,
    totalAmount: formData.get("totalAmount") ?? 0,
    paymentStatus: String(formData.get("paymentStatus") ?? "pending"),
    terms: String(formData.get("terms") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    items: productIds.map((productId) => ({
      productId,
      quantity: formData.get(`quantity_${productId}`),
    })),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the quotation details and try again." };
  }

  if (new Set(parsed.data.items.map((item) => item.productId)).size !== parsed.data.items.length) {
    return { error: "A product can only be added once to the quotation." };
  }

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("id")
    .eq("id", parsed.data.leadId)
    .maybeSingle();

  if (leadError || !lead) {
    console.error("Could not verify the enquiry for a quotation.", leadError);
    return { error: "The selected enquiry could not be found." };
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id,product_code,name,description,unit_price")
    .in("id", parsed.data.items.map((item) => item.productId))
    .eq("is_active", true);

  if (productsError) {
    console.error("Could not verify quotation products.", productsError);
    return { error: "The selected products could not be loaded." };
  }

  if (products?.length !== parsed.data.items.length) {
    return { error: "One or more selected products are no longer available." };
  }

  const { data: quotation, error: quotationError } = await supabase
    .from("quotations")
    .insert({
      lead_id: parsed.data.leadId,
      due_date: parsed.data.dueDate,
      promised_date: parsed.data.promisedDate || null,
      customization_brief: parsed.data.customizationBrief,
      subtotal: parsed.data.subtotal,
      discount_amount: parsed.data.discountAmount,
      packaging_amount: parsed.data.packagingAmount,
      tax_amount: parsed.data.taxAmount,
      total_amount: parsed.data.totalAmount,
      payment_status: parsed.data.paymentStatus,
      delivery_terms: parsed.data.terms || undefined,
      notes: parsed.data.notes,
    })
    .select("id")
    .single();

  if (quotationError || !quotation) {
    console.error("Could not create quotation.", quotationError);
    return { error: "The quotation could not be created." };
  }

  const productById = new Map(products.map((product) => [product.id, product]));
  const itemRows = parsed.data.items.map((item, index) => {
    const product = productById.get(item.productId);
    if (!product) {
      throw new Error(`Verified product ${item.productId} was not available for the quotation.`);
    }
    return {
      quotation_id: quotation.id,
      product_id: product.id,
      product_code: product.product_code,
      product_name: product.name,
      description: product.description,
      quantity: item.quantity,
      unit_price: product.unit_price,
      sort_order: index,
    };
  });

  const { error: itemsError } = await supabase.from("quotation_items").insert(itemRows);
  if (itemsError) {
    console.error("Quotation was created but its product lines could not be saved.", itemsError);
    return {
      error: `Draft ${quotation.id} was created, but its product lines could not be saved. Contact an administrator before retrying.`,
    };
  }

  const { error: leadUpdateError } = await supabase
    .from("leads")
    .update({ status: "contacted" })
    .eq("id", parsed.data.leadId)
    .eq("status", "new");
  if (leadUpdateError) {
    console.error("Quotation was created but the enquiry status could not be updated.", leadUpdateError);
  }

  return { quotationId: quotation.id };
}

export type UpdateQuotationResult = {
  quotationId?: string;
  error?: string;
};

export async function updateQuotation(quotationId: string, formData: FormData): Promise<UpdateQuotationResult> {
  const { supabase } = await requireStaff();
  const parsedId = z.uuid().safeParse(quotationId);
  if (!parsedId.success) {
    return { error: "Invalid quotation." };
  }

  const { data: existing, error: existingError } = await supabase
    .from("quotations")
    .select("id,lead_id,status,payment_status")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (existingError || !existing) {
    console.error("Could not load the quotation for editing.", existingError);
    return { error: "The quotation could not be found." };
  }

  if (existing.status !== "draft") {
    return { error: "Only draft quotations can be edited." };
  }

  if (existing.payment_status === "received") {
    return { error: "Payment has already been received, so this quotation is locked." };
  }

  const productIds = formData.getAll("productIds").map(String);
  const parsed = quotationSchema.safeParse({
    leadId: String(formData.get("leadId") ?? ""),
    dueDate: String(formData.get("dueDate") ?? ""),
    promisedDate: String(formData.get("promisedDate") ?? ""),
    customizationBrief: String(formData.get("customizationBrief") ?? ""),
    subtotal: formData.get("subtotal") ?? 0,
    discountAmount: formData.get("discountAmount") ?? 0,
    packagingAmount: formData.get("packagingAmount") ?? 0,
    taxAmount: formData.get("taxAmount") ?? 0,
    totalAmount: formData.get("totalAmount") ?? 0,
    paymentStatus: String(formData.get("paymentStatus") ?? "pending"),
    terms: String(formData.get("terms") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    items: productIds.map((productId) => ({
      productId,
      quantity: formData.get(`quantity_${productId}`),
    })),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the quotation details and try again." };
  }

  if (parsed.data.leadId !== existing.lead_id) {
    return { error: "The enquiry linked to this quotation cannot be changed." };
  }

  if (new Set(parsed.data.items.map((item) => item.productId)).size !== parsed.data.items.length) {
    return { error: "A product can only be added once to the quotation." };
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id,product_code,name,description,unit_price")
    .in("id", parsed.data.items.map((item) => item.productId))
    .eq("is_active", true);

  if (productsError) {
    console.error("Could not verify quotation products.", productsError);
    return { error: "The selected products could not be loaded." };
  }

  if (products?.length !== parsed.data.items.length) {
    return { error: "One or more selected products are no longer available." };
  }

  const { error: updateError } = await supabase
    .from("quotations")
    .update({
      due_date: parsed.data.dueDate,
      promised_date: parsed.data.promisedDate || null,
      customization_brief: parsed.data.customizationBrief,
      subtotal: parsed.data.subtotal,
      discount_amount: parsed.data.discountAmount,
      packaging_amount: parsed.data.packagingAmount,
      tax_amount: parsed.data.taxAmount,
      total_amount: parsed.data.totalAmount,
      payment_status: parsed.data.paymentStatus,
      delivery_terms: parsed.data.terms,
      notes: parsed.data.notes,
    })
    .eq("id", existing.id)
    .eq("status", "draft");

  if (updateError) {
    console.error("Could not update quotation.", updateError);
    return { error: "The quotation could not be updated." };
  }

  const { error: deleteError } = await supabase.from("quotation_items").delete().eq("quotation_id", existing.id);
  if (deleteError) {
    console.error("Could not replace quotation product lines.", deleteError);
    return { error: "The quotation was updated, but its product lines could not be replaced." };
  }

  const productById = new Map(products.map((product) => [product.id, product]));
  const itemRows = parsed.data.items.map((item, index) => {
    const product = productById.get(item.productId);
    if (!product) {
      throw new Error(`Verified product ${item.productId} was not available for the quotation.`);
    }
    return {
      quotation_id: existing.id,
      product_id: product.id,
      product_code: product.product_code,
      product_name: product.name,
      description: product.description,
      quantity: item.quantity,
      unit_price: product.unit_price,
      sort_order: index,
    };
  });

  const { error: itemsError } = await supabase.from("quotation_items").insert(itemRows);
  if (itemsError) {
    console.error("Quotation was updated but its product lines could not be saved.", itemsError);
    return {
      error: "The quotation was updated, but its product lines could not be saved. Contact an administrator before retrying.",
    };
  }

  return { quotationId: existing.id };
}

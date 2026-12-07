"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";

const productSchema = z.object({
  id: z.uuid().optional(),
  productCode: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(160),
  description: z.string().max(4000),
  category: z.string().trim().min(1).max(120),
  productType: z.enum(["physical", "digital"]),
  unitPrice: z.coerce.number().min(0),
  pricingDetails: z.string().max(4000),
  imageUrl: z.string().max(2048),
  sourceUrl: z.string().max(2048),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

export type ProductActionResult = { error?: string };

export async function saveProduct(formData: FormData): Promise<ProductActionResult> {
  const { supabase, user } = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const parsed = productSchema.safeParse({
    id: id || undefined,
    productCode: String(formData.get("productCode") ?? ""),
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: String(formData.get("category") ?? ""),
    productType: String(formData.get("productType") ?? "physical"),
    unitPrice: formData.get("unitPrice") ?? 0,
    pricingDetails: String(formData.get("pricingDetails") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    sourceUrl: String(formData.get("sourceUrl") ?? ""),
    sortOrder: formData.get("sortOrder") ?? 0,
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the product details." };

  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin");
  if (!roles?.length) return { error: "Only administrators can manage products." };

  const payload = {
    product_code: parsed.data.productCode,
    name: parsed.data.name,
    description: parsed.data.description,
    category: parsed.data.category,
    product_type: parsed.data.productType,
    unit_price: parsed.data.unitPrice,
    pricing_details: parsed.data.pricingDetails,
    image_url: parsed.data.imageUrl || null,
    source_url: parsed.data.sourceUrl || null,
    sort_order: parsed.data.sortOrder,
    is_active: parsed.data.isActive,
  };

  const result = parsed.data.id
    ? await supabase.from("products").update(payload).eq("id", parsed.data.id)
    : await supabase.from("products").insert(payload);
  if (result.error) {
    console.error("Could not save product.", result.error);
    return { error: "The product could not be saved." };
  }
  return {};
}

export async function deleteProduct(productId: string): Promise<ProductActionResult> {
  const parsedId = z.uuid().safeParse(productId);
  if (!parsedId.success) return { error: "Invalid product." };
  const { supabase, user } = await requireStaff();
  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin");
  if (!roles?.length) return { error: "Only administrators can manage products." };
  const { error } = await supabase.from("products").delete().eq("id", parsedId.data);
  if (error) {
    console.error("Could not delete product.", error);
    return { error: "The product could not be deleted. It may be used by an existing quotation." };
  }
  return {};
}

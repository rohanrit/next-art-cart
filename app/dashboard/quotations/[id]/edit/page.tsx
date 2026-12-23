import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { NewQuotationForm } from "../../new/quotation-form";

export const instant = false;

type EditQuotationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditQuotationPage({ params }: EditQuotationPageProps) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const { data: quote, error: quoteError } = await supabase
    .from("quotations")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (quoteError) throw new Error(`Could not load quotation: ${quoteError.message}`);
  if (!quote) notFound();

  if (quote.status !== "draft" || quote.payment_status === "received") {
    redirect(`/dashboard/quotations/${id}`);
  }

  const [leadResult, itemsResult, productResult, usageResult] = await Promise.all([
    supabase
      .from("leads")
      .select("id,enquiry_number,name,email,target_date,theme,product_interest")
      .eq("id", quote.lead_id)
      .single(),
    supabase.from("quotation_items").select("product_id,quantity").eq("quotation_id", id).order("sort_order"),
    supabase
      .from("products")
      .select("id,product_code,name,description,unit_price,category")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("quotation_items").select("product_id"),
  ]);

  if (leadResult.error) throw new Error(`Could not load customer details: ${leadResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not load quotation products: ${itemsResult.error.message}`);
  if (productResult.error) throw new Error(`Could not load products: ${productResult.error.message}`);
  if (usageResult.error) console.error(`Could not load product usage: ${usageResult.error.message}`);

  const usageCounts = new Map<string, number>();
  for (const item of usageResult.data ?? []) {
    usageCounts.set(item.product_id, (usageCounts.get(item.product_id) ?? 0) + 1);
  }
  const products = productResult.data ?? [];
  const frequentProductIds = [...products]
    .sort((a, b) => (usageCounts.get(b.id) ?? 0) - (usageCounts.get(a.id) ?? 0))
    .slice(0, 10)
    .map((product) => product.id);

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <h1>Edit quotation {quote.quotation_number}</h1>
          <p>For {leadResult.data.name} · {leadResult.data.enquiry_number}</p>
        </div>
        <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href={`/dashboard/quotations/${id}`}>Cancel</Link>
      </div>
      <NewQuotationForm
        lead={leadResult.data}
        products={products}
        frequentProductIds={frequentProductIds}
        quotation={{
          id: quote.id,
          dueDate: quote.due_date,
          promisedDate: quote.promised_date,
          customizationBrief: quote.customization_brief,
          discountAmount: quote.discount_amount,
          packagingAmount: quote.packaging_amount,
          taxAmount: quote.tax_amount,
          paymentStatus: quote.payment_status,
          deliveryTerms: quote.delivery_terms,
          notes: quote.notes,
          items: (itemsResult.data ?? []).map((item) => ({ productId: item.product_id, quantity: item.quantity })),
        }}
      />
    </>
  );
}

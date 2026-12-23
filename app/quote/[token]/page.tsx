import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicBrandSettings } from "@/lib/branding";
import { SiteFooter } from "@/components/site-footer";
import { ApprovalForm } from "./approval-form";
import { PaymentQr } from "./payment-qr";

export const instant = false;

type CustomerQuotePageProps = {
  params: Promise<{ token: string }>;
};

const customerQuoteSchema = z.object({
  quotationNumber: z.string(),
  status: z.enum(["submitted", "approved"]),
  dueDate: z.string(),
  promisedDate: z.string().nullable().optional(),
  deliveryTerms: z.string(),
  orderNumber: z.string().nullable(),
  currency: z.string(),
  submittedAt: z.string().nullable(),
  approvedAt: z.string().nullable(),
  customerMessage: z.string().optional(),
  documentStoragePath: z.string().nullable().optional(),
  customizationBrief: z.string().optional(),
  paymentStatus: z.string().optional(),
  subtotal: z.coerce.number().optional(),
  discountAmount: z.coerce.number().optional(),
  packagingAmount: z.coerce.number().optional(),
  taxAmount: z.coerce.number().optional(),
  totalAmount: z.coerce.number().optional(),
  customerName: z.string(),
  total: z.coerce.number(),
  items: z.array(z.object({
    name: z.string(),
    description: z.string(),
    quantity: z.coerce.number(),
    unitPrice: z.coerce.number(),
    lineTotal: z.coerce.number(),
  })),
});

export default async function CustomerQuotePage({ params }: CustomerQuotePageProps) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_customer_quotation", { p_token: token });
  if (error) notFound();

  const parsed = customerQuoteSchema.safeParse(data);
  if (!parsed.success) {
    console.error("Customer quotation response did not match the expected shape.", parsed.error);
    throw new Error("The quotation could not be displayed.");
  }

  const quote = parsed.data;
  const approved = quote.status === "approved";
  const brand = await getPublicBrandSettings();

  const itemsTotal = quote.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const subtotal = quote.subtotal ?? itemsTotal;
  const discount = quote.discountAmount ?? 0;
  const packaging = quote.packagingAmount ?? 0;
  const tax = quote.taxAmount ?? 0;
  const total = quote.totalAmount ?? quote.total;
  const hasAdjustments = discount > 0 || packaging > 0 || tax > 0;
  const deliveryDate = quote.promisedDate ?? quote.dueDate;

  return (
    <main className="min-h-screen bg-[#f7f8fb] px-5 pb-[70px] pt-9">
      <div className="mx-auto w-[min(100%,800px)]">
        <header className="mx-auto flex max-w-[1160px] items-center justify-between px-7 py-[26px]" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/">
            <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${approved ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]"}`}>{approved ? "Approved" : "Awaiting approval"}</span>
        </header>
        <section className="mt-[22px] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_35px_#1822300a]">
          <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
            <div className="flex items-start justify-between gap-[18px] max-[680px]:flex-col">
              <div>
                <h1><span className="text-[12px] text-[#475467]">Quotation</span> <strong>{quote.quotationNumber}</strong></h1>
                <p className="text-[12px] text-[#475467]">
                  Prepared for <span className="font-bold capitalize">{quote.customerName}</span> · Shared <strong>{formatDateTime(quote.submittedAt)}</strong>
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="text-[#475467]" style={{ display: "block", fontSize: 11 }}>Proposed delivery date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(deliveryDate)}</strong>
              </div>
            </div>
          </div>
          <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
            <div className="overflow-x-auto border border-[#d5dee9] rounded-2xl">
              <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
                <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
                <tbody>
                  {quote.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`}>
                      <td>{item.name}{item.description && <><br /><span className="text-[#475467]">{item.description}</span></>}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unitPrice, quote.currency)}</td>
                      <td>{formatCurrency(item.lineTotal, quote.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border border-[#d5dee9] rounded-2xl p-[12px] mt-[15px]">
              {hasAdjustments ? (
                <>
                  <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Subtotal</span><strong>{formatCurrency(subtotal, quote.currency)}</strong></div>
                  <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Discount</span><strong>{formatCurrency(discount, quote.currency)}</strong></div>
                  <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Packaging</span><strong>{formatCurrency(packaging, quote.currency)}</strong></div>
                  <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Tax</span><strong>{formatCurrency(tax, quote.currency)}</strong></div>
                </>
              ) : null}
              <div className="flex justify-end gap-10 pt-[15px] text-[13px] font-bold text-[#344054]">
                <span>Total</span>
                <span>{formatCurrency(total, quote.currency)}</span>
              </div>
            </div>
          </div>
          <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
            {quote.customizationBrief ? (
              
              <p className="text-[#475467]" style={{ margin: "0 0 12px", fontSize: 12, lineHeight: 1.65 }}>
                <strong>Customization:</strong> {quote.customizationBrief}
              </p>
            ) : null}
            <div className="rounded-[10px] bg-[#f7f6ff] p-[13px] text-[11px] leading-[1.6] text-[#5547a2]">{quote.deliveryTerms}</div>
            {quote.customerMessage ? (
              <p className="text-[#475467]" style={{ margin: "15px 0 0", fontSize: 12, lineHeight: 1.65 }}>
                {quote.customerMessage}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 items-start gap-[18px] border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:grid-cols-1 max-[680px]:p-[18px]">
            <div>
              <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>Payment</h2>
              <PaymentQr initialHasQr={brand.hasPaymentQr} />
            </div>
            <div>
              {approved ? (
                <div className="rounded-[10px] border border-[#abefc6] bg-[#ecfdf3] p-[14px] text-[12px] leading-[1.6] text-[#067647]">
                  Thank you, {quote.customerName}. Your quotation has been approved
                  {quote.approvedAt ? ` on ${formatDateTime(quote.approvedAt)}` : ""}.
                  <br />We’ll contact you with any delivery-date adjustment.
                </div>
              ) : (
                <>
                  <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>Ready to proceed?</h2>
                  <p className="text-[#475467]" style={{ margin: "0 0 18px", fontSize: 12, lineHeight: 1.6 }}>
                    Approving creates your order using the delivery date above. If fewer than 7 working days remain, the date may be adjusted.
                  </p>
                  <ApprovalForm token={token} />
                </>
              )}
            </div>
          </div>
        </section>
        <p className="text-[#475467]" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the customer named on the quotation.
        </p>
        <SiteFooter />
      </div>
    </main>
  );
}
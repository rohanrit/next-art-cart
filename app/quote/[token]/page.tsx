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
    <main className="min-h-screen bg-background px-5 pb-17.5 pt-9">
      <div className="mx-auto w-[min(100%,800px)]">
        <header className="mx-auto flex max-w-290 items-center justify-between px-7 py-6.5" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="inline-flex items-center gap-2.5 text-17 font-bold tracking-n3" href="/">
            <Image unoptimized className="block h-8.5 w-8.5 flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${approved ? "border-emerald-300 bg-emerald-100 text-emerald-800" : "border-blue-300 bg-blue-100 text-blue-700"}`}>{approved ? "Approved" : "Awaiting approval"}</span>
        </header>
        <section className="mt-5.5 overflow-hidden rounded-2xl border border-line bg-white shadow-md">
          <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
            <div className="flex items-start justify-between gap-4.5 max-mobile:flex-col">
              <div>
                <h1><span className="text-xs text-slate-600">Quotation</span> <strong>{quote.quotationNumber}</strong></h1>
                <p className="text-xs text-slate-600">
                  Prepared for <span className="font-bold capitalize">{quote.customerName}</span> · Shared <strong>{formatDateTime(quote.submittedAt)}</strong>
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="text-slate-600" style={{ display: "block", fontSize: 11 }}>Proposed delivery date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(deliveryDate)}</strong>
              </div>
            </div>
          </div>
          <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
            <div className="overflow-x-auto border border-slate-275 rounded-2xl">
              <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
                <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
                <tbody>
                  {quote.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`}>
                      <td>{item.name}{item.description && <><br /><span className="text-slate-600">{item.description}</span></>}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unitPrice, quote.currency)}</td>
                      <td>{formatCurrency(item.lineTotal, quote.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border border-slate-275 rounded-2xl p-3 mt-3.75">
              {hasAdjustments ? (
                <>
                  <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Subtotal</span><strong>{formatCurrency(subtotal, quote.currency)}</strong></div>
                  <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Discount</span><strong>{formatCurrency(discount, quote.currency)}</strong></div>
                  <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Packaging</span><strong>{formatCurrency(packaging, quote.currency)}</strong></div>
                  <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Tax</span><strong>{formatCurrency(tax, quote.currency)}</strong></div>
                </>
              ) : null}
              <div className="flex justify-end gap-10 pt-3.75 text-13 font-bold text-slate-700">
                <span>Total</span>
                <span>{formatCurrency(total, quote.currency)}</span>
              </div>
            </div>
          </div>
          <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
            {quote.customizationBrief ? (
              
              <p className="text-slate-600" style={{ margin: "0 0 12px", fontSize: 12, lineHeight: 1.65 }}>
                <strong>Customization:</strong> {quote.customizationBrief}
              </p>
            ) : null}
            <div className="rounded-10 bg-brand-75 p-3.25 text-11 leading-1.6 text-brand-800">{quote.deliveryTerms}</div>
            {quote.customerMessage ? (
              <p className="text-slate-600" style={{ margin: "15px 0 0", fontSize: 12, lineHeight: 1.65 }}>
                {quote.customerMessage}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 items-start gap-4.5 border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:grid-cols-1 max-mobile:p-4.5">
            <div>
              <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>Payment</h2>
              <PaymentQr initialHasQr={brand.hasPaymentQr} />
            </div>
            <div>
              {approved ? (
                <div className="rounded-10 border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-1.6 text-emerald-700">
                  Thank you, {quote.customerName}. Your quotation has been approved
                  {quote.approvedAt ? ` on ${formatDateTime(quote.approvedAt)}` : ""}.
                  <br />We’ll contact you with any delivery-date adjustment.
                </div>
              ) : (
                <>
                  <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>Ready to proceed?</h2>
                  <p className="text-slate-600" style={{ margin: "0 0 18px", fontSize: 12, lineHeight: 1.6 }}>
                    Approving creates your order using the delivery date above. If fewer than 7 working days remain, the date may be adjusted.
                  </p>
                  <ApprovalForm token={token} />
                </>
              )}
            </div>
          </div>
        </section>
        <p className="text-slate-600" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the customer named on the quotation.
        </p>
        <SiteFooter />
      </div>
    </main>
  );
}
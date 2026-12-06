import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { Eye } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ApprovalForm } from "./approval-form";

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

  const itemsTotal = quote.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const subtotal = quote.subtotal ?? itemsTotal;
  const discount = quote.discountAmount ?? 0;
  const packaging = quote.packagingAmount ?? 0;
  const tax = quote.taxAmount ?? 0;
  const total = quote.totalAmount ?? quote.total;
  const hasAdjustments = discount > 0 || packaging > 0 || tax > 0;
  const deliveryDate = quote.promisedDate ?? quote.dueDate;

  return (
    <main className="quote-page">
      <div className="quote-wrap">
        <header className="public-header" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="brand" href="/">
            <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`status-pill status-${quote.status}`}>{approved ? "Approved" : "Awaiting approval"}</span>
        </header>
        <section className="quote-card">
          <div className="quote-card-section">
            <div className="quote-title-row">
              <div>
                <h1>Quotation {quote.quotationNumber}</h1>
                <p>Prepared for {quote.customerName} · Shared {formatDateTime(quote.submittedAt)}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="muted" style={{ display: "block", fontSize: 11 }}>Proposed delivery date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(deliveryDate)}</strong>
              </div>
            </div>
          </div>
          <div className="quote-card-section">
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
                <tbody>
                  {quote.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`}>
                      <td>{item.name}{item.description && <><br /><span className="muted">{item.description}</span></>}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unitPrice, quote.currency)}</td>
                      <td>{formatCurrency(item.lineTotal, quote.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasAdjustments ? (
              <div style={{ marginTop: 12 }}>
                <div className="detail-row"><span>Subtotal</span><strong>{formatCurrency(subtotal, quote.currency)}</strong></div>
                <div className="detail-row"><span>Discount</span><strong>{formatCurrency(discount, quote.currency)}</strong></div>
                <div className="detail-row"><span>Packaging</span><strong>{formatCurrency(packaging, quote.currency)}</strong></div>
                <div className="detail-row"><span>Tax</span><strong>{formatCurrency(tax, quote.currency)}</strong></div>
              </div>
            ) : null}
            <div className="quote-total">
              <span>Total</span>
              <span>{formatCurrency(total, quote.currency)}</span>
            </div>
          </div>
          <div className="quote-card-section">
            {quote.customizationBrief ? (
              <p className="muted" style={{ margin: "0 0 12px", fontSize: 12, lineHeight: 1.65 }}>
                {quote.customizationBrief}
              </p>
            ) : null}
            <div className="quote-terms">{quote.deliveryTerms}</div>
            {quote.customerMessage ? (
              <p className="muted" style={{ margin: "15px 0 0", fontSize: 12, lineHeight: 1.65 }}>
                {quote.customerMessage}
              </p>
            ) : null}
          </div>
          <div className="quote-card-section">
            {approved ? (
              <div className="order-highlight">
                Thank you, {quote.customerName}. Your quotation has been approved
                {quote.approvedAt ? ` on ${formatDateTime(quote.approvedAt)}` : ""}.
                <br />We'll contact you with any delivery-date adjustment.
              </div>
            ) : (
              <>
                <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>Ready to proceed?</h2>
                <p className="muted" style={{ margin: "0 0 18px", fontSize: 12, lineHeight: 1.6 }}>
                  Approving creates your order using the delivery date above. If fewer than 7 working days remain, the date may be adjusted.
                </p>
                <ApprovalForm token={token} />
              </>
            )}
            {quote.orderNumber && (
              <a href="/dashboard/orders" className="order-button">
                <Eye size={16} strokeWidth={2} /> View Order
              </a>
            )}
          </div>
        </section>
        <p className="muted" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the customer named on the quotation.
        </p>
      </div>
    </main>
  );
}
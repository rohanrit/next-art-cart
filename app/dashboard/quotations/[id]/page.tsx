import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { ShareButton } from "./share-button";

export const instant = false;

type QuotationDetailProps = {
  params: Promise<{ id: string }>;
};

export default async function QuotationDetailPage({ params }: QuotationDetailProps) {
  const { id } = await params;
  const { supabase } = await requireStaff();
  const { data: quote, error: quoteError } = await supabase
    .from("quotations")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (quoteError) throw new Error(`Could not load quotation: ${quoteError.message}`);
  if (!quote) notFound();

  const [leadResult, itemsResult, orderResult, tokensResult] = await Promise.all([
    supabase.from("leads").select("*").eq("id", quote.lead_id).single(),
    supabase.from("quotation_items").select("*").eq("quotation_id", id).order("sort_order"),
    supabase
      .from("orders")
      .select("id, order_number")
      .eq("quotation_id", id)
      .maybeSingle(),
    supabase
      .from("quotation_share_tokens")
      .select("id, token, expires_at, viewed_at, created_at")
      .eq("quotation_id", id)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
  ]);
  if (leadResult.error) throw new Error(`Could not load customer details: ${leadResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not load quotation products: ${itemsResult.error.message}`);
  if (orderResult.error) throw new Error(`Could not load related order: ${orderResult.error.message}`);
  if (tokensResult.error) throw new Error(`Could not load share links: ${tokensResult.error.message}`);

  const relatedOrder = orderResult.data;
  const canEdit = quote.status === "draft" && quote.payment_status !== "received";

  const itemsTotal = (itemsResult.data ?? []).reduce(
    (sum, item) => sum + Number(item.line_total),
    0
  );
  const subtotal = Number(quote.subtotal) || itemsTotal;
  const discount = Number(quote.discount_amount) || 0;
  const packaging = Number(quote.packaging_amount) || 0;
  const tax = Number(quote.tax_amount) || 0;
  const total = Number(quote.total_amount) || itemsTotal;

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch [&_h1]:m-0 [&_h1]:text-[26px] [&_h1]:font-bold [&_h1]:tracking-[-0.04em] [&_h1]:text-dashboard-text [&_p]:m-0 [&_p]:text-[13px] [&_p]:text-dashboard-muted">
        <div>
          <p className="text-[#475467]" style={{ margin: "0 0 7px", fontSize: 11 }}>
            <Link className="font-bold text-brand" href="/dashboard/quotations">Quotations</Link> / {quote.quotation_number}
          </p>
          <div className="mb-[7px] flex items-center gap-[10px] [&_span]:m-0 [&_span]:inline-flex [&_span]:items-center [&_span]:rounded-full [&_span]:border [&_span]:px-[9px] [&_span]:py-[5px] [&_span]:text-[10.5px] [&_span]:font-extrabold [&_span]:capitalize">

            <h1 className="mb-0">{quote.quotation_number}</h1>
            <span className={`inline-flex items-center rounded-full border mb-0 px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${quote.status === "approved" || quote.status === "completed" ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : quote.status === "submitted" || quote.status === "new" ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]" : quote.status === "rejected" ? "border-[#fda29b] bg-[#fee4e2] text-[#912018]" : quote.status === "draft" || quote.status === "open" ? "border-[#fec84b] bg-[#fef0c7] text-[#93370d]" : "border-transparent bg-[#f2f4f7] text-[#344054]"}`}>{quote.status}</span>
          </div>
          <p>Created: <b>{formatDateTime(quote.created_at)}</b></p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {canEdit ? (
            <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf]" href={`/dashboard/quotations/${quote.id}/edit`}>
              Edit quotation
            </Link>
          ) : null}
          {relatedOrder ? (
            <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-[#b8c4d4] bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href={`/dashboard/orders/${relatedOrder.id}`}>
              View order {relatedOrder.order_number}
            </Link>
          ) : null}

        </div>
      </div>
      <div className="grid grid-cols-2 gap-[14px] max-[680px]:grid-cols-1" style={{ marginBottom: 16 }}>
        <section className="rounded-xl border border-dashboard-border bg-white p-[18px] shadow-[0_8px_24px_rgba(15,23,42,.06)] [&_h2]:mb-[14px] [&_h2]:mt-0 [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-[#0f172a]">
          <h2>Customer</h2>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Name</span><strong>{leadResult.data.name}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Email</span><strong>{leadResult.data.email}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Enquiry</span><strong>{leadResult.data.enquiry_number}</strong></div>
        </section>
        <section className="rounded-xl border border-dashboard-border bg-white p-[18px] shadow-[0_8px_24px_rgba(15,23,42,.06)] [&_h2]:mb-[14px] [&_h2]:mt-0 [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-[#0f172a]">
          <h2>Delivery</h2>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Deadline</span><strong>{formatDate(quote.due_date)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Delivery date</span><strong>{formatDate(quote.promised_date)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Address</span><strong>{leadResult.data.delivery_city}, {leadResult.data.delivery_country}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Payment</span><strong style={{ textTransform: "capitalize" }}>{quote.payment_status ?? "pending"}</strong></div>
        </section>
      </div>
      <section className="rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]" style={{ marginBottom: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-[#f1f5f9] px-[19px] py-[17px] [&_h2]:m-0 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h2]:text-[#0f172a] [&_a]:text-[11px] [&_a]:font-bold [&_a]:text-brand"><h2>Quotation products</h2></div>
        {itemsResult.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
              <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Line total</th></tr></thead>
              <tbody>
                {itemsResult.data.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product_name}<br /><span className="text-[#475467]">{item.product_code}</span></td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unit_price, quote.currency)}</td>
                    <td>{formatCurrency(item.line_total, quote.currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3} style={{ textAlign: "right", fontWeight: 700 }}>Total</td><td style={{ fontWeight: 800 }}>{formatCurrency(total, quote.currency)}</td></tr></tfoot>
            </table>
          </div>
        ) : (
          <div className="px-4 py-12 text-center text-[12px] leading-[1.6] text-[#475467]">No product lines have been added to this draft.</div>
        )}
      </section>
      <section className="grid grid-cols-2 gap-[14px] max-[680px]:grid-cols-1">
        <div className="rounded-xl border border-dashboard-border bg-white p-[18px] shadow-[0_8px_24px_rgba(15,23,42,.06)] [&_h2]:mb-[14px] [&_h2]:mt-0 [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-[#0f172a]">
          <h2>Pricing</h2>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Subtotal</span><strong>{formatCurrency(subtotal, quote.currency)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Discount</span><strong>{formatCurrency(discount, quote.currency)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Packaging</span><strong>{formatCurrency(packaging, quote.currency)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Tax</span><strong>{formatCurrency(tax, quote.currency)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Total</span><strong>{formatCurrency(total, quote.currency)}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Payment</span><strong style={{ textTransform: "capitalize" }}>{quote.payment_status ?? "pending"}</strong></div>
        </div>
        <div className="rounded-xl border border-dashboard-border bg-white p-[18px] shadow-[0_8px_24px_rgba(15,23,42,.06)] [&_h2]:mb-[14px] [&_h2]:mt-0 [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-[#0f172a]">
          <h2>Notes</h2>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Customization brief</span><strong>{quote.customization_brief || "—"}</strong></div>
          <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Internal notes</span><strong>{quote.notes || "—"}</strong></div>
          <p className="text-[#475467]" style={{ margin: "13px 0 0", fontSize: 11, lineHeight: 1.6 }}>
            {quote.delivery_terms}
          </p>
        </div>
      </section>
      <section className="grid grid-cols-2 gap-[14px] max-[680px]:grid-cols-1" style={{ marginTop: 16 }}>
        <div className="rounded-xl border border-dashboard-border bg-white p-[18px] shadow-[0_8px_24px_rgba(15,23,42,.06)] [&_h2]:mb-[14px] [&_h2]:mt-0 [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-[#0f172a]">
          <h2>Share with customer</h2>
          {quote.status === "approved" ? (
            <div className="rounded-[10px] border border-[#abefc6] bg-[#ecfdf3] p-[14px] text-[12px] leading-[1.6] text-[#067647]">Approved {formatDateTime(quote.approved_at)}. The order has been created automatically.</div>
          ) : (
            <ShareButton
              quotationId={quote.id}
              quotationNumber={quote.quotation_number}
              customerEmail={leadResult.data.email}
              tokens={(tokensResult.data ?? []).flatMap((token) =>
                token.token
                  ? [{ id: token.id, token: token.token, expiresAt: token.expires_at, viewedAt: token.viewed_at }]
                  : []
              )}
            />
          )}
        </div>
      </section>
    </>
  );
}

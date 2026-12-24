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
      <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch [&_h1]:m-0 [&_h1]:text-26 [&_h1]:font-bold [&_h1]:tracking-n4 [&_h1]:text-dashboard-text [&_p]:m-0 [&_p]:text-13 [&_p]:text-dashboard-muted">
        <div>
          <p className="text-slate-600" style={{ margin: "0 0 7px", fontSize: 11 }}>
            <Link className="font-bold text-brand" href="/dashboard/quotations">Quotations</Link> / {quote.quotation_number}
          </p>
          <div className="mb-1.75 flex items-center gap-2.5 [&_span]:m-0 [&_span]:inline-flex [&_span]:items-center [&_span]:rounded-full [&_span]:border [&_span]:px-2.25 [&_span]:py-1.25 [&_span]:text-10.5 [&_span]:font-extrabold [&_span]:capitalize">
            <h1 className="mb-0">{quote.quotation_number}</h1>
            <span className={`inline-flex items-center rounded-full border mb-0 px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${quote.status === "approved" || quote.status === "completed" ? "border-emerald-300 bg-emerald-100 text-emerald-800" : quote.status === "submitted" || quote.status === "new" ? "border-blue-300 bg-blue-100 text-blue-700" : quote.status === "rejected" ? "border-red-200 bg-red-100 text-red-700" : quote.status === "draft" || quote.status === "open" ? "border-amber-300 bg-amber-100 text-orange-700" : "border-transparent bg-slate-125 text-slate-700"}`}>{quote.status}</span>
          </div>
          <p>Created: <b>{formatDateTime(quote.created_at)}</b></p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {canEdit ? (
            <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700" href={`/dashboard/quotations/${quote.id}/edit`}>
              Edit quotation
            </Link>
          ) : null}
          {relatedOrder ? (
            <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-slate-400 bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75" href={`/dashboard/orders/${relatedOrder.id}`}>
              View order {relatedOrder.order_number}
            </Link>
          ) : null}

        </div>
      </div>
      <div className="grid grid-cols-2 gap-3.5 max-mobile:grid-cols-1" style={{ marginBottom: 16 }}>
        <section className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Customer</h2>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Name</span><strong>{leadResult.data.name}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Email</span><strong>{leadResult.data.email}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Enquiry</span><strong>{leadResult.data.enquiry_number}</strong></div>
        </section>
        <section className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Delivery</h2>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Deadline</span><strong>{formatDate(quote.due_date)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Delivery date</span><strong>{formatDate(quote.promised_date)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Address</span><strong>{leadResult.data.delivery_city}, {leadResult.data.delivery_country}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Payment</span><strong style={{ textTransform: "capitalize" }}>{quote.payment_status ?? "pending"}</strong></div>
        </section>
      </div>
      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginBottom: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand"><h2>Quotation products</h2></div>
        {itemsResult.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
              <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Line total</th></tr></thead>
              <tbody>
                {itemsResult.data.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product_name}<br /><span className="text-slate-600">{item.product_code}</span></td>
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
          <div className="px-4 py-12 text-center text-xs leading-1.6 text-slate-600">No product lines have been added to this draft.</div>
        )}
      </section>
      <section className="grid grid-cols-2 gap-3.5 max-mobile:grid-cols-1">
        <div className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Pricing</h2>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Subtotal</span><strong>{formatCurrency(subtotal, quote.currency)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Discount</span><strong>{formatCurrency(discount, quote.currency)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Packaging</span><strong>{formatCurrency(packaging, quote.currency)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Tax</span><strong>{formatCurrency(tax, quote.currency)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Total</span><strong>{formatCurrency(total, quote.currency)}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Payment</span><strong style={{ textTransform: "capitalize" }}>{quote.payment_status ?? "pending"}</strong></div>
        </div>
        <div className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Notes</h2>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Customization brief</span><strong>{quote.customization_brief || "—"}</strong></div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Internal notes</span><strong>{quote.notes || "—"}</strong></div>
          <p className="text-slate-600" style={{ margin: "13px 0 0", fontSize: 11, lineHeight: 1.6 }}>
            {quote.delivery_terms}
          </p>
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3.5 max-mobile:grid-cols-1" style={{ marginTop: 16 }}>
        <div className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Share with customer</h2>
          {quote.status === "approved" ? (
            <div className="rounded-10 border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-1.6 text-emerald-700">Approved {formatDateTime(quote.approved_at)}. The order has been created automatically.</div>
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

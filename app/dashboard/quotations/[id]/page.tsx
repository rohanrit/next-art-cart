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

  const [leadResult, itemsResult, orderResult] = await Promise.all([
    supabase.from("leads").select("*").eq("id", quote.lead_id).single(),
    supabase.from("quotation_items").select("*").eq("quotation_id", id).order("sort_order"),
    supabase
      .from("orders")
      .select("id, order_number")
      .eq("quotation_id", id)
      .maybeSingle(),
  ]);
  if (leadResult.error) throw new Error(`Could not load customer details: ${leadResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not load quotation products: ${itemsResult.error.message}`);
  if (orderResult.error) throw new Error(`Could not load related order: ${orderResult.error.message}`);

  const relatedOrder = orderResult.data;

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
      <div className="page-heading">
        <div>
          <p className="muted" style={{ margin: "0 0 7px", fontSize: 11 }}>
            <Link className="link-brand" href="/dashboard/quotations">Quotations</Link> / {quote.quotation_number}
          </p>
          <h1>{quote.quotation_number}</h1>
          <p>Created {formatDateTime(quote.created_at)}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {relatedOrder ? (
            <Link className="button button-secondary" href={`/dashboard/orders/${relatedOrder.id}`}>
              View order {relatedOrder.order_number}
            </Link>
          ) : null}
          <span className={`status-pill status-${quote.status}`}>{quote.status}</span>
        </div>
      </div>
      <div className="detail-grid" style={{ marginBottom: 16 }}>
        <section className="detail-card">
          <h2>Customer</h2>
          <div className="detail-row"><span>Name</span><strong>{leadResult.data.name}</strong></div>
          <div className="detail-row"><span>Email</span><strong>{leadResult.data.email}</strong></div>
          <div className="detail-row"><span>Enquiry</span><strong>{leadResult.data.enquiry_number}</strong></div>
        </section>
        <section className="detail-card">
          <h2>Delivery</h2>
          <div className="detail-row"><span>Deadline</span><strong>{formatDate(quote.due_date)}</strong></div>
          <div className="detail-row"><span>Delivery date</span><strong>{formatDate(quote.promised_date)}</strong></div>
          <div className="detail-row"><span>Address</span><strong>{leadResult.data.delivery_city}, {leadResult.data.delivery_country}</strong></div>
          <div className="detail-row"><span>Payment</span><strong style={{ textTransform: "capitalize" }}>{quote.payment_status ?? "pending"}</strong></div>
        </section>
      </div>
      <section className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-heading"><h2>Quotation products</h2></div>
        {itemsResult.data?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Line total</th></tr></thead>
              <tbody>
                {itemsResult.data.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product_name}<br /><span className="muted">{item.product_code}</span></td>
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
          <div className="empty-state">No product lines have been added to this draft.</div>
        )}
      </section>
      <section className="detail-grid">
        <div className="detail-card">
          <h2>Pricing</h2>
          <div className="detail-row"><span>Subtotal</span><strong>{formatCurrency(subtotal, quote.currency)}</strong></div>
          <div className="detail-row"><span>Discount</span><strong>{formatCurrency(discount, quote.currency)}</strong></div>
          <div className="detail-row"><span>Packaging</span><strong>{formatCurrency(packaging, quote.currency)}</strong></div>
          <div className="detail-row"><span>Tax</span><strong>{formatCurrency(tax, quote.currency)}</strong></div>
          <div className="detail-row"><span>Total</span><strong>{formatCurrency(total, quote.currency)}</strong></div>
          <div className="detail-row"><span>Payment</span><strong style={{ textTransform: "capitalize" }}>{quote.payment_status ?? "pending"}</strong></div>
        </div>
        <div className="detail-card">
          <h2>Notes</h2>
          <div className="detail-row"><span>Customization brief</span><strong>{quote.customization_brief || "—"}</strong></div>
          <div className="detail-row"><span>Internal notes</span><strong>{quote.notes || "—"}</strong></div>
          <p className="muted" style={{ margin: "13px 0 0", fontSize: 11, lineHeight: 1.6 }}>
            {quote.delivery_terms}
          </p>
        </div>
      </section>
      <section className="detail-grid" style={{ marginTop: 16 }}>
        <div className="detail-card">
          <h2>Share with customer</h2>
          {quote.status === "approved" ? (
            <div className="order-highlight">Approved {formatDateTime(quote.approved_at)}. The order has been created automatically.</div>
          ) : (
            <ShareButton
              quotationId={quote.id}
              quotationNumber={quote.quotation_number}
              customerEmail={leadResult.data.email}
            />
          )}
        </div>
      </section>
    </>
  );
}

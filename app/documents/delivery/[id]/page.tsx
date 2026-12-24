import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { formatCurrency, formatDate } from "@/lib/format";
import { PrintButton } from "./print-button";

export const instant = false;

type DeliveryDocumentProps = {
  params: Promise<{ id: string }>;
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-150 py-1.75 text-11.5 text-slate-600 last:border-b-0">
      <span>{label}</span>
      <strong className="text-right text-slate-800">{value || "—"}</strong>
    </div>
  );
}

export default async function DeliveryDocumentPage({ params }: DeliveryDocumentProps) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const { data: order, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the order: ${error.message}`);
  if (!order) notFound();

  const [itemsResult, quotationResult] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", order.id).order("created_at"),
    supabase
      .from("quotations")
      .select("quotation_number,delivery_terms,currency")
      .eq("id", order.quotation_id)
      .maybeSingle(),
  ]);
  if (itemsResult.error) throw new Error(`Could not load the order items: ${itemsResult.error.message}`);
  if (quotationResult.error) throw new Error(`Could not load the quotation: ${quotationResult.error.message}`);

  const items = itemsResult.data ?? [];
  const quotation = quotationResult.data;
  const address = [
    order.delivery_area,
    order.delivery_city,
    order.delivery_state,
    order.delivery_pincode,
    order.delivery_country,
  ]
    .filter(Boolean)
    .join(", ");
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="min-h-screen bg-background px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto w-[min(100%,820px)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link className="text-xs font-bold text-brand" href={`/dashboard/orders/${order.id}`}>
            ← Back to order {order.order_number}
          </Link>
          <PrintButton />
        </div>

        <article className="rounded-xl border border-line bg-white p-8 shadow-card print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <header className="flex items-start justify-between gap-6 border-b border-line pb-5 max-mobile:flex-col">
            <div className="flex items-center gap-2.5">
              <Image
                unoptimized
                className="block h-8.5 w-8.5 flex-shrink-0 bg-white object-cover"
                src="/api/branding/logo"
                alt="TheArtCart logo"
                width={34}
                height={34}
              />
              <div>
                <p className="m-0 text-base font-bold tracking-n3">TheArtCart</p>
                <p className="m-0 text-11 text-slate-600">Package delivery document</p>
              </div>
            </div>
            <div className="text-right text-11 text-slate-600 max-mobile:text-left">
              <p className="m-0 text-13 font-bold text-slate-900">Delivery document</p>
              <p className="m-0">Order {order.order_number}</p>
              {quotation?.quotation_number ? <p className="m-0">Quotation {quotation.quotation_number}</p> : null}
              <p className="m-0">Order date {formatDate(order.created_at)}</p>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-6 border-b border-line py-5 max-mobile:grid-cols-1">
            <div>
              <h2 className="m-0 mb-2.5 text-xs font-bold uppercase tracking-6 text-slate-700">Deliver to</h2>
              <DetailRow label="Customer" value={order.customer_name} />
              <DetailRow label="contact/whatsapp" value={order.whatsapp_number} />
              <DetailRow label="Email" value={order.customer_email} />
              <DetailRow label="Address" value={address} />
            </div>
            <div>
              <h2 className="m-0 mb-2.5 text-xs font-bold uppercase tracking-6 text-slate-700">Delivery details</h2>
              <DetailRow label="Due date" value={formatDate(order.due_date)} />
              <DetailRow
                label="Delivery method"
                value={
                  order.delivery_method
                    ? order.delivery_method.charAt(0).toUpperCase() + order.delivery_method.slice(1)
                    : ""
                }
              />
              <DetailRow label="Carrier" value={order.carrier_name} />
              <DetailRow label="Tracking number" value={order.tracking_number} />
              {order.dispatched_at ? <DetailRow label="Dispatched" value={formatDate(order.dispatched_at)} /> : null}
            </div>
          </section>

          <section className="border-b border-line py-5">
            <h2 className="m-0 mb-2.5 text-xs font-bold uppercase tracking-6 text-slate-700">
              Package contents · {items.length} {items.length === 1 ? "product" : "products"} ({totalQuantity} pcs)
            </h2>
            {items.length ? (
              <div className="overflow-x-auto border border-slate-275 rounded-lg">
                <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-10 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-2.5 [&_td]:py-2.25 [&_td]:text-11.5 [&_td]:text-slate-700">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Code</th>
                      <th>Quantity</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          {item.product_name}
                          {item.description ? (
                            <>
                              <br />
                              <span className="text-slate-600">{item.description}</span>
                            </>
                          ) : null}
                        </td>
                        <td>{item.product_code}</td>
                        <td>{item.quantity}</td>
                        <td>{formatCurrency(item.line_total, quotation?.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="m-0 text-11.5 text-slate-600">No items were copied to this order.</p>
            )}
          </section>

          {quotation?.delivery_terms ? (
            <section className="border-b border-line py-5">
              <h2 className="m-0 mb-1.5 text-xs font-bold uppercase tracking-6 text-slate-700">Delivery terms</h2>
              <p className="m-0 text-11.5 leading-1.6 text-slate-600">{quotation.delivery_terms}</p>
            </section>
          ) : null}

          {order.dispatch_notes ? (
            <section className="border-b border-line py-5">
              <h2 className="m-0 mb-1.5 text-xs font-bold uppercase tracking-6 text-slate-700">Dispatch notes</h2>
              <p className="m-0 text-11.5 leading-1.6 text-slate-600">{order.dispatch_notes}</p>
            </section>
          ) : null}

          <section className="grid grid-cols-3 gap-6 pt-8 text-11 text-slate-600 max-mobile:grid-cols-1">
            <div>
              <div className="h-10 border-b border-slate-450" />
              <p className="m-0 mt-1.5 font-bold text-slate-700">Packed by</p>
            </div>
            <div>
              <div className="h-10 border-b border-slate-450" />
              <p className="m-0 mt-1.5 font-bold text-slate-700">Dispatched by</p>
            </div>
            <div>
              <div className="h-10 border-b border-slate-450" />
              <p className="m-0 mt-1.5 font-bold text-slate-700">Received by (customer)</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}

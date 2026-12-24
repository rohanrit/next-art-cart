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
    <div className="flex justify-between gap-4 border-b border-[#f0f1f5] py-[7px] text-[11.5px] text-[#475467] last:border-b-0">
      <span>{label}</span>
      <strong className="text-right text-[#1e293b]">{value || "—"}</strong>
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
    <main className="min-h-screen bg-[#f7f8fb] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto w-[min(100%,820px)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link className="text-[12px] font-bold text-brand" href={`/dashboard/orders/${order.id}`}>
            ← Back to order {order.order_number}
          </Link>
          <PrintButton />
        </div>

        <article className="rounded-xl border border-line bg-white p-8 shadow-[0_8px_24px_rgba(15,23,42,.06)] print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <header className="flex items-start justify-between gap-6 border-b border-line pb-5 max-[680px]:flex-col">
            <div className="flex items-center gap-[10px]">
              <Image
                unoptimized
                className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover"
                src="/api/branding/logo"
                alt="TheArtCart logo"
                width={34}
                height={34}
              />
              <div>
                <p className="m-0 text-[16px] font-bold tracking-[-0.03em]">TheArtCart</p>
                <p className="m-0 text-[11px] text-[#475467]">Package delivery document</p>
              </div>
            </div>
            <div className="text-right text-[11px] text-[#475467] max-[680px]:text-left">
              <p className="m-0 text-[13px] font-bold text-[#172033]">Delivery document</p>
              <p className="m-0">Order {order.order_number}</p>
              {quotation?.quotation_number ? <p className="m-0">Quotation {quotation.quotation_number}</p> : null}
              <p className="m-0">Order date {formatDate(order.created_at)}</p>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-6 border-b border-line py-5 max-[680px]:grid-cols-1">
            <div>
              <h2 className="m-0 mb-[10px] text-[12px] font-bold uppercase tracking-[0.06em] text-[#344054]">Deliver to</h2>
              <DetailRow label="Customer" value={order.customer_name} />
              <DetailRow label="contact/whatsapp" value={order.whatsapp_number} />
              <DetailRow label="Email" value={order.customer_email} />
              <DetailRow label="Address" value={address} />
            </div>
            <div>
              <h2 className="m-0 mb-[10px] text-[12px] font-bold uppercase tracking-[0.06em] text-[#344054]">Delivery details</h2>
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
            <h2 className="m-0 mb-[10px] text-[12px] font-bold uppercase tracking-[0.06em] text-[#344054]">
              Package contents · {items.length} {items.length === 1 ? "product" : "products"} ({totalQuantity} pcs)
            </h2>
            {items.length ? (
              <div className="overflow-x-auto border border-[#d5dee9] rounded-lg">
                <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[10px] [&_th]:py-[8px] [&_th]:text-[10px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[10px] [&_td]:py-[9px] [&_td]:text-[11.5px] [&_td]:text-[#344054]">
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
                              <span className="text-[#475467]">{item.description}</span>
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
              <p className="m-0 text-[11.5px] text-[#475467]">No items were copied to this order.</p>
            )}
          </section>

          {quotation?.delivery_terms ? (
            <section className="border-b border-line py-5">
              <h2 className="m-0 mb-[6px] text-[12px] font-bold uppercase tracking-[0.06em] text-[#344054]">Delivery terms</h2>
              <p className="m-0 text-[11.5px] leading-[1.6] text-[#475467]">{quotation.delivery_terms}</p>
            </section>
          ) : null}

          {order.dispatch_notes ? (
            <section className="border-b border-line py-5">
              <h2 className="m-0 mb-[6px] text-[12px] font-bold uppercase tracking-[0.06em] text-[#344054]">Dispatch notes</h2>
              <p className="m-0 text-[11.5px] leading-[1.6] text-[#475467]">{order.dispatch_notes}</p>
            </section>
          ) : null}

          <section className="grid grid-cols-3 gap-6 pt-8 text-[11px] text-[#475467] max-[680px]:grid-cols-1">
            <div>
              <div className="h-10 border-b border-[#9aa4b2]" />
              <p className="m-0 mt-[6px] font-bold text-[#344054]">Packed by</p>
            </div>
            <div>
              <div className="h-10 border-b border-[#9aa4b2]" />
              <p className="m-0 mt-[6px] font-bold text-[#344054]">Dispatched by</p>
            </div>
            <div>
              <div className="h-10 border-b border-[#9aa4b2]" />
              <p className="m-0 mt-[6px] font-bold text-[#344054]">Received by (customer)</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}

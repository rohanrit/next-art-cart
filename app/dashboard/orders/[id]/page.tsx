import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountdownTimer } from "@/components/countdown-timer";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { completionPercent, currentLabel, stageLabel, stepLabel, workflowTimeline } from "@/lib/order-workflow";
import { PartnerShare } from "./partner-share";
import { DesignShare } from "./design-share";
import { PackagingShare } from "./packaging-share";
import { DeliverySteps } from "./delivery-steps";
import { LiveOrderUpdates } from "./live-order-updates";

export const instant = false;

type OrderDetailProps = {
  params: Promise<{ id: string }>;
};

const statusColor: Record<string, string> = {
  completed: "#16a34a",
  current: "#4f46e5",
  pending: "#cbd5e1",
};

function parseDraftUrls(value: string | null | undefined): string[] {
  const raw = value?.trim() ?? "";
  if (!raw) return [];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
      }
    } catch {
      // fall through to single value
    }
  }
  return [raw];
}

function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(url);
}

function completionColor(percent: number): string {
  if (percent >= 100) return "#028b02"; // Green
  if (percent >= 80) return "#364f9f"; // Navy Blue
  if (percent >= 60) return "#62a8cb"; // Blue / Purple
  if (percent >= 40) return "#f9db46"; // Yellow
  if (percent >= 20) return "#fa8928"; // Orange
  return "#f52d1a"; // Red
}

export default async function OrderDetailPage({ params }: OrderDetailProps) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const { data: order, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();

  if (error) throw new Error(`Could not load order: ${error.message}`);
  if (!order) notFound();

  const [itemsResult, eventsResult, quotationResult, designTokensResult, partnerTokensResult] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", id).order("created_at"),
    supabase.from("order_stage_events").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    supabase
      .from("quotations")
      .select("id, quotation_number, delivery_terms, customization_brief")
      .eq("id", order.quotation_id)
      .maybeSingle(),
    supabase
      .from("design_share_tokens")
      .select("id, token, expires_at, viewed_at, decision, design_draft_path, created_at")
      .eq("order_id", id)
      .is("revoked_at", null)
      .not("token", "is", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("order_partner_tokens")
      .select("id, token, partner_kind, expires_at, viewed_at, decision, created_at")
      .eq("order_id", id)
      .is("revoked_at", null)
      .not("token", "is", null)
      .order("created_at", { ascending: false }),
  ]);

  if (itemsResult.error) throw new Error(`Could not load order items: ${itemsResult.error.message}`);
  if (eventsResult.error) throw new Error(`Could not load order history: ${eventsResult.error.message}`);
  if (quotationResult.error) throw new Error(`Could not load related quotation: ${quotationResult.error.message}`);
  if (designTokensResult.error) throw new Error(`Could not load design share links: ${designTokensResult.error.message}`);
  if (partnerTokensResult.error) throw new Error(`Could not load partner share links: ${partnerTokensResult.error.message}`);

  const items = itemsResult.data ?? [];
  const events = eventsResult.data ?? [];
  const relatedQuotation = quotationResult.data;
  const designTokenRows = designTokensResult.data ?? [];
  const designTokens = designTokenRows.flatMap((token) =>
    token.token
      ? [{ id: token.id, token: token.token, expiresAt: token.expires_at, viewedAt: token.viewed_at, decision: token.decision }]
      : []
  );
  const latestDesignDraftUrls = parseDraftUrls(designTokenRows[0]?.design_draft_path).filter(isImageUrl);
  const approvedDesignDraftUrls = parseDraftUrls(
    designTokenRows.find((token) => token.decision === "approved")?.design_draft_path
  ).filter(isImageUrl);
  const partnerTokens = (partnerTokensResult.data ?? []).flatMap((token) =>
    token.token
      ? [{
        id: token.id,
        token: token.token,
        kind: token.partner_kind as "printing" | "delivery",
        expiresAt: token.expires_at,
        viewedAt: token.viewed_at,
        decision: token.decision,
      }]
      : []
  );
  const printingPartnerTokens = partnerTokens.filter((token) => token.kind === "printing");
  const deliveryPartnerTokens = partnerTokens.filter((token) => token.kind === "delivery");
  const total = items.reduce((sum, item) => sum + Number(item.line_total), 0);

  const ref = { stage: order.workflow_stage, substep: order.workflow_substep };
  const percent = completionPercent(ref);
  const timeline = workflowTimeline(ref);
  const completed = order.workflow_stage === "completed";
  await io();
const overdue = !completed && order.due_date && order.due_date < new Date().toISOString().slice(0, 10);

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch [&_h1]:m-0 [&_h1]:mb-1.75 [&_h1]:text-26 [&_h1]:font-bold [&_h1]:tracking-n4 [&_h1]:text-dashboard-text [&_p]:m-0 [&_p]:text-13 [&_p]:text-dashboard-muted">
        <div>
          <p className="text-slate-600" style={{ margin: "0 0 7px", fontSize: 11 }}>
            <Link className="font-bold text-brand" href="/dashboard/orders">
              Orders
            </Link>{" "}
            / {order.order_number}
          </p>
          <div className="mb-1.75 flex items-center gap-2.5 [&_span]:m-0 [&_span]:inline-flex [&_span]:items-center [&_span]:rounded-full [&_span]:border [&_span]:px-2.25 [&_span]:py-1.25 [&_span]:text-10.5 [&_span]:font-extrabold [&_span]:capitalize">
            <h1>{order.order_number}</h1>
            <span
              className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${order.status === "approved" || order.status === "completed" ? "border-emerald-300 bg-emerald-100 text-emerald-800" : order.status === "submitted" || order.status === "new" ? "border-blue-300 bg-blue-100 text-blue-700" : order.status === "rejected" ? "border-red-200 bg-red-100 text-red-700" : order.status === "draft" || order.status === "open" ? "border-amber-300 bg-amber-100 text-orange-700" : "border-transparent bg-slate-125 text-slate-700"}`}
            >
              {order.status}
            </span>
          </div>
          <p>
            For: <strong>{order.customer_name}</strong> · Created: <strong>{formatDateTime(order.created_at)}</strong>
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <LiveOrderUpdates orderId={order.id} />
          {relatedQuotation ? (
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-slate-400 bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
              href={`/dashboard/quotations/${relatedQuotation.id}`}
            >
              View quotation {relatedQuotation.quotation_number}
            </Link>
          ) : null}
        </div>
      </div>
      {overdue ? (
        <div className="mb-4.75 rounded-10 border border-amber-500 bg-amber-50 px-3.5 py-3 text-xs leading-normal text-orange-800" role="alert">
          Delay: this order passed its due date and is still at {stageLabel(order.workflow_stage)} / {currentLabel(ref)}.
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3.5 max-mobile:grid-cols-1" style={{ marginBottom: 16 }}>
        <section className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Delivery</h2>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>Quoted date</span>
            <strong>{formatDate(order.original_due_date)}</strong>
          </div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>Current due date</span>
            <strong>
              {formatDate(order.due_date)}
              {order.due_date_adjusted ? (
                <>
                  <br />
                  <span className="text-slate-600">Adjusted to allow 7 working days</span>
                </>
              ) : null}
            </strong>
          </div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>Address</span>
            <strong>
              {order.delivery_city}, {order.delivery_country}
            </strong>
          </div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>WhatsApp</span>
            <strong>{order.whatsapp_number}</strong>
          </div>
          {order.workflow_stage === "delivery" || order.dispatched_at ? (
            <>
              <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
                <span>Delivery method</span>
                <strong>{order.delivery_method || "—"}</strong>
              </div>
              <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
                <span>Carrier</span>
                <strong>{order.carrier_name || "—"}</strong>
              </div>
              <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
                <span>Tracking</span>
                <strong>{order.tracking_number || "—"}</strong>
              </div>
              <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
                <span>Dispatch note</span>
                <strong>{order.dispatch_notes || "—"}</strong>
              </div>
            </>
          ) : null}
        </section>
        <section className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card [&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950">
          <h2>Workflow</h2>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>Stage</span>
            <strong>{stageLabel(order.workflow_stage)}</strong>
          </div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>Current step</span>
            <strong>{currentLabel(ref)}</strong>
          </div>
          <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last.border-b-0 [&_strong]:text-right [&_strong]:text-slate-800">
            <span>Time remaining</span>
            <strong>
              {completed ? (
                <span className="text-slate-600">
                  {order.due_date_adjusted ? formatDate(order.due_date_adjusted) : formatDate(order.due_date)} delivered
                </span>
              ) : (
                <CountdownTimer targetDate={order.due_date} />
              )}
            </strong>
          </div>
          <div style={{ marginTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 5 }}>
              <span className="text-slate-600">Completion</span>
              <strong>{percent}%</strong>
            </div>
            <div style={{ height: 8, background: "#e5e7eb", borderRadius: 999, overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${percent}%`,
                  background: completionColor(percent),
                  transition: "width .3s ease, background .3s ease",
                }}
              />
            </div>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginBottom: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
          <h2>Order items</h2>
        </div>
        {items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Unit price</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.product_name}
                      <br />
                      <span className="text-slate-600">{item.product_code}</span>
                    </td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unit_price)}</td>
                    <td>{formatCurrency(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} style={{ textAlign: "right", fontWeight: 700 }}>
                    Total
                  </td>
                  <td style={{ fontWeight: 800 }}>{formatCurrency(total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="px-4 py-12 text-center text-xs leading-1.6 text-slate-600">No items were copied to this order.</div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-4 max-mobile:grid-cols-1">
        <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
          <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
            <h2>Fulfilment stages </h2>
            <p className="m-0 text-xs font-semibold tracking-wide uppercase">
              100%
            </p>
          </div>
          <div style={{ padding: 18, display: "grid", gap: 18 }}>
            {timeline.map((stage) => (
              <div key={stage.key}>
                <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase" }}>
                  {stage.label} · {stage.weight}%
                </p>
                <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
                  {stage.steps.map((step) => (
                    <li key={step.substep} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: 999,
                          background: statusColor[step.status],
                          flex: "none",
                        }}
                      />
                      <span style={{ fontWeight: step.status === "current" ? 700 : 400 }}>{step.label}</span>
                      {step.status === "completed" ? (
                        <span className="text-slate-600" style={{ fontSize: 11 }}>
                          done
                        </span>
                      ) : null}
                      {step.status === "current" ? <span style={{ fontSize: 11, color: "#4f46e5" }}>current</span> : null}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginBottom: 16 }}>
          <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
            <h2>Stage history</h2>
          </div>
          <div style={{ padding: 18, display: "grid", gap: 10 }}>
            {events.length ? (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
                {events.map((event) => (
                  <li key={event.id} style={{ fontSize: 12, lineHeight: 1.5 }}>
                    <strong style={{ textTransform: "capitalize" }}>{event.action}</strong> · {stepLabel(event.stage, event.substep)}
                    <br />
                    <span className="text-slate-600">{formatDateTime(event.created_at)}</span>
                    {event.note ? (
                      <>
                        <br />
                        <span className="text-slate-600">{event.note}</span>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-600" style={{ margin: 0, fontSize: 12 }}>
                No stage updates yet.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginTop: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
          <h2>Design sharing</h2>
        </div>
        <div style={{ padding: 18 }}>
          {order.workflow_stage === "design" ? (
            <>
              <DesignShare orderId={order.id} label="design" tokens={designTokens} latestDraftUrls={latestDesignDraftUrls} />
              <p className="text-slate-600" style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
                Share the draft design using the secure client link below. Approval or revision happens on the client page.
              </p>
            </>
          ) : designTokens.length ? (
            <DesignShare orderId={order.id} label="design" tokens={designTokens} latestDraftUrls={latestDesignDraftUrls} canCreate={false} />
          ) : (
            <p className="text-slate-600" style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
              Secure design share links become available while the order is in the Design stage.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginTop: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
          <h2>Partner approvals</h2>
        </div>
        <div style={{ padding: 18 }}>
          {order.workflow_stage === "printing" || printingPartnerTokens.length ? (
            <PartnerShare
              orderId={order.id}
              tokens={printingPartnerTokens}
              approvedDraftUrls={approvedDesignDraftUrls}
              activeKind={order.workflow_stage === "printing" ? "printing" : null}
              printingApproved={
                order.workflow_stage === "printing" && order.workflow_substep === "printing_approved"
              }
            />
          ) : (
            <p className="text-slate-600" style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
              Secure printing approval links become available while the order is in the Printing stage. The delivery
              partner link is created under the Delivery section.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginTop: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
          <h2>Packaging</h2>
        </div>
        <div>
          {order.workflow_stage === "packaging" || order.workflow_stage === "delivery" || order.workflow_stage === "completed" ? (
            <PackagingShare
              orderId={order.id}
              workflow={ref}
              canUpdate={order.workflow_stage === "packaging"}
              items={items.map((item) => ({
                id: item.id,
                product_name: item.product_name,
                product_code: item.product_code,
                quantity: item.quantity,
              }))}
              customer={{
                name: order.customer_name,
                whatsapp: order.whatsapp_number,
                email: order.customer_email,
                address: [order.delivery_area, order.delivery_city, order.delivery_state, order.delivery_pincode, order.delivery_country]
                  .filter(Boolean)
                  .join(", "),
              }}
              requirements={{
                deliveryTerms: relatedQuotation?.delivery_terms ?? "",
                customizationBrief: relatedQuotation?.customization_brief ?? "",
              }}
            />
          ) : (
            <p className="p-4 text-slate-600" style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
              Packaging verification becomes available once the order reaches the Packaging stage.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card" style={{ marginTop: 16 }}>
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25 [&_h2]:m-0 [&_h2]:text-15 [&_h2]:font-semibold [&_h2]:text-slate-950 [&_a]:text-11 [&_a]:font-bold [&_a]:text-brand">
          <h2>Delivery</h2>
        </div>
        <div>
          {order.workflow_stage === "delivery" || order.workflow_stage === "completed" ? (
            <div className="p-4">
              <DeliverySteps
                orderId={order.id}
                workflow={ref}
                deliveryMethod={order.delivery_method}
                carrierName={order.carrier_name}
                trackingNumber={order.tracking_number}
                dispatchedAt={order.dispatched_at}
                deliveryApproved={partnerTokens.some((token) => token.kind === "delivery" && token.decision === "approved")}
                deliveryTokens={deliveryPartnerTokens}
              />
            </div>
          ) : (
            <p className="p-4 text-slate-600" style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
              Delivery steps become available once the order reaches the Delivery stage.
            </p>
          )}
        </div>
      </section>
    </>
  );
}

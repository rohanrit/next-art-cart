import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PartnerDecisionForm } from "./approval-form";
import { Suspense } from "react";

export const instant = false;

type PartnerPageProps = {
  params: Promise<{ kind: string; token: string }>;
};

const taskSchema = z.object({
  kind: z.enum(["printing", "delivery"]),
  decision: z.enum(["approved", "rejected"]).nullable(),
  decisionNote: z.string(),
  decisionAt: z.string().nullable(),
  orderNumber: z.string(),
  customerName: z.string(),
  dueDate: z.string(),
  deliveryArea: z.string().nullable(),
  deliveryCity: z.string(),
  deliveryState: z.string(),
  deliveryCountry: z.string(),
  deliveryPincode: z.string(),
  currency: z.string(),
  deliveryTerms: z.string(),
  designDraftPath: z.string().nullable().optional(),
  items: z.array(z.object({
    name: z.string(),
    code: z.string(),
    description: z.string(),
    quantity: z.coerce.number(),
    unitPrice: z.coerce.number(),
    lineTotal: z.coerce.number(),
  })),
});

export default async function PartnerTaskPage({ params }: PartnerPageProps) {
  const { kind, token } = await params;
  if (kind !== "printing" && kind !== "delivery") notFound();
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_order_partner_task", { p_token: token });
  if (error) notFound();

  const parsed = taskSchema.safeParse(data);
  if (!parsed.success) {
    console.error("Partner task response did not match the expected shape.", parsed.error);
    throw new Error("The partner task could not be displayed.");
  }

  const task = parsed.data;
  if (task.kind !== kind) notFound();
  const decided = task.decision !== null;
  const title = task.kind === "printing" ? "Printing approval" : "Delivery approval";
  const total = task.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const address = [
    task.deliveryArea,
    task.deliveryCity,
    task.deliveryState,
    task.deliveryPincode,
    task.deliveryCountry,
  ].filter(Boolean).join(", ");

  return (
    <main className="quote-page">
      <div className="quote-wrap">
        <header className="public-header" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="brand" href="/">
            <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`status-pill ${decided ? (task.decision === "approved" ? "status-approved" : "status-rejected") : "status-submitted"}`}>
            {decided ? (task.decision === "approved" ? "Approved" : "Rejected") : "Awaiting action"}
          </span>
        </header>

        <section className="quote-card">
          <div className="quote-card-section">
            <div className="quote-title-row">
              <div>
                <h1>{title}</h1>
                <p>{task.orderNumber} · {task.customerName}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="muted" style={{ display: "block", fontSize: 11 }}>Delivery date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(task.dueDate)}</strong>
              </div>
            </div>
          </div>

          {task.kind === "printing" ? (
            <>
              <div className="quote-card-section printing-draft-section">
                <div className="printing-section-header">
                  <div>
                    <span className="printing-section-label">Approved design to print</span>
                    <p className="muted">Use this approved artwork for all listed products.</p>
                  </div>
                  {task.designDraftPath ? (
                    <a className="button button-quiet" href={task.designDraftPath} target="_blank" rel="noreferrer">
                      Open full size
                    </a>
                  ) : null}
                </div>
                {task.designDraftPath ? (
                  /(\.(png|jpe?g|webp|gif)(\?.*)?$|^https:\/\/.*\/.*\.(png|jpe?g|webp|gif))/i.test(task.designDraftPath) ? (
                    <div className="printing-draft-frame">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={task.designDraftPath}
                        alt="Approved design for printing"
                        className="printing-draft-preview"
                      />
                    </div>
                  ) : (
                    <p className="muted">The approved design file is available using the full-size link.</p>
                  )
                ) : (
                  <div className="notice-banner">No approved design draft is attached to this order.</div>
                )}
              </div>

              <div className="quote-card-section printing-products-section">
                <h2>Products to print</h2>
                <div className="printing-product-list">
                  {task.items.map((item, index) => (
                    <div className="printing-product-row" key={`${item.code}-${index}`}>
                      <div>
                        <strong>{item.name}</strong>
                        {item.description ? <small>{item.description}</small> : null}
                      </div>
                      <div className="printing-quantity">
                        <span>Quantity</span>
                        <strong>{item.quantity}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="quote-card-section">
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
                    <tbody>
                      {task.items.map((item, index) => (
                        <tr key={`${item.code}-${index}`}>
                          <td>{item.name}{item.description ? <><br /><span className="muted">{item.description}</span></> : null}</td>
                          <td>{item.quantity}</td>
                          <td>{formatCurrency(item.unitPrice, task.currency)}</td>
                          <td>{formatCurrency(item.lineTotal, task.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="quote-total">
                  <span>Total</span>
                  <span>{formatCurrency(total, task.currency)}</span>
                </div>
              </div>
              <div className="quote-card-section">
                <div className="detail-row"><span>Deliver to</span><strong>{address}</strong></div>
                <div className="quote-terms" style={{ marginTop: 12 }}>{task.deliveryTerms}</div>
              </div>
            </>
          )}

          <div className="quote-card-section">
{decided ? (
              <div className="order-highlight">
                This {task.kind} task was {task.decision}
                {task.decisionAt ? ` on ${formatDateTime(task.decisionAt)}` : ""}.
                {task.decisionNote ? <><br />Note: {task.decisionNote}</> : null}
              </div>
            ) : (
              <>
                <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>
                  {task.kind === "printing" ? "Confirm the printed products" : "Confirm the delivery"}
                </h2>
                <p className="muted" style={{ margin: "0 0 18px", fontSize: 12, lineHeight: 1.6 }}>
                  Review the items above. Approving moves the order to the next fulfilment stage.
                </p>
                <Suspense fallback={<div className="skeleton" style={{ height: 50 }} />}>
                  <PartnerDecisionForm token={token} />
                </Suspense>
              </>
            )}
          </div>
        </section>

        <p className="muted" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned {task.kind} partner.
        </p>
      </div>
    </main>
  );
}

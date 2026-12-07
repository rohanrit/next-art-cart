import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DesignDecisionForm } from "./approval-form";
import { formatDate, formatDateTime } from "@/lib/format";

export const instant = false;

type DesignPageProps = {
  params: Promise<{ token: string }>;
};

const designTaskSchema = z.object({
  kind: z.enum(["design"]),
  decision: z.enum(["approved", "rejected"]).nullable(),
  decisionNote: z.string(),
  decisionAt: z.string().nullable(),
  orderNumber: z.string(),
  customerName: z.string(),
  dueDate: z.string(),
  designDraftPath: z.string(),
  currency: z.string(),
  deliveryTerms: z.string(),
});

export default async function DesignPage({ params }: DesignPageProps) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_design_task", { p_token: token });
  if (error) notFound();

  const parsed = designTaskSchema.safeParse(data);
  if (!parsed.success) {
    console.error("Design task response did not match the expected shape.", parsed.error);
    throw new Error("The design task could not be displayed.");
  }

  const task = parsed.data;
  const decided = task.decision !== null;
  const title = "Design approval";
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
                <span className="muted" style={{ display: "block", fontSize: 11 }}>Due date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(task.dueDate)}</strong>
              </div>
            </div>
          </div>

          <div className="quote-card-section design-draft-section">
            <div className="design-draft-header">
              <div>
                <span className="design-section-label">Design draft</span>
                <p className="muted design-section-copy">Review the artwork before approving or requesting changes.</p>
              </div>
              <a className="button button-quiet" href={task.designDraftPath} target="_blank" rel="noreferrer">
                Open full size
              </a>
            </div>
            {/(\.(png|jpe?g|webp|gif)(\?.*)?$|^https:\/\/.*\/.*\.(png|jpe?g|webp|gif))/i.test(task.designDraftPath) ? (
              <div className="design-draft-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={task.designDraftPath}
                  alt="Draft design for client approval"
                  className="design-draft-preview"
                />
              </div>
            ) : null}
            <div className="design-delivery-terms">
              <span>Delivery terms</span>
              <p>{task.deliveryTerms}</p>
            </div>
          </div>

          {decided ? (
            <div className="quote-card-section">
              <div className="order-highlight">
                This design task was {task.decision}
                {task.decisionAt ? ` on ${formatDateTime(task.decisionAt)}` : ""}.
                {task.decisionNote ? <><br />Note: {task.decisionNote}</> : null}
              </div>
            </div>
          ) : (
            <div className="quote-card-section design-action-section">
              <h2>Review the design draft</h2>
              <p className="muted">
                Approving moves the order to the Printing stage. Rejecting will request a new design and keep the order in Design.
              </p>
              <DesignDecisionForm token={token} />
            </div>
          )}
        </section>

        <p className="muted" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned client.
        </p>
      </div>
    </main>
  );
}

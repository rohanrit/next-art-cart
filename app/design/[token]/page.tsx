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
    <main className="min-h-screen bg-[#f7f8fb] px-5 pb-[70px] pt-9">
      <div className="mx-auto w-[min(100%,800px)]">
        <header className="mx-auto flex max-w-[1160px] items-center justify-between px-7 py-[26px]" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/">
            <img className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`status-pill ${decided ? (task.decision === "approved" ? "status-approved" : "status-rejected") : "status-submitted"}`}>
            {decided ? (task.decision === "approved" ? "Approved" : "Rejected") : "Awaiting action"}
          </span>
        </header>

        <section className="mt-[22px] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_35px_#1822300a]">
          <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
            <div className="flex items-start justify-between gap-[18px] max-[680px]:flex-col">
              <div>
                <h1>{title}</h1>
                <p>{task.orderNumber} · {task.customerName}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="text-[#475467]" style={{ display: "block", fontSize: 11 }}>Due date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(task.dueDate)}</strong>
              </div>
            </div>
          </div>

          <div className="quote-card-section design-draft-section">
            <div className="flex items-center justify-between gap-4 max-[680px]:flex-col max-[680px]:items-start">
              <div>
                <span className="block text-[13px] font-bold text-[#344054]">Design draft</span>
                <p className="muted design-section-copy">Review the artwork before approving or requesting changes.</p>
              </div>
              <a className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href={task.designDraftPath} target="_blank" rel="noreferrer">
                Open full size
              </a>
            </div>
            {/(\.(png|jpe?g|webp|gif)(\?.*)?$|^https:\/\/.*\/.*\.(png|jpe?g|webp|gif))/i.test(task.designDraftPath) ? (
              <div className="grid min-h-[220px] place-items-center overflow-hidden rounded-xl border border-line bg-[#f8fafc]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={task.designDraftPath}
                  alt="Draft design for client approval"
                  className="block max-h-[520px] w-full object-contain"
                />
              </div>
            ) : null}
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 rounded-[10px] bg-[#f7f6ff] p-[13px] text-[12px] leading-[1.6] text-[#5547a2] max-[680px]:grid-cols-1 max-[680px]:gap-1">
              <span>Delivery terms</span>
              <p>{task.deliveryTerms}</p>
            </div>
          </div>

          {decided ? (
            <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
              <div className="rounded-[10px] border border-[#abefc6] bg-[#ecfdf3] p-[14px] text-[12px] leading-[1.6] text-[#067647]">
                This design task was {task.decision}
                {task.decisionAt ? ` on ${formatDateTime(task.decisionAt)}` : ""}.
                {task.decisionNote ? <><br />Note: {task.decisionNote}</> : null}
              </div>
            </div>
          ) : (
            <div className="quote-card-section design-action-section">
              <h2>Review the design draft</h2>
              <p className="text-[#475467]">
                Approving moves the order to the Printing stage. Rejecting will request a new design and keep the order in Design.
              </p>
              <DesignDecisionForm token={token} />
            </div>
          )}
        </section>

        <p className="text-[#475467]" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned client.
        </p>
      </div>
    </main>
  );
}

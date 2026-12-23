import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DesignDecisionForm } from "./approval-form";
import { DraftPreview } from "@/components/draft-preview";
import { formatDate, formatDateTime } from "@/lib/format";
import { SiteFooter } from "@/components/site-footer";

export const instant = false;

type DesignPageProps = {
  params: Promise<{ token: string }>;
};

function parseDraftUrls(value: string): string[] {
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
  const draftUrls = parseDraftUrls(task.designDraftPath);
  const title = "Design approval";
  return (
    <main className="min-h-screen bg-[#f7f8fb] px-5 pb-[70px] pt-9">
      <div className="mx-auto w-[min(100%,800px)]">
        <header className="mx-auto flex max-w-[1160px] items-center justify-between px-7 py-[26px]" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/">
            <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${decided ? (task.decision === "approved" ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : "border-[#fda29b] bg-[#fee4e2] text-[#912018]") : "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]"}`}>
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

          <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
            <div className="flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
              <div className="min-w-0">
                <span className="block text-[13px] font-bold text-[#344054]">Design draft</span>
                <p className="text-muted">Review the artwork before approving or requesting changes.</p>
              </div>
              {draftUrls.length > 0 ? (
                <div className="grid w-[260px] shrink-0 gap-3 max-[680px]:w-full">
                  {draftUrls.map((draftUrl, index) =>
                    isImageUrl(draftUrl) ? (
                      <DraftPreview
                        key={`${draftUrl}-${index}`}
                        url={draftUrl}
                        label={`Draft design ${index + 1} for client approval`}
                      />
                    ) : (
                      <a
                        key={`${draftUrl}-${index}`}
                        className="inline-flex min-h-11 items-center justify-center gap-[10px] justify-self-start rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
                        href={draftUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open file {index + 1}
                      </a>
                    )
                  )}
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 rounded-[10px] bg-[#f7f6ff] p-[13px] text-[12px] leading-[1.6] text-[#5547a2] max-[680px]:grid-cols-1 max-[680px]:gap-1 mt-5">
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
            <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
              <div className="min-w-0 mb-5">
                <span className="block text-[13px] font-bold text-[#344054]">Review the design draft</span>
                <p className="text-muted">Approving moves the order to the Printing stage. Rejecting will request a new design and keep the order in Design.</p>
              </div>
              <DesignDecisionForm token={token} />
            </div>
          )}
        </section>

        <p className="text-[#475467]" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned client.
        </p>
        <SiteFooter />
      </div>
    </main>
  );
}

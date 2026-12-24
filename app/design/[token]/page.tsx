import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DesignDecisionForm } from "./approval-form";
import { DraftGallery } from "@/components/draft-gallery";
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
    <main className="min-h-screen bg-background px-5 pb-17.5 pt-9">
      <div className="mx-auto w-[min(100%,800px)]">
        <header className="mx-auto flex max-w-290 items-center justify-between px-7 py-6.5" style={{ maxWidth: "none", padding: 0 }}>
          <Link className="inline-flex items-center gap-2.5 text-17 font-bold tracking-n3" href="/">
            <Image unoptimized className="block h-8.5 w-8.5 flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
            <span>TheArtCart</span>
          </Link>
          <span className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${decided ? (task.decision === "approved" ? "border-emerald-300 bg-emerald-100 text-emerald-800" : "border-red-200 bg-red-100 text-red-700") : "border-blue-300 bg-blue-100 text-blue-700"}`}>
            {decided ? (task.decision === "approved" ? "Approved" : "Rejected") : "Awaiting action"}
          </span>
        </header>

        <section className="mt-5.5 overflow-hidden rounded-2xl border border-line bg-white shadow-md">
          <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
            <div className="flex items-start justify-between gap-4.5 max-mobile:flex-col">
              <div>
                <h1>{title}</h1>
                <p>{task.orderNumber} · {task.customerName}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="text-slate-600" style={{ display: "block", fontSize: 11 }}>Due date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(task.dueDate)}</strong>
              </div>
            </div>
          </div>

          <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
            <div className={draftUrls.length > 1 ? "grid gap-4" : "flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch"}>
              <div className="min-w-0">
                <span className="block text-13 font-bold text-slate-700">Design draft</span>
                <p className="text-muted">Review the artwork before approving or requesting changes.</p>
              </div>
              {draftUrls.length > 0 ? (
                <div className={draftUrls.length === 1 ? "grid w-65 shrink-0 gap-3 max-mobile:w-full" : ""}>
                  <DraftGallery
                    urls={draftUrls}
                    label="Draft design for client approval"
                    fileLinkLabel="Open file"
                  />
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 rounded-10 bg-brand-75 p-3.25 text-xs leading-1.6 text-brand-800 max-mobile:grid-cols-1 max-mobile:gap-1 mt-5">
              <span>Delivery terms</span>
              <p>{task.deliveryTerms}</p>
            </div>
          </div>

          {decided ? (
            <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
              <div className="rounded-10 border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-1.6 text-emerald-700">
                This design task was {task.decision}
                {task.decisionAt ? ` on ${formatDateTime(task.decisionAt)}` : ""}.
                {task.decisionNote ? <><br />Note: {task.decisionNote}</> : null}
              </div>
            </div>
          ) : (
            <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
              <div className="min-w-0 mb-5">
                <span className="block text-13 font-bold text-slate-700">Review the design draft</span>
                <p className="text-muted">Approving moves the order to the Printing stage. Rejecting will request a new design and keep the order in Design.</p>
              </div>
              <DesignDecisionForm token={token} />
            </div>
          )}
        </section>

        <p className="text-slate-600" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned client.
        </p>
        <SiteFooter />
      </div>
    </main>
  );
}

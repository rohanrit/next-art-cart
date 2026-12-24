import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PartnerDecisionForm } from "./approval-form";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { DraftGallery } from "@/components/draft-gallery";

export const instant = false;

type PartnerPageProps = {
  params: Promise<{ kind: string; token: string }>;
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
  const draftUrls = parseDraftUrls(task.designDraftPath);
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
                <span className="text-slate-600" style={{ display: "block", fontSize: 11 }}>Delivery date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(task.dueDate)}</strong>
              </div>
            </div>
          </div>

          {task.kind === "printing" ? (
            <>
              <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
                <div className={draftUrls.length > 1 ? "grid gap-4" : "flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch"}>
                  <div className="min-w-0">
                    <span className="block text-13 font-bold text-slate-700">Approved design to print</span>
                    <p className="text-slate-600">Use this approved artwork for all listed products.</p>
                  </div>
                  {draftUrls.length > 0 ? (
                    <div className={draftUrls.length === 1 ? "grid w-65 shrink-0 gap-3 max-mobile:w-full" : ""}>
                      <DraftGallery
                        urls={draftUrls}
                        label="Approved design for printing"
                        fileLinkLabel="Open file"
                      />
                    </div>
                  ) : null}
                </div>
                {draftUrls.length === 0 ? (
                  <div className="mt-4 rounded-10 border border-amber-500 bg-amber-50 px-3.5 py-3 text-xs leading-normal text-orange-800">No approved design draft is attached to this order.</div>
                ) : null}
              </div>

              <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
                <h2 className="block mb-2 text-13 font-bold text-slate-700">Products to print</h2>
                <div className="grid gap-2">
                  {task.items.map((item, index) => (
                    <div className="grid grid-cols-[minmax(0,1fr)_90px] items-center gap-3 rounded-10 border border-line bg-slate-25 px-3.5 py-3 max-mobile:grid-cols-[minmax(0,1fr)_72px]" key={`${item.code}-${index}`}>
                      <div className="flex flex-col gap-0.75 overflow-hidden">
                        <strong>{item.name}</strong>
                        {item.description ? <small>{item.description}</small> : null}
                      </div>
                      <div className="grid justify-items-end gap-0.75">
                        <span className="text-xs text-blue-700">Quantity</span>
                        <strong className="text-blue-700">{item.quantity}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
                    <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
                    <tbody>
                      {task.items.map((item, index) => (
                        <tr key={`${item.code}-${index}`}>
                          <td>{item.name}{item.description ? <><br /><span className="text-slate-600">{item.description}</span></> : null}</td>
                          <td>{item.quantity}</td>
                          <td>{formatCurrency(item.unitPrice, task.currency)}</td>
                          <td>{formatCurrency(item.lineTotal, task.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end gap-10 pt-3.75 text-13 font-bold text-slate-700">
                  <span>Total</span>
                  <span>{formatCurrency(total, task.currency)}</span>
                </div>
              </div>
              <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
                <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0 [&_strong]:text-right [&_strong]:text-slate-800"><span>Deliver to</span><strong>{address}</strong></div>
                <div className="rounded-10 bg-brand-75 p-3.25 text-11 leading-1.6 text-brand-800" style={{ marginTop: 12 }}>{task.deliveryTerms}</div>
              </div>
            </>
          )}

          <div className="border-b border-line px-6 py-5.5 last:border-b-0 max-mobile:p-4.5">
            {decided ? (
              <div className="rounded-10 border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-1.6 text-emerald-700">
                This {task.kind} task was {task.decision}
                {task.decisionAt ? ` on ${formatDateTime(task.decisionAt)}` : ""}.
                {task.decisionNote ? <><br />Note: {task.decisionNote}</> : null}
              </div>
            ) : (
              <>
                <h2 className="block text-13 font-bold text-slate-700">{task.kind === "printing" ? "Confirm the printed products" : "Confirm the delivery"}</h2>
                <p className="text-slate-600 mb-5">Review the items above. Approving moves the order to the next fulfilment stage.</p>
                <Suspense fallback={<div className="skeleton-shimmer rounded-10 bg-dashboard-bg" style={{ height: 50 }} />}>
                  <PartnerDecisionForm token={token} />
                </Suspense>
              </>
            )}
          </div>
        </section>

        <p className="text-slate-600" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned {task.kind} partner.
        </p>
        <SiteFooter />
      </div>
    </main>
  );
}

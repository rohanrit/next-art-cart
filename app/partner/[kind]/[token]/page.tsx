import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PartnerDecisionForm } from "./approval-form";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";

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

function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(url);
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
                <span className="text-[#475467]" style={{ display: "block", fontSize: 11 }}>Delivery date</span>
                <strong style={{ display: "block", marginTop: 5, fontSize: 14 }}>{formatDate(task.dueDate)}</strong>
              </div>
            </div>
          </div>

          {task.kind === "printing" ? (
            <>
              <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
                <div className="flex items-center justify-between gap-4 max-[680px]:flex-col max-[680px]:items-start">
                  <div>
                    <span className="block text-[13px] font-bold text-[#344054]">Approved design to print</span>
                    <p className="text-[#475467]">Use this approved artwork for all listed products.</p>
                  </div>
                </div>
                {draftUrls.length > 0 ? (
                  <div className="grid gap-3">
                    {draftUrls.map((draftUrl, index) => (
                      <div key={`${draftUrl}-${index}`} className="grid gap-2">
                        <a
                          className="inline-flex min-h-11 items-center justify-center gap-[10px] justify-self-start rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
                          href={draftUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {draftUrls.length > 1 ? `Open file ${index + 1}` : "Open full size"}
                        </a>
                        {isImageUrl(draftUrl) ? (
                          <div className="grid min-h-[220px] place-items-center overflow-hidden rounded-xl border border-line bg-[#f8fafc]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={draftUrl}
                              alt={`Approved design ${index + 1} for printing`}
                              className="block max-h-[520px] w-full object-contain"
                            />
                          </div>
                        ) : (
                          <p className="text-[#475467]">The approved design file is available using the full-size link.</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mb-[19px] rounded-[10px] border border-[#f5b84b] bg-[#fffaeb] px-[14px] py-3 text-[12px] leading-[1.5] text-[#7c2d12]">No approved design draft is attached to this order.</div>
                )}
              </div>

              <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
                <h2>Products to print</h2>
                <div className="grid gap-2">
                  {task.items.map((item, index) => (
                    <div className="grid grid-cols-[minmax(0,1fr)_90px] items-center gap-3 rounded-[10px] border border-line bg-[#fcfcfe] px-[14px] py-3 max-[680px]:grid-cols-[minmax(0,1fr)_72px]" key={`${item.code}-${index}`}>
                      <div>
                        <strong>{item.name}</strong>
                        {item.description ? <small>{item.description}</small> : null}
                      </div>
                      <div className="grid justify-items-end gap-[3px]">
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
              <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
                    <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
                    <tbody>
                      {task.items.map((item, index) => (
                        <tr key={`${item.code}-${index}`}>
                          <td>{item.name}{item.description ? <><br /><span className="text-[#475467]">{item.description}</span></> : null}</td>
                          <td>{item.quantity}</td>
                          <td>{formatCurrency(item.unitPrice, task.currency)}</td>
                          <td>{formatCurrency(item.lineTotal, task.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end gap-10 pt-[15px] text-[13px] font-bold text-[#344054]">
                  <span>Total</span>
                  <span>{formatCurrency(total, task.currency)}</span>
                </div>
              </div>
              <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
                <div className="flex justify-between gap-[18px] border-b border-[#f0f1f5] py-[9px] text-[11.5px] text-[#475467] last:border-b-0 [&_strong]:text-right [&_strong]:text-[#1e293b]"><span>Deliver to</span><strong>{address}</strong></div>
                <div className="rounded-[10px] bg-[#f7f6ff] p-[13px] text-[11px] leading-[1.6] text-[#5547a2]" style={{ marginTop: 12 }}>{task.deliveryTerms}</div>
              </div>
            </>
          )}

          <div className="border-b border-line px-6 py-[22px] last:border-b-0 max-[680px]:p-[18px]">
{decided ? (
              <div className="rounded-[10px] border border-[#abefc6] bg-[#ecfdf3] p-[14px] text-[12px] leading-[1.6] text-[#067647]">
                This {task.kind} task was {task.decision}
                {task.decisionAt ? ` on ${formatDateTime(task.decisionAt)}` : ""}.
                {task.decisionNote ? <><br />Note: {task.decisionNote}</> : null}
              </div>
            ) : (
              <>
                <h2 style={{ margin: "0 0 7px", fontSize: 16 }}>
                  {task.kind === "printing" ? "Confirm the printed products" : "Confirm the delivery"}
                </h2>
                <p className="text-[#475467]" style={{ margin: "0 0 18px", fontSize: 12, lineHeight: 1.6 }}>
                  Review the items above. Approving moves the order to the next fulfilment stage.
                </p>
                <Suspense fallback={<div className="skeleton-shimmer rounded-[10px] bg-[#eef2f7]" style={{ height: 50 }} />}>
                  <PartnerDecisionForm token={token} />
                </Suspense>
              </>
            )}
          </div>
        </section>

        <p className="text-[#475467]" style={{ margin: "18px 0", textAlign: "center", fontSize: 11 }}>
          This secure link is intended for the assigned {task.kind} partner.
        </p>
        <SiteFooter />
      </div>
    </main>
  );
}

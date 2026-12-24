"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardCheck, PackageCheck, UserCheck } from "lucide-react";
import { workflowTimeline, type WorkflowRef } from "@/lib/order-workflow";
import { advancePackagingStage } from "./actions";

type OrderItem = {
  id: string;
  product_name: string;
  product_code: string;
  quantity: number;
};

type PackagingShareProps = {
  orderId: string;
  workflow: WorkflowRef;
  canUpdate?: boolean;
  items: OrderItem[];
  customer: {
    name: string;
    whatsapp: string;
    email: string;
    address: string;
  };
  requirements: {
    deliveryTerms: string;
    customizationBrief: string;
  };
};

const STEP_ICONS: Record<string, typeof PackageCheck> = {
  packaging_verify_products: PackageCheck,
  packaging_verify_client: UserCheck,
};

export function PackagingShare({ orderId, workflow, canUpdate = true, items, customer, requirements }: PackagingShareProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [returnNote, setReturnNote] = useState("");
  const [returnOpen, setReturnOpen] = useState(false);

  const packaging = workflowTimeline(workflow).find((stage) => stage.key === "packaging");
  const steps = packaging?.steps ?? [];

  function approve(stepLabel: string) {
    setError("");
    startTransition(async () => {
      const result = await advancePackagingStage(orderId, "advance", `${stepLabel} approved`);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleReturn() {
    setError("");
    if (!returnNote.trim()) {
      setError("Add a reason for sending packaging back.");
      return;
    }
    startTransition(async () => {
      const result = await advancePackagingStage(orderId, "return", returnNote);
      if (result.error) {
        setError(result.error);
        return;
      }
      setReturnNote("");
      setReturnOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      <div className="p-4">
        <ol className="m-0 grid list-none gap-0 p-0">
          {steps.map((step, index) => {
            const checked = step.status === "completed";
            const current = step.status === "current";
            const isLast = index === steps.length - 1;
            const Icon = STEP_ICONS[step.substep] ?? ClipboardCheck;
            return (
              <li key={step.substep} className="relative flex gap-3 pb-4 last:pb-0">
                {isLast ? null : <span aria-hidden="true" className="absolute bottom-0 left-[13px] top-[28px] w-px bg-[#e0e4ea]" />}
                <span
                  aria-hidden="true"
                  className={`relative z-[1] grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full border-2 text-[11px] font-extrabold ${
                    checked
                      ? "border-[#21a67a] bg-[#21a67a] text-white"
                      : current
                        ? "border-[#5946d2] bg-white text-[#5946d2]"
                        : "border-[#d5dee9] bg-white text-[#98a2b3]"
                  }`}
                >
                  {checked ? <Check size={13} strokeWidth={3} /> : index + 1}
                </span>
                <div className="min-w-0 flex-1 pt-[1px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-[12.5px] ${current ? "font-bold text-[#172033]" : "font-semibold text-[#344054]"}`}>
                      <Icon size={13} className={checked ? "text-[#21a67a]" : "text-[#5946d2]"} aria-hidden="true" />
                      {step.label}
                    </span>
                    {current ? (
                      <span className="rounded-full border border-[#93c5fd] bg-[#dbeafe] px-[7px] py-[2px] text-[9.5px] font-extrabold uppercase tracking-[0.04em] text-[#1d4ed8]">
                        current
                      </span>
                    ) : null}
                    {checked ? (
                      <span className="rounded-full border border-[#abefc6] bg-[#ecfdf3] px-[7px] py-[2px] text-[9.5px] font-extrabold uppercase tracking-[0.04em] text-[#067647]">
                        approved
                      </span>
                    ) : null}
                  </div>

                  {step.substep === "packaging_verify_products" && (current || checked) ? (
                    <div className="mt-2 rounded-xl border border-[#e6e9f0] bg-white p-3">
                      <p className="m-0 mb-2 text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#475467]">Products to verify</p>
                      {items.length ? (
                        <ul className="m-0 grid list-none gap-1.5 p-0">
                          {items.map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#f8fafc] px-2.5 py-2 text-[11.5px]">
                              <span className="min-w-0">
                                <span className="block font-semibold text-[#172033]">{item.product_name}</span>
                                <span className="block text-[10.5px] text-[#475467]">{item.product_code}</span>
                              </span>
                              <span className="shrink-0 rounded-full border border-[#e0daff] bg-[#f5f3ff] px-2 py-0.5 text-[10.5px] font-bold text-[#5547a2]">
                                Qty {item.quantity}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="m-0 text-[11px] text-[#475467]">No items found for this order.</p>
                      )}
                      {current && canUpdate ? (
                        <button
                          className="mt-3 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3.5 text-[11.5px] font-bold text-white shadow-[0_4px_12px_#5946d233] transition hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
                          type="button"
                          onClick={() => approve("Products verified")}
                          disabled={pending}
                        >
                          {pending ? "Saving…" : "Approve products"}
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {step.substep === "packaging_verify_client" && (current || checked) ? (
                    <div className="mt-2 rounded-xl border border-[#e6e9f0] bg-white p-3">
                      <p className="m-0 mb-2 text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#475467]">Client details &amp; requirements</p>
                      <div className="grid gap-1.5 text-[11.5px]">
                        <div className="flex justify-between gap-3 border-b border-[#f0f1f5] py-1.5"><span className="text-[#475467]">Customer</span><strong className="text-right text-[#172033]">{customer.name || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-[#f0f1f5] py-1.5"><span className="text-[#475467]">contact/whatsapp</span><strong className="text-right text-[#172033]">{customer.whatsapp || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-[#f0f1f5] py-1.5"><span className="text-[#475467]">Email</span><strong className="text-right text-[#172033]">{customer.email || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-[#f0f1f5] py-1.5"><span className="text-[#475467]">Delivery address</span><strong className="text-right text-[#172033]">{customer.address || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-[#f0f1f5] py-1.5"><span className="text-[#475467]">Delivery terms</span><strong className="text-right text-[#172033]">{requirements.deliveryTerms || "—"}</strong></div>
                        <div className="flex justify-between gap-3 py-1.5"><span className="text-[#475467]">Customization / requirements</span><strong className="text-right text-[#172033]">{requirements.customizationBrief || "—"}</strong></div>
                      </div>
                      {current && canUpdate ? (
                        <button
                          className="mt-3 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3.5 text-[11.5px] font-bold text-white shadow-[0_4px_12px_#5946d233] transition hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
                          type="button"
                          onClick={() => approve("Client details verified")}
                          disabled={pending}
                        >
                          {pending ? "Saving…" : "Approve client details"}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {canUpdate ? (
        returnOpen ? (
          <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
            <input
              className="min-h-[38px] min-w-[200px] flex-1 rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-2 text-[12px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
              value={returnNote}
              onChange={(event) => setReturnNote(event.target.value)}
              maxLength={1000}
              placeholder="Reason for sending packaging back"
              aria-label="Reason for sending packaging back"
            />
            <button className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] border border-transparent bg-brand px-4 text-[12px] font-bold text-white transition hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="button" onClick={handleReturn} disabled={pending}>
              {pending ? "Sending…" : "Confirm"}
            </button>
            <button className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] border border-line bg-white px-4 text-[12px] font-bold text-[#344054] transition hover:bg-[#f8f8fc]" type="button" onClick={() => { setReturnOpen(false); setReturnNote(""); }}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="w-fit px-4 pb-4 text-[11.5px] font-bold text-[#475467] underline underline-offset-2 transition hover:text-[#b42318]" type="button" onClick={() => setReturnOpen(true)}>
            Send back a step
          </button>
        )
      ) : null}

      {error ? <p className="mx-4 mb-4 mt-0 rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p> : null}
    </div>
  );
}

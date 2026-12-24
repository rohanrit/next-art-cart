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
                {isLast ? null : <span aria-hidden="true" className="absolute bottom-0 left-3.25 top-7 w-px bg-slate-250" />}
                <span
                  aria-hidden="true"
                  className={`relative z-1 grid h-6.5 w-6.5 shrink-0 place-items-center rounded-full border-2 text-11 font-extrabold ${
                    checked
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : current
                        ? "border-brand-600 bg-white text-brand-600"
                        : "border-slate-275 bg-white text-slate-450"
                  }`}
                >
                  {checked ? <Check size={13} strokeWidth={3} /> : index + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.25">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-12.5 ${current ? "font-bold text-slate-900" : "font-semibold text-slate-700"}`}>
                      <Icon size={13} className={checked ? "text-emerald-500" : "text-brand-600"} aria-hidden="true" />
                      {step.label}
                    </span>
                    {current ? (
                      <span className="rounded-full border border-blue-300 bg-blue-100 px-1.75 py-0.5 text-9.5 font-extrabold uppercase tracking-4 text-blue-700">
                        current
                      </span>
                    ) : null}
                    {checked ? (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.75 py-0.5 text-9.5 font-extrabold uppercase tracking-4 text-emerald-700">
                        approved
                      </span>
                    ) : null}
                  </div>

                  {step.substep === "packaging_verify_products" && (current || checked) ? (
                    <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3">
                      <p className="m-0 mb-2 text-10.5 font-bold uppercase tracking-wider text-slate-600">Products to verify</p>
                      {items.length ? (
                        <ul className="m-0 grid list-none gap-1.5 p-0">
                          {items.map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-2.5 py-2 text-11.5">
                              <span className="min-w-0">
                                <span className="block font-semibold text-slate-900">{item.product_name}</span>
                                <span className="block text-10.5 text-slate-600">{item.product_code}</span>
                              </span>
                              <span className="shrink-0 rounded-full border border-brand-200 bg-violet-50 px-2 py-0.5 text-10.5 font-bold text-brand-800">
                                Qty {item.quantity}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="m-0 text-11 text-slate-600">No items found for this order.</p>
                      )}
                      {current && canUpdate ? (
                        <button
                          className="mt-3 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3.5 text-11.5 font-bold text-white shadow-brand-sm transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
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
                    <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3">
                      <p className="m-0 mb-2 text-10.5 font-bold uppercase tracking-wider text-slate-600">Client details &amp; requirements</p>
                      <div className="grid gap-1.5 text-11.5">
                        <div className="flex justify-between gap-3 border-b border-slate-150 py-1.5"><span className="text-slate-600">Customer</span><strong className="text-right text-slate-900">{customer.name || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-slate-150 py-1.5"><span className="text-slate-600">contact/whatsapp</span><strong className="text-right text-slate-900">{customer.whatsapp || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-slate-150 py-1.5"><span className="text-slate-600">Email</span><strong className="text-right text-slate-900">{customer.email || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-slate-150 py-1.5"><span className="text-slate-600">Delivery address</span><strong className="text-right text-slate-900">{customer.address || "—"}</strong></div>
                        <div className="flex justify-between gap-3 border-b border-slate-150 py-1.5"><span className="text-slate-600">Delivery terms</span><strong className="text-right text-slate-900">{requirements.deliveryTerms || "—"}</strong></div>
                        <div className="flex justify-between gap-3 py-1.5"><span className="text-slate-600">Customization / requirements</span><strong className="text-right text-slate-900">{requirements.customizationBrief || "—"}</strong></div>
                      </div>
                      {current && canUpdate ? (
                        <button
                          className="mt-3 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3.5 text-11.5 font-bold text-white shadow-brand-sm transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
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
              className="min-h-9.5 min-w-50 flex-1 rounded-9 border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
              value={returnNote}
              onChange={(event) => setReturnNote(event.target.value)}
              maxLength={1000}
              placeholder="Reason for sending packaging back"
              aria-label="Reason for sending packaging back"
            />
            <button className="inline-flex min-h-9.5 items-center justify-center rounded-9 border border-transparent bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" type="button" onClick={handleReturn} disabled={pending}>
              {pending ? "Sending…" : "Confirm"}
            </button>
            <button className="inline-flex min-h-9.5 items-center justify-center rounded-9 border border-line bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-75" type="button" onClick={() => { setReturnOpen(false); setReturnNote(""); }}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="w-fit px-4 pb-4 text-11.5 font-bold text-slate-600 underline underline-offset-2 transition hover:text-red-600" type="button" onClick={() => setReturnOpen(true)}>
            Send back a step
          </button>
        )
      ) : null}

      {error ? <p className="mx-4 mb-4 mt-0 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">{error}</p> : null}
    </div>
  );
}

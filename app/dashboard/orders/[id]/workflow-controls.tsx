"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceOrderStage } from "./actions";

type WorkflowControlsProps = {
  orderId: string;
  nextLabel: string;
  completed: boolean;
  embedded?: boolean;
};

const headingStyles = "[&_h2]:mb-3.5 [&_h2]:mt-0 [&_h2]:text-13 [&_h2]:font-semibold [&_h2]:text-slate-950";

export function WorkflowControls({ orderId, nextLabel, completed, embedded = false }: WorkflowControlsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"courier" | "pickup">("courier");
  const [carrierName, setCarrierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [error, setError] = useState("");

  function run(action: "advance" | "return") {
    setError("");
    if (action === "return" && !note.trim()) {
      setError("Add a note explaining why the order is being sent back.");
      return;
    }
    startTransition(async () => {
      const result = await advanceOrderStage({
        orderId,
        action,
        note,
        deliveryMethod,
        carrierName,
        trackingNumber,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setNote("");
      router.refresh();
    });
  }

  const content = (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 max-mobile:flex-col max-mobile:items-start">
        <h3 className="m-0 text-11 font-bold uppercase tracking-8 text-slate-600">Delivery workflow</h3>
        <p className="m-0 ml-auto text-xs leading-1.6 text-slate-600 max-mobile:ml-0">
          {completed ? "This order is delivered and complete." : <>Next step: <strong>{nextLabel}</strong></>}
        </p>
      </div>
      <div className="mb-4">
        <label htmlFor="workflowNote" className="text-xs tracking-wide text-slate-600">Note (required to send back)</label>
        <textarea
          className="min-h-23.75 w-full resize-y rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
          id="workflowNote"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          placeholder="Add a revision request, rejection reason, or progress note"
        />
      </div>
      <div className="mb-4">
        <label id="deliveryMethodLabel" className="text-xs tracking-wide text-slate-600">Delivery method</label>
        <div
          className="inline-flex w-fit rounded-9 border border-slate-300 bg-white p-1"
          role="group"
          aria-labelledby="deliveryMethodLabel"
        >
          {(["courier", "pickup"] as const).map((method) => (
            <button
              key={method}
              className={`min-h-8 rounded-7 px-4 text-12.5 font-bold capitalize transition duration-150 ${deliveryMethod === method
                  ? "bg-brand text-white shadow-brand-xs"
                  : "text-slate-700 hover:bg-slate-75"
                }`}
              type="button"
              aria-pressed={deliveryMethod === method}
              onClick={() => setDeliveryMethod(method)}
            >
              {method}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-4">
        <label htmlFor="carrierName" className="text-xs tracking-wide text-slate-600">Carrier name</label>
        <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="carrierName" value={carrierName} onChange={(event) => setCarrierName(event.target.value)} />
      </div>
      <div className="mb-4">
        <label htmlFor="trackingNumber" className="text-xs tracking-wide text-slate-600">Tracking number</label>
        <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="trackingNumber" value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} />
      </div>
      {error && <p className="my-3.5 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
          type="button"
          disabled={pending || completed}
          onClick={() => run("advance")}
        >
          {pending ? "Saving…" : completed ? "Order delivered" : `Advance: ${nextLabel}`}
        </button>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
          type="button"
          disabled={pending}
          onClick={() => run("return")}
        >
          Send back a step
        </button>
      </div>
    </>
  );

  if (embedded) {
    return <div className={headingStyles}>{content}</div>;
  }

  return (
    <section className={`rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card ${headingStyles}`}>
      {content}
    </section>
  );
}

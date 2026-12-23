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

const headingStyles = "[&_h2]:mb-[14px] [&_h2]:mt-0 [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-[#0f172a]";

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
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 max-[680px]:flex-col max-[680px]:items-start">
        <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Delivery workflow</h3>
        <p className="m-0 ml-auto text-[12px] leading-[1.6] text-[#475467] max-[680px]:ml-0">
          {completed ? "This order is delivered and complete." : <>Next step: <strong>{nextLabel}</strong></>}
        </p>
      </div>
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="workflowNote" className="text-[12px] font-bold text-[#344054]">Note (required to send back)</label>
        <textarea
          className="min-h-[95px] w-full resize-y rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          id="workflowNote"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          placeholder="Add a revision request, rejection reason, or progress note"
        />
      </div>
      <div className="mb-4 grid gap-[7px]">
        <label id="deliveryMethodLabel" className="text-[12px] font-bold text-[#344054]">Delivery method</label>
        <div
          className="inline-flex w-fit rounded-[9px] border border-[#cbd5e1] bg-white p-1"
          role="group"
          aria-labelledby="deliveryMethodLabel"
        >
          {(["courier", "pickup"] as const).map((method) => (
            <button
              key={method}
              className={`min-h-8 rounded-[7px] px-4 text-[12.5px] font-bold capitalize transition duration-150 ${deliveryMethod === method
                  ? "bg-brand text-white shadow-[0_2px_8px_#5946d233]"
                  : "text-[#344054] hover:bg-[#f8f8fc]"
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
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="carrierName" className="text-[12px] font-bold text-[#344054]">Carrier name</label>
        <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="carrierName" value={carrierName} onChange={(event) => setCarrierName(event.target.value)} />
      </div>
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="trackingNumber" className="text-[12px] font-bold text-[#344054]">Tracking number</label>
        <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="trackingNumber" value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} />
      </div>
      {error && <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
          type="button"
          disabled={pending || completed}
          onClick={() => run("advance")}
        >
          {pending ? "Saving…" : completed ? "Order delivered" : `Advance: ${nextLabel}`}
        </button>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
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
    <section className={`rounded-xl border border-dashboard-border bg-white p-[18px] shadow-[0_8px_24px_rgba(15,23,42,.06)] ${headingStyles}`}>
      {content}
    </section>
  );
}

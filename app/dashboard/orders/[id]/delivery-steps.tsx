"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Check, ExternalLink, FileText, Link2, Loader2, MapPin, Truck } from "lucide-react";
import { formatDate } from "@/lib/format";
import { workflowTimeline, type WorkflowRef } from "@/lib/order-workflow";
import { advanceOrderStage, generateDeliveryDocument, shareOrderPartner } from "./actions";
import { ShareLinkList } from "./share-link-list";
import type { PartnerShareToken } from "./partner-share";

type DeliveryStepsProps = {
  orderId: string;
  workflow: WorkflowRef;
  deliveryMethod: string;
  carrierName: string;
  trackingNumber: string;
  dispatchedAt: string | null;
  deliveryApproved: boolean;
  deliveryTokens: PartnerShareToken[];
};

const STEP_META: Record<string, { icon: typeof Truck; description: string }> = {
  delivery_dispatch: {
    icon: Truck,
    description: "Add the courier and tracking details, then generate the delivery document.",
  },
  delivery_track: {
    icon: MapPin,
    description: "Share the delivery partner approval link and confirm the delivery.",
  },
};

const inputClass =
  "min-h-[38px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-2 text-[12px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]";
const primaryButton =
  "inline-flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3.5 text-[11.5px] font-bold text-white shadow-[0_4px_12px_#5946d233] transition hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-lg border border-[#b8c4d4] bg-white px-3.5 text-[11.5px] font-bold text-[#344054] transition hover:bg-[#f8f8fc] disabled:cursor-wait disabled:opacity-60";

export function DeliverySteps({
  orderId,
  workflow,
  deliveryMethod,
  carrierName,
  trackingNumber,
  dispatchedAt,
  deliveryApproved,
  deliveryTokens,
}: DeliveryStepsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [pendingStep, setPendingStep] = useState("");
  const [error, setError] = useState("");
  const [method, setMethod] = useState<"courier" | "pickup">(deliveryMethod === "pickup" ? "pickup" : "courier");
  const [carrier, setCarrier] = useState(carrierName);
  const [tracking, setTracking] = useState(trackingNumber);
  const [note, setNote] = useState("");
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnNote, setReturnNote] = useState("");

  const delivery = workflowTimeline(workflow).find((stage) => stage.key === "delivery");
  const steps = delivery?.steps ?? [];
  const completed = (workflow.stage ?? "") === "completed";

  function handleGenerateDocument() {
    setError("");
    if (method === "courier" && (!carrier.trim() || !tracking.trim())) {
      setError("Courier partner name and tracking number are required to generate the delivery document.");
      return;
    }
    const preview = window.open("", "_blank");
    if (preview) preview.opener = null;
    setPendingStep("dispatch");
    generateDeliveryDocument({
      orderId,
      deliveryMethod: method,
      carrierName: carrier,
      trackingNumber: tracking,
      notes: note,
    }).then((result) => {
      setPendingStep("");
      if (result.error) {
        preview?.close();
        setError(result.error);
        return;
      }
      const url = `/documents/delivery/${orderId}`;
      if (preview) preview.location.href = url;
      else window.open(url, "_blank", "noopener,noreferrer");
      setNote("");
      router.refresh();
    });
  }

  function generatePartnerLink() {
    setError("");
    setPendingStep("partner-link");
    startTransition(async () => {
      const result = await shareOrderPartner(orderId, "delivery");
      setPendingStep("");
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function confirmDelivery() {
    setError("");
    setPendingStep("confirm");
    startTransition(async () => {
      const result = await advanceOrderStage({
        orderId,
        action: "advance",
        note: "Delivery confirmed by staff",
        saveDeliveryDetails: false,
      });
      setPendingStep("");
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
      setError("Add a reason for sending the delivery back a step.");
      return;
    }
    setPendingStep("return");
    startTransition(async () => {
      const result = await advanceOrderStage({
        orderId,
        action: "return",
        note: returnNote,
        saveDeliveryDetails: false,
      });
      setPendingStep("");
      if (result.error) {
        setError(result.error);
        return;
      }
      setReturnNote("");
      setReturnOpen(false);
      router.refresh();
    });
  }

  const summaryText = [deliveryMethod === "pickup" ? "Pickup" : "Courier", carrierName, trackingNumber]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="grid gap-4">
      <ol className="m-0 grid list-none gap-2.5 p-0">
        {steps.map((step) => {
          const meta = STEP_META[step.substep];
          const Icon = meta?.icon ?? Truck;
          const done = step.status === "completed";
          const current = step.status === "current";
          return (
            <li
              key={step.substep}
              className={`rounded-xl border p-3.5 transition ${
                done
                  ? "border-[#abefc6] bg-[#f6fef9]"
                  : current
                    ? "border-[#d9d4ff] bg-white shadow-[0_4px_14px_rgba(89,70,210,.08)]"
                    : "border-[#e6e9f0] bg-[#fafbfc]"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    done ? "bg-[#d1fadf] text-[#05603a]" : current ? "bg-[#eef2ff] text-[#4f46e5]" : "bg-[#f2f4f7] text-[#98a2b3]"
                  }`}
                >
                  {done ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[12.5px] font-bold ${done ? "text-[#05603a]" : "text-[#172033]"}`}>{step.label}</span>
                    <span
                      className={`rounded-full border px-[7px] py-[2px] text-[9.5px] font-extrabold uppercase tracking-[0.04em] ${
                        done
                          ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]"
                          : current
                            ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]"
                            : "border-slate-200 bg-[#f2f4f7] text-[#475467]"
                      }`}
                    >
                      {done ? "done" : current ? "current" : "pending"}
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 text-[11px] leading-[1.5] text-[#475467]">{meta?.description}</p>

                  {step.substep === "delivery_dispatch" && (current || done) ? (
                    done ? (
                      <div className="mt-2.5 grid gap-2 rounded-xl border border-[#d1fadf] bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="m-0 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#05603a]">
                            <FileText size={13} aria-hidden="true" /> Delivery document generated
                          </p>
                          {dispatchedAt ? <span className="text-[10.5px] text-[#475467]">{formatDate(dispatchedAt)}</span> : null}
                        </div>
                        {summaryText ? <p className="m-0 text-[11px] font-semibold text-[#05603a]">{summaryText}</p> : null}
                        <a
                          className="inline-flex min-h-8 w-fit items-center gap-1.5 rounded-lg border border-[#b8c4d4] bg-white px-3 text-[11.5px] font-bold text-[#344054] transition hover:bg-[#f8f8fc]"
                          href={`/documents/delivery/${orderId}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View delivery document <ExternalLink size={12} />
                        </a>
                      </div>
                    ) : (
                      <div className="mt-2.5 grid gap-2 rounded-lg border border-[#eef0f4] bg-[#fcfcfe] p-2.5">
                        <div className="inline-flex w-fit rounded-[9px] border border-[#cbd5e1] bg-white p-1" role="group" aria-label="Delivery type">
                          {(["courier", "pickup"] as const).map((option) => (
                            <button
                              key={option}
                              className={`min-h-7 rounded-[7px] px-3 text-[11.5px] font-bold capitalize transition ${
                                method === option ? "bg-brand text-white" : "text-[#344054] hover:bg-[#f8f8fc]"
                              }`}
                              type="button"
                              aria-pressed={method === option}
                              onClick={() => setMethod(option)}
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                        {method === "courier" ? (
                          <div className="grid grid-cols-2 gap-2 max-[680px]:grid-cols-1">
                            <input className={inputClass} value={carrier} onChange={(event) => setCarrier(event.target.value)} placeholder="Courier partner name" aria-label="Courier partner name" />
                            <input className={inputClass} value={tracking} onChange={(event) => setTracking(event.target.value)} placeholder="Tracking number" aria-label="Tracking number" />
                          </div>
                        ) : null}
                        <input
                          className={inputClass}
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          placeholder={method === "courier" ? "Dispatch note (optional)" : "Pickup note (who collects, when)"}
                          aria-label="Dispatch note"
                        />
                        <button className={primaryButton} type="button" onClick={handleGenerateDocument} disabled={pendingStep !== ""}>
                          {pendingStep === "dispatch" ? (
                            <>
                              <Loader2 size={13} className="animate-spin" /> Generating…
                            </>
                          ) : (
                            <>
                              <FileText size={13} aria-hidden="true" /> Generate delivery document
                            </>
                          )}
                        </button>
                        {method === "courier" && (!carrier.trim() || !tracking.trim()) ? (
                          <p className="m-0 text-[10.5px] font-semibold text-[#93370d]">
                            Courier partner name and tracking number are required to generate the delivery document.
                          </p>
                        ) : null}
                      </div>
                    )
                  ) : null}

                  {step.substep === "delivery_track" && (current || done) ? (
                    <div className="mt-2.5 grid gap-2.5">
                      <div className="grid gap-2 rounded-lg border border-[#eef0f4] bg-[#fcfcfe] p-2.5">
                        <p className="m-0 text-[11px] leading-[1.5] text-[#475467]">
                          {summaryText ? (
                            <>Shipment: <strong className="text-[#172033]">{summaryText}</strong></>
                          ) : (
                            "No courier details are recorded yet."
                          )}
                        </p>
                        <p className="m-0 text-[11px] leading-[1.5] text-[#475467]">
                          Delivery partner approval:{" "}
                          <strong className={deliveryApproved ? "text-[#05603a]" : "text-[#93370d]"}>
                            {deliveryApproved ? "delivered & approved" : "waiting"}
                          </strong>
                        </p>
                      </div>

                      {!completed && !deliveryApproved ? (
                        <div className="grid gap-2">
                          <p className="m-0 inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#5547a2]">
                            <Link2 size={12} aria-hidden="true" /> Delivery partner approval link
                          </p>
                          {deliveryTokens.length ? (
                            <ShareLinkList path="partner/delivery" tokens={deliveryTokens} />
                          ) : null}
                          <button className={deliveryTokens.length ? secondaryButton : primaryButton} type="button" onClick={generatePartnerLink} disabled={pendingStep !== ""}>
                            {pendingStep === "partner-link" ? (
                              <>
                                <Loader2 size={13} className="animate-spin" /> Generating…
                              </>
                            ) : (
                              <>
                                <Link2 size={13} aria-hidden="true" />{" "}
                                {deliveryTokens.length ? "Regenerate delivery partner link" : "Generate delivery partner link"}
                              </>
                            )}
                          </button>
                        </div>
                      ) : null}

                      {current && !completed && !deliveryApproved ? (
                        <button className={secondaryButton} type="button" onClick={confirmDelivery} disabled={pendingStep !== ""}>
                          {pendingStep === "confirm" ? (
                            <>
                              <Loader2 size={13} className="animate-spin" /> Saving…
                            </>
                          ) : (
                            <>
                              <BadgeCheck size={13} aria-hidden="true" /> Confirm delivery (complete order)
                            </>
                          )}
                        </button>
                      ) : null}

                      {completed || deliveryApproved ? (
                        <p className="m-0 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#05603a]">
                          <BadgeCheck size={13} aria-hidden="true" />
                          Delivery completed{deliveryApproved ? " · approved by the delivery partner" : ""}. The order is marked
                          completed.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {!completed ? (
        returnOpen ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="min-h-[38px] min-w-[200px] flex-1 rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-2 text-[12px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
              value={returnNote}
              onChange={(event) => setReturnNote(event.target.value)}
              maxLength={1000}
              placeholder="Reason for sending delivery back"
              aria-label="Reason for sending delivery back"
            />
            <button className={primaryButton} type="button" onClick={handleReturn} disabled={pendingStep !== ""}>
              {pendingStep === "return" ? "Sending…" : "Confirm"}
            </button>
            <button className={secondaryButton} type="button" onClick={() => { setReturnOpen(false); setReturnNote(""); }}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="w-fit text-[11.5px] font-bold text-[#475467] underline underline-offset-2 transition hover:text-[#b42318]" type="button" onClick={() => setReturnOpen(true)}>
            Send back a step
          </button>
        )
      ) : null}

      {error ? <p className="m-0 rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p> : null}
    </div>
  );
}

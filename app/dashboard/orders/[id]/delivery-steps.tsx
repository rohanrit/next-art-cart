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
  "min-h-9.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]";
const primaryButton =
  "inline-flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-lg border border-transparent bg-brand px-3.5 text-11.5 font-bold text-white shadow-brand-sm transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-lg border border-slate-400 bg-white px-3.5 text-11.5 font-bold text-slate-700 transition hover:bg-slate-75 disabled:cursor-wait disabled:opacity-60";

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
    setPendingStep("dispatch");
    startTransition(async () => {
      try {
        const result = await generateDeliveryDocument({
          orderId,
          deliveryMethod: method,
          carrierName: carrier,
          trackingNumber: tracking,
          notes: note,
        });
        if (result.error) {
          setError(result.error);
          return;
        }
        setNote("");
        router.refresh();
      } catch {
        setError("The delivery document could not be generated. Please try again.");
      } finally {
        setPendingStep("");
      }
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
                  ? "border-emerald-200 bg-emerald-25"
                  : current
                    ? "border-brand-300 bg-white shadow-brand-soft"
                    : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    done ? "bg-emerald-100 text-emerald-800" : current ? "bg-indigo-50 text-indigo-600" : "bg-slate-125 text-slate-450"
                  }`}
                >
                  {done ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-12.5 font-bold ${done ? "text-emerald-800" : "text-slate-900"}`}>{step.label}</span>
                    <span
                      className={`rounded-full border px-1.75 py-0.5 text-9.5 font-extrabold uppercase tracking-4 ${
                        done
                          ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                          : current
                            ? "border-blue-300 bg-blue-100 text-blue-700"
                            : "border-slate-200 bg-slate-125 text-slate-600"
                      }`}
                    >
                      {done ? "done" : current ? "current" : "pending"}
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 text-11 leading-normal text-slate-600">{meta?.description}</p>

                  {step.substep === "delivery_dispatch" && (current || done) ? (
                    done ? (
                      <div className="mt-2.5 grid gap-2 rounded-xl border border-emerald-100 bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="m-0 inline-flex items-center gap-1.5 text-11.5 font-bold text-emerald-800">
                            <FileText size={13} aria-hidden="true" /> Delivery document generated
                          </p>
                          {dispatchedAt ? <span className="text-10.5 text-slate-600">{formatDate(dispatchedAt)}</span> : null}
                        </div>
                        {summaryText ? <p className="m-0 text-11 font-semibold text-emerald-800">{summaryText}</p> : null}
                        <a
                          className="inline-flex min-h-8 w-fit items-center gap-1.5 rounded-lg border border-slate-400 bg-white px-3 text-11.5 font-bold text-slate-700 transition hover:bg-slate-75"
                          href={`/documents/delivery/${orderId}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View delivery document <ExternalLink size={12} />
                        </a>
                      </div>
                    ) : (
                      <div className="mt-2.5 grid gap-2 rounded-lg border border-slate-175 bg-slate-25 p-2.5">
                        <div className="inline-flex w-fit rounded-9 border border-slate-300 bg-white p-1" role="group" aria-label="Delivery type">
                          {(["courier", "pickup"] as const).map((option) => (
                            <button
                              key={option}
                              className={`min-h-7 rounded-7 px-3 text-11.5 font-bold capitalize transition ${
                                method === option ? "bg-brand text-white" : "text-slate-700 hover:bg-slate-75"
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
                          <div className="grid grid-cols-2 gap-2 max-mobile:grid-cols-1">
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
                        <button className={primaryButton} type="button" onClick={handleGenerateDocument} disabled={pending || pendingStep !== ""}>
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
                          <p className="m-0 text-10.5 font-semibold text-orange-700">
                            Courier partner name and tracking number are required to generate the delivery document.
                          </p>
                        ) : null}
                      </div>
                    )
                  ) : null}

                  {step.substep === "delivery_track" && (current || done) ? (
                    <div className="mt-2.5 grid gap-2.5">
                      <div className="grid gap-2 rounded-lg border border-slate-175 bg-slate-25 p-2.5">
                        <p className="m-0 text-11 leading-normal text-slate-600">
                          {summaryText ? (
                            <>Shipment: <strong className="text-slate-900">{summaryText}</strong></>
                          ) : (
                            "No courier details are recorded yet."
                          )}
                        </p>
                        <p className="m-0 text-11 leading-normal text-slate-600">
                          Delivery partner approval:{" "}
                          <strong className={deliveryApproved ? "text-emerald-800" : "text-orange-700"}>
                            {deliveryApproved ? "delivered & approved" : "waiting"}
                          </strong>
                        </p>
                      </div>

                      {!completed && !deliveryApproved ? (
                        <div className="grid gap-2">
                          <p className="m-0 inline-flex items-center gap-1.5 text-10.5 font-extrabold uppercase tracking-6 text-brand-800">
                            <Link2 size={12} aria-hidden="true" /> Delivery partner approval link
                          </p>
                          {deliveryTokens.length ? (
                            <ShareLinkList path="partner/delivery" tokens={deliveryTokens} />
                          ) : null}
                          <button className={deliveryTokens.length ? secondaryButton : primaryButton} type="button" onClick={generatePartnerLink} disabled={pending || pendingStep !== ""}>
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
                        <button className={secondaryButton} type="button" onClick={confirmDelivery} disabled={pending || pendingStep !== ""}>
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
                        <p className="m-0 inline-flex items-center gap-1.5 text-11 font-semibold text-emerald-800">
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
              className="min-h-9.5 min-w-50 flex-1 rounded-9 border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
              value={returnNote}
              onChange={(event) => setReturnNote(event.target.value)}
              maxLength={1000}
              placeholder="Reason for sending delivery back"
              aria-label="Reason for sending delivery back"
            />
            <button className={primaryButton} type="button" onClick={handleReturn} disabled={pending || pendingStep !== ""}>
              {pendingStep === "return" ? "Sending…" : "Confirm"}
            </button>
            <button className={secondaryButton} type="button" onClick={() => { setReturnOpen(false); setReturnNote(""); }}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="w-fit text-11.5 font-bold text-slate-600 underline underline-offset-2 transition hover:text-red-600" type="button" onClick={() => setReturnOpen(true)}>
            Send back a step
          </button>
        )
      ) : null}

      {error ? <p className="m-0 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">{error}</p> : null}
    </div>
  );
}

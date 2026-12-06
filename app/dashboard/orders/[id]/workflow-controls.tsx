"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceOrderStage } from "./actions";

type WorkflowControlsProps = {
  orderId: string;
  nextLabel: string;
  completed: boolean;
};

export function WorkflowControls({ orderId, nextLabel, completed }: WorkflowControlsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("");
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

  return (
    <section className="detail-card">
      <h2>Update workflow</h2>
      <p className="muted" style={{ margin: "0 0 12px", fontSize: 12, lineHeight: 1.6 }}>
        {completed ? "This order is delivered and complete." : <>Next step: <strong>{nextLabel}</strong></>}
      </p>
      <div className="field">
        <label htmlFor="workflowNote">Note (required to send back)</label>
        <textarea
          className="textarea"
          id="workflowNote"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          placeholder="Add a revision request, rejection reason, or progress note"
        />
      </div>
      <div className="field">
        <label htmlFor="deliveryMethod">Delivery method</label>
        <input className="input" id="deliveryMethod" value={deliveryMethod} onChange={(event) => setDeliveryMethod(event.target.value)} placeholder="Courier / pickup" />
      </div>
      <div className="field">
        <label htmlFor="carrierName">Carrier name</label>
        <input className="input" id="carrierName" value={carrierName} onChange={(event) => setCarrierName(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="trackingNumber">Tracking number</label>
        <input className="input" id="trackingNumber" value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} />
      </div>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          className="button button-primary"
          type="button"
          disabled={pending || completed}
          onClick={() => run("advance")}
        >
          {pending ? "Saving…" : completed ? "Order delivered" : `Advance: ${nextLabel}`}
        </button>
        <button
          className="button button-quiet"
          type="button"
          disabled={pending}
          onClick={() => run("return")}
        >
          Send back a step
        </button>
      </div>
    </section>
  );
}

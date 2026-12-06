"use client";

import { useState, useTransition } from "react";
import { shareOrderPartner } from "./actions";

type PartnerShareProps = {
  orderId: string;
  kind: "printing" | "delivery";
  label: string;
};

export function PartnerShare({ orderId, kind, label }: PartnerShareProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [link, setLink] = useState("");

  function handleShare() {
    setError("");
    startTransition(async () => {
      const result = await shareOrderPartner(orderId, kind);
      if (result.error || !result.token) {
        setError(result.error ?? "The partner link could not be created.");
        return;
      }
      setLink(`${window.location.origin}/partner/${kind}/${result.token}`);
    });
  }

  return (
    <div>
      <button className="button button-primary" type="button" onClick={handleShare} disabled={pending}>
        {pending ? "Preparing link…" : link ? `Create another ${kind} link` : `Create ${label} link`}
      </button>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      {link && (
        <div className="share-result">
          <strong>Send this secure link to the {label}.</strong>
          <p>
            <a href={link} target="_blank" rel="noreferrer">{link}</a>{" "}
            <a className="button button-quiet" href={link} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>
              Open in new tab
            </a>
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            The link expires in 7 days and can be used once to approve or reject.
          </p>
        </div>
      )}
    </div>
  );
}

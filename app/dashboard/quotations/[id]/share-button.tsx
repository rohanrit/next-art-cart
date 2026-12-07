"use client";

import { useState, useTransition } from "react";
import { shareQuotation } from "./actions";

type ShareButtonProps = {
  quotationId: string;
  quotationNumber: string;
  customerEmail: string;
};

export function ShareButton({ quotationId, quotationNumber, customerEmail }: ShareButtonProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [shareLink, setShareLink] = useState("");

  function handleShare() {
    setError("");
    startTransition(async () => {
      const result = await shareQuotation(quotationId);
      if (result.error || !result.token) {
        setError(result.error ?? "Could not create a customer link.");
        return;
      }
      setShareLink(`${window.location.origin}/quote/${result.token}`);
    });
  }

  const subject = encodeURIComponent(`TheArtCart quotation ${quotationNumber}`);
  const body = encodeURIComponent(
    `Hello,\n\nPlease review your TheArtCart quotation using this secure link:\n${shareLink}\n\nThe quotation includes the delivery date and approval details.`
  );

  return (
    <div>
      <button className="button button-primary" type="button" onClick={handleShare} disabled={pending}>
        {pending ? "Preparing link…" : shareLink ? "Create another link" : "Submit & create share link"}
      </button>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      {shareLink && (
        <div className="share-result">
          <strong>Quotation submitted. Send this secure link to the customer.</strong>
          <p>
            <a href={shareLink} target="_blank" rel="noreferrer">{shareLink}</a>{" "}
            <a className="button button-quiet" href={shareLink} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>
              Open in new tab
            </a>
          </p>
          <a className="link-brand" href={`mailto:${customerEmail}?subject=${subject}&body=${body}`}>
            Open email draft for {customerEmail}
          </a>
          <p className="muted" style={{ marginBottom: 0 }}>
            The database has queued the email notification, but automated email delivery is not configured.
          </p>
        </div>
      )}
    </div>
  );
}

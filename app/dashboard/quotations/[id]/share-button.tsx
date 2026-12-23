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
      <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60 capitalize" type="button" onClick={handleShare} disabled={pending}>
        {pending ? "Preparing link…" : shareLink ? "Create another link" : "Submit & create share link"}
      </button>
      {error && <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p>}
      {shareLink && (
        <div className="mt-[14px] rounded-[10px] border border-[#d9d4ff] bg-[#f8f7ff] p-[14px] text-[12px]">
          <strong>Quotation submitted. Send this secure link to the customer.</strong>
          <p>
            <a href={shareLink} target="_blank" rel="noreferrer">{shareLink}</a>{" "}
            <a className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href={shareLink} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>
              Open in new tab
            </a>
          </p>
          <a className="font-bold text-brand" href={`mailto:${customerEmail}?subject=${subject}&body=${body}`}>
            Open email draft for {customerEmail}
          </a>
          <p className="text-[#475467]" style={{ marginBottom: 0 }}>
            The database has queued the email notification, but automated email delivery is not configured.
          </p>
        </div>
      )}
    </div>
  );
}

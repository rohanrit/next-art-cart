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
      <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="button" onClick={handleShare} disabled={pending}>
        {pending ? "Preparing link…" : link ? `Create another ${kind} link` : `Create ${label} link`}
      </button>
      {error && <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p>}
      {link && (
        <div className="mt-[14px] rounded-[10px] border border-[#d9d4ff] bg-[#f8f7ff] p-[14px] text-[12px]">
          <strong>Send this secure link to the {label}.</strong>
          <p>
            <a href={link} target="_blank" rel="noreferrer">{link}</a>{" "}
            <a className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href={link} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>
              Open in new tab
            </a>
          </p>
          <p className="text-[#475467]" style={{ marginBottom: 0 }}>
            The link expires in 7 days and can be used once to approve or reject.
          </p>
        </div>
      )}
    </div>
  );
}

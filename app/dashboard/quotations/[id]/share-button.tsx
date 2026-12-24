"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/format";
import { regenerateQuotationShareLink, shareQuotation } from "./actions";

export type QuotationShareToken = {
  id: string;
  token: string;
  expiresAt: string;
  viewedAt: string | null;
};

type ShareButtonProps = {
  quotationId: string;
  quotationNumber: string;
  customerEmail: string;
  tokens: QuotationShareToken[];
};

export function ShareButton({ quotationId, quotationNumber, customerEmail, tokens }: ShareButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [origin, setOrigin] = useState("");
  const [copiedToken, setCopiedToken] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function linkFor(token: string) {
    return `${origin}/quote/${token}`;
  }

  function handleCreate() {
    setError("");
    startTransition(async () => {
      const result = await shareQuotation(quotationId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleRegenerate() {
    setError("");
    startTransition(async () => {
      const result = await regenerateQuotationShareLink(quotationId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  async function copyLink(token: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/quote/${token}`);
      setCopiedToken(token);
      window.setTimeout(() => setCopiedToken(""), 2000);
    } catch {
      setError("Could not copy the link. Copy it manually.");
    }
  }

  const latestLink = tokens[0] ? linkFor(tokens[0].token) : "";
  const subject = encodeURIComponent(`TheArtCart quotation ${quotationNumber}`);
  const body = encodeURIComponent(
    `Hello,\n\nPlease review your TheArtCart quotation using this secure link:\n${latestLink}\n\nThe quotation includes the delivery date and approval details.`
  );

  return (
    <div className="grid gap-2.5">
      {tokens.length ? (
        <>
          {tokens.map((token) => (
            <div key={token.id} className="rounded-10 border border-brand-300 bg-brand-50 p-3.5 text-xs">
              <a className="break-all font-semibold text-brand" href={linkFor(token.token)} target="_blank" rel="noreferrer">
                {linkFor(token.token)}
              </a>
              <p className="m-0 mt-1.5 text-slate-600">
                Expires {formatDate(token.expiresAt)}
                {token.viewedAt ? ` · Opened ${formatDate(token.viewedAt)}` : " · Not opened yet"}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-11.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                  type="button"
                  onClick={() => copyLink(token.token)}
                >
                  {copiedToken === token.token ? "Copied" : "Copy link"}
                </button>
                <a
                  className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-11.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                  href={linkFor(token.token)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open
                </a>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-10 border border-slate-400 bg-white px-4 text-12.5 font-bold text-slate-700 transition duration-150 hover:bg-slate-75 disabled:cursor-wait disabled:opacity-60"
              type="button"
              onClick={handleRegenerate}
              disabled={pending}
            >
              {pending ? "Refreshing…" : "Regenerate link"}
            </button>
            <a className="text-xs font-bold text-brand" href={`mailto:${customerEmail}?subject=${subject}&body=${body}`}>
              Open email draft for {customerEmail}
            </a>
          </div>
          <p className="m-0 text-11 leading-1.6 text-slate-600">
            Regenerating revokes the existing links and issues a fresh one. Automated email delivery is not configured, so share the link manually.
          </p>
        </>
      ) : (
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
          type="button"
          onClick={handleCreate}
          disabled={pending}
        >
          {pending ? "Preparing link…" : "Submit & create share link"}
        </button>
      )}
      {error ? (
        <p className="m-0 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

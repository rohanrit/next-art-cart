"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";

export type ShareLinkToken = {
  id: string;
  token: string;
  expiresAt: string;
  viewedAt: string | null;
  decision: string | null;
};

type ShareLinkListProps = {
  path: string;
  tokens: ShareLinkToken[];
};

export function ShareLinkList({ path, tokens }: ShareLinkListProps) {
  const [origin, setOrigin] = useState("");
  const [copiedToken, setCopiedToken] = useState("");
  const [copyError, setCopyError] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function linkFor(token: string) {
    return `${origin}/${path}/${token}`;
  }

  async function copyLink(token: string) {
    try {
      await navigator.clipboard.writeText(linkFor(token));
      setCopiedToken(token);
      window.setTimeout(() => setCopiedToken(""), 2000);
    } catch {
      setCopyError("Could not copy the link. Copy it manually.");
    }
  }

  if (!tokens.length) return null;

  return (
    <div className="grid gap-[10px]">
      {tokens.map((token) => (
        <div key={token.id} className="rounded-[10px] border border-[#d9d4ff] bg-[#f8f7ff] p-[14px] text-[12px]">
          <a className="break-all font-semibold text-brand" href={linkFor(token.token)} target="_blank" rel="noreferrer">
            {linkFor(token.token)}
          </a>
          <p className="m-0 mt-[6px] text-[#475467]">
            Expires {formatDate(token.expiresAt)}
            {token.viewedAt ? ` · Opened ${formatDate(token.viewedAt)}` : " · Not opened yet"}
            {token.decision ? ` · ${token.decision === "approved" ? "Approved" : "Rejected"}` : ""}
          </p>
          <div className="mt-[10px] flex flex-wrap items-center gap-2">
            <button
              className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
              type="button"
              onClick={() => copyLink(token.token)}
            >
              {copiedToken === token.token ? "Copied" : "Copy link"}
            </button>
            <a
              className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
              href={linkFor(token.token)}
              target="_blank"
              rel="noreferrer"
            >
              Open
            </a>
          </div>
        </div>
      ))}
      {copyError ? (
        <p className="m-0 rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">
          {copyError}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { confirmPrintingApproval, regeneratePartnerShare, shareOrderPartner } from "./actions";
import { DraftGallery } from "@/components/draft-gallery";
import { ShareLinkList, type ShareLinkToken } from "./share-link-list";

type PartnerKind = "printing" | "delivery";

export type PartnerShareToken = ShareLinkToken & { kind: PartnerKind };

type PartnerShareProps = {
  orderId: string;
  tokens: PartnerShareToken[];
  approvedDraftUrls?: string[];
  activeKind: PartnerKind | null;
  printingApproved?: boolean;
};

const KINDS: { kind: PartnerKind; label: string }[] = [
  { kind: "printing", label: "printing partner" },
  { kind: "delivery", label: "delivery partner" },
];

export function PartnerShare({
  orderId,
  tokens,
  approvedDraftUrls = [],
  activeKind,
  printingApproved = false,
}: PartnerShareProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleCreate(kind: PartnerKind) {
    setError("");
    startTransition(async () => {
      const result = await shareOrderPartner(orderId, kind);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleRegenerate(kind: PartnerKind) {
    setError("");
    startTransition(async () => {
      const result = await regeneratePartnerShare(orderId, kind);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleProceedToPackaging() {
    setError("");
    startTransition(async () => {
      const result = await confirmPrintingApproval(orderId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const gallery = approvedDraftUrls.length > 1;

  return (
    <div className={gallery ? "grid gap-4" : "flex items-start gap-4 max-mobile:flex-col"}>
      {approvedDraftUrls.length ? (
        <div className={gallery ? "" : "w-50 shrink-0 max-mobile:w-full"}>
          <DraftGallery urls={approvedDraftUrls} label="Approved design" />
        </div>
      ) : null}
      <div className="grid min-w-0 flex-1 gap-4">
      {KINDS.map(({ kind, label }) => {
        const kindTokens = tokens.filter((token) => token.kind === kind);
        if (!kindTokens.length && activeKind !== kind) return null;
        return (
          <div key={kind} className="grid gap-2.5">
            <p className="m-0 text-xs font-bold uppercase tracking-4 text-slate-700">
              {label}
            </p>
            <ShareLinkList path={`partner/${kind}`} tokens={kindTokens} />
            <div className="flex flex-wrap items-center gap-2">
              {kindTokens.length ? (
                activeKind === kind && !(kind === "printing" && printingApproved) ? (
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-10 border border-slate-400 bg-white px-4 text-12.5 font-bold text-slate-700 transition duration-150 hover:bg-slate-75 disabled:cursor-wait disabled:opacity-60"
                    type="button"
                    onClick={() => handleRegenerate(kind)}
                    disabled={pending}
                  >
                    {pending ? "Refreshing…" : "Regenerate link"}
                  </button>
                ) : null
              ) : (
                <button
                  className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
                  type="button"
                  onClick={() => handleCreate(kind)}
                  disabled={pending}
                >
                  {pending ? "Preparing link…" : `Create ${label} link`}
                </button>
              )}
            </div>
            {kindTokens.length ? (
              <p className="m-0 text-11 leading-1.6 text-slate-600">
                Partner links expire in 7 days and can be used once to approve or reject. Regenerating revokes the
                current undecided link and issues a fresh one.
              </p>
            ) : null}
            {kind === "printing" && printingApproved ? (
              <div className="mt-1 flex flex-wrap items-center gap-3 rounded-10 border border-slate-250 bg-brand-75 px-3.25 py-2.75">
                <p className="m-0 flex-1 text-11.5 leading-normal text-slate-600">
                  This order was sent back from Packaging. Confirm the printing approval to proceed to Packaging again.
                </p>
                <button
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-10 bg-brand px-4 text-12.5 font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
                  type="button"
                  onClick={handleProceedToPackaging}
                  disabled={pending}
                >
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  {pending ? "Proceeding…" : "Proceed to packaging"}
                </button>
              </div>
            ) : null}
          </div>
        );
      })}
      {error ? (
        <p className="m-0 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      </div>
    </div>
  );
}

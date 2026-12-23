"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, FileText, Loader2 } from "lucide-react";
import { workflowTimeline, type WorkflowRef } from "@/lib/order-workflow";
import { advancePackagingStage, generateDeliveryDocument } from "./actions";

type PackagingShareProps = {
  orderId: string;
  workflow: WorkflowRef;
  canUpdate?: boolean;
};

export function PackagingShare({ orderId, workflow, canUpdate = true }: PackagingShareProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [returnOpen, setReturnOpen] = useState(false);
  const [documentPending, setDocumentPending] = useState(false);

  const packaging = workflowTimeline(workflow).find((stage) => stage.key === "packaging");
  const steps = packaging?.steps ?? [];
  const completedCount = steps.filter((step) => step.status === "completed").length;
  const progress = steps.length ? Math.round((completedCount / steps.length) * 100) : 0;

  function confirmStep() {
    setError("");
    startTransition(async () => {
      const result = await advancePackagingStage(orderId, "advance", "");
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleReturn() {
    setError("");
    if (!note.trim()) {
      setError("Add a reason for sending packaging back.");
      return;
    }
    startTransition(async () => {
      const result = await advancePackagingStage(orderId, "return", note);
      if (result.error) {
        setError(result.error);
        return;
      }
      setNote("");
      setReturnOpen(false);
      router.refresh();
    });
  }

  function handleDocument() {
    setError("");
    setDocumentPending(true);
    generateDeliveryDocument(orderId).then((result) => {
      setDocumentPending(false);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      <div className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#5547a2]">
            <FileText size={13} aria-hidden="true" />
            Steps
          </span>
          <span className="rounded-full border border-[#e0daff] bg-white/80 px-2.5 py-1 text-[10.5px] font-extrabold text-[#5547a2]">
            {completedCount}/{steps.length} completed
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e9e6ff]">
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>


        <ol className="m-0 mt-4 grid list-none gap-0 p-0">
          {steps.map((step, index) => {
            const checked = step.status === "completed";
            const current = step.status === "current";
            const isLast = index === steps.length - 1;
            return (
              <li key={step.substep} className="relative flex gap-3 pb-4 last:pb-0">
                {isLast ? null : (
                  <span aria-hidden="true" className="absolute bottom-0 left-[13px] top-[28px] w-px bg-[#e0e4ea]" />
                )}
                <span
                  aria-hidden="true"
                  className={`relative z-[1] grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full border-2 text-[11px] font-extrabold ${checked
                    ? "border-[#21a67a] bg-[#21a67a] text-white"
                    : current
                      ? "border-[#5946d2] bg-white text-[#5946d2]"
                      : "border-[#d5dee9] bg-white text-[#98a2b3]"
                    }`}
                >
                  {checked ? <Check size={13} strokeWidth={3} /> : index + 1}
                </span>
                <div className="min-w-0 flex-1 pt-[3px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[12.5px] ${current ? "font-bold text-[#172033]" : "font-semibold text-[#344054]"
                        }`}
                    >
                      {step.label}
                    </span>
                    {current ? (
                      <span className="rounded-full border border-[#93c5fd] bg-[#dbeafe] px-[7px] py-[2px] text-[9.5px] font-extrabold uppercase tracking-[0.04em] text-[#1d4ed8]">
                        current
                      </span>
                    ) : null}
                    {checked ? (
                      <div className="ml-2 rounded-full border px-[7px] py-[2px] text-[9.5px] font-extrabold uppercase tracking-[0.04em] border-[#abefc6] bg-[#ecfdf3] text-[#067647]">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.05em] text-[#067647]">done</span>
                      </div>
                    ) : null}
                  </div>

                  {current ? (
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#d9d4ff] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5547a2] transition hover:bg-[#f8f7ff]">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-[#5946d2]"
                        checked={false}
                        disabled={pending}
                        onChange={confirmStep}
                        aria-label={`Mark ${step.label} completed`}
                      />
                      {pending ? "Saving…" : "Confirm this step"}
                    </label>
                  ) : null}

                  {step.substep === "packaging_documents" ? (
                    <div className="mt-2 rounded-xl border border-[#e6e9f0] bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,.04)]">
                      <div className="flex items-start gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#eef2ff] text-[#4f46e5]">
                          <FileText size={15} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="m-0 text-[11.5px] font-bold text-[#172033]">Delivery document</p>
                          <p className="m-0 text-[10.5px] leading-[1.5] text-[#475467]">
                            Customer, package contents and delivery details from this order.
                          </p>
                        </div>
                      </div>
                      <a
                        className={`mt-2.5 inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-[11.5px] font-bold transition ${checked
                          ? "border border-[#b8c4d4] bg-white text-[#344054] hover:bg-[#f8f8fc]"
                          : "border border-transparent bg-brand text-white shadow-[0_4px_12px_#5946d233] hover:bg-[#4836bf]"
                          }`}
                        href={`/documents/delivery/${orderId}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={checked ? undefined : handleDocument}
                      >
                        {checked
                          ? "View document"
                          : documentPending
                            ? "Generating…"
                            : "Generate & view document"}
                        {documentPending ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}
                      </a>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {canUpdate ? (
        returnOpen ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="min-h-[38px] min-w-[200px] flex-1 rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-2 text-[12px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              placeholder="Reason for sending packaging back"
              aria-label="Reason for sending packaging back"
            />
            <button
              className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] border border-transparent bg-brand px-4 text-[12px] font-bold text-white transition hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
              type="button"
              onClick={handleReturn}
              disabled={pending}
            >
              {pending ? "Sending…" : "Confirm"}
            </button>
            <button
              className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] border border-line bg-white px-4 text-[12px] font-bold text-[#344054] transition hover:bg-[#f8f8fc]"
              type="button"
              onClick={() => {
                setReturnOpen(false);
                setNote("");
              }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            className="w-fit text-[11.5px] font-bold text-[#475467] underline underline-offset-2 transition hover:text-[#b42318]"
            type="button"
            onClick={() => setReturnOpen(true)}
          >
            Send back a step
          </button>
        )
      ) : null}

      {error ? (
        <p className="m-0 rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

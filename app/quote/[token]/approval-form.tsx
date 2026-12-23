"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { approveQuotation, type ApprovalState } from "./actions";

const initialState: ApprovalState = {};

export function ApprovalForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(approveQuotation, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [router, state.status]);

  return (
    <form action={formAction}>
      <input type="hidden" name="token" value={token} />
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="approverName">Your name *</label>
        <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="approverName" name="approverName" autoComplete="name" required />
      </div>
      {state.message && (
        <p
          className={`rounded-[9px] px-[13px] py-[11px] text-[12px] leading-[1.5] ${state.status === "success" ? "bg-[#ecfdf3] text-[#067647]" : "bg-[#fff1f0] text-[#b42318]"}`}
          role={state.status === "success" ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Approving…" : "Approve quotation"}
      </button>
    </form>
  );
}

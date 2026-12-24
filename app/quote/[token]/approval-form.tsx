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
      <div className="mb-4">
        <label htmlFor="approverName">Your name *</label>
        <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="approverName" name="approverName" autoComplete="name" required />
      </div>
      {state.message && (
        <p
          className={`rounded-9 px-3.25 py-2.75 text-xs leading-normal ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}
          role={state.status === "success" ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Approving…" : "Approve quotation"}
      </button>
    </form>
  );
}

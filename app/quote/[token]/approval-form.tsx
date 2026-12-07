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
      <div className="field">
        <label htmlFor="approverName">Your name *</label>
        <input className="input" id="approverName" name="approverName" autoComplete="name" required />
      </div>
      {state.message && (
        <p
          className={`form-message ${state.status === "success" ? "form-message-success" : "form-message-error"}`}
          role={state.status === "success" ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button className="button button-primary" type="submit" disabled={pending}>
        {pending ? "Approving…" : "Approve quotation"}
      </button>
    </form>
  );
}

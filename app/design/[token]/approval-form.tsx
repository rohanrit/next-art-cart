"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { decideDesignTask, type DesignDecisionState } from "./actions";

const initialState: DesignDecisionState = {};

export function DesignDecisionForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(decideDesignTask, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [router, state.status]);

  return (
    <form className="design-action-form" action={formAction}>
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label htmlFor="note">Revision note (required for revision request)</label>
        <textarea
          className="textarea"
          id="note"
          name="note"
          maxLength={1000}
          placeholder="Add any quality notes or the reason for requesting a new design"
        />
      </div>
      {state.message && (
        <p
          className={`form-message ${state.status === "success" ? "form-message-success" : "form-message-error"}`}
          role={state.status === "success" ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="button button-primary" type="submit" name="decision" value="approved" disabled={pending}>
          {pending ? "Saving…" : "Approve draft"}
        </button>
        <button className="button button-quiet" type="submit" name="decision" value="rejected" disabled={pending}>
          Request revision
        </button>
      </div>
    </form>
  );
}

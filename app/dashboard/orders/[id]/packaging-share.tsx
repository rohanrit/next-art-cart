"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { advancePackagingStage } from "./actions";

type PackagingShareProps = {
  orderId: string;
};

export function PackagingShare({ orderId }: PackagingShareProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  function handleAdvance() {
    setPending(true);
    setError("");
    advancePackagingStage(orderId, "advance", note).then((result) => {
      setPending(false);
      if (result.error) {
        setError(result.error ?? "The packaging stage could not be updated.");
      } else {
        router.refresh();
      }
    });
  }

  function handleReturn() {
    setPending(true);
    setError("");
    if (!note.trim()) {
      setPending(false);
      setError("Add a return note for packaging.");
      return;
    }
    advancePackagingStage(orderId, "return", note).then((result) => {
      setPending(false);
      if (result.error) {
        setError(result.error ?? "The packaging stage could not be updated.");
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div>
      <div className="field">
        <label htmlFor="packagingNote">Packaging note</label>
        <textarea
          className="textarea"
          id="packagingNote"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          placeholder="Required when sending packaging back"
        />
      </div>
      <button
        className="button button-primary"
        type="button"
        onClick={handleAdvance}
        disabled={pending}
      >
        {pending ? "Advancing…" : "Advance"}
      </button>
      <button
        className="button button-quiet"
        type="button"
        onClick={handleReturn}
        disabled={pending}
      >
        Return
      </button>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
    </div>
  );
}

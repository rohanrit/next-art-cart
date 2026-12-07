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
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="packagingNote">Packaging note</label>
        <textarea
          className="min-h-[95px] w-full resize-y rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          id="packagingNote"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          placeholder="Required when sending packaging back"
        />
      </div>
      <button
        className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
        type="button"
        onClick={handleAdvance}
        disabled={pending}
      >
        {pending ? "Advancing…" : "Advance"}
      </button>
      <button
        className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
        type="button"
        onClick={handleReturn}
        disabled={pending}
      >
        Return
      </button>
      {error && <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p>}
    </div>
  );
}

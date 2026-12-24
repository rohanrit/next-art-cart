"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700"
      onClick={() => window.print()}
    >
      Print / Save as PDF
    </button>
  );
}

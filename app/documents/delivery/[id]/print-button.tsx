"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf]"
      onClick={() => window.print()}
    >
      Print / Save as PDF
    </button>
  );
}

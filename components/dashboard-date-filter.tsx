"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

interface DateFilterProps {
  defaultFrom?: string;
  defaultTo?: string;
}

export function DateFilter({ defaultFrom, defaultTo }: DateFilterProps) {
  const searchParams = useSearchParams();

  // State initialized from URL params or props on mount
  const [dateFrom, setDateFrom] = useState<string>(() => {
    const paramFrom = searchParams.get("date_from") ?? "";
    const storedFrom = localStorage.getItem("date_filter_from") ?? "";
    const propFrom = defaultFrom ?? "";
    return paramFrom || storedFrom || propFrom;
  });

  const [dateTo, setDateTo] = useState<string>(() => {
    const paramTo = searchParams.get("date_to") ?? "";
    const storedTo = localStorage.getItem("date_filter_to") ?? "";
    const propTo = defaultTo ?? "";
    return paramTo || storedTo || propTo;
  });

  useEffect(() => {
    // Sync URL params when state changes
    if (!dateFrom && !dateTo) {
      const url = new URL(window.location.href);
      url.searchParams.delete("date_from");
      url.searchParams.delete("date_to");
      window.history.pushState({}, "", url);
      localStorage.removeItem("date_filter_from");
      localStorage.removeItem("date_filter_to");
    } else {
      const url = new URL(window.location.href);
      url.searchParams.set("date_from", dateFrom);
      url.searchParams.set("date_to", dateTo);
      window.history.pushState({}, "", url);
      localStorage.setItem("date_filter_from", dateFrom);
      localStorage.setItem("date_filter_to", dateTo);
    }
  }, [dateFrom, dateTo]);

  const resetFilter = () => {
    setDateFrom("");
    setDateTo("");
    const url = new URL(window.location.href);
    url.searchParams.delete("date_from");
    url.searchParams.delete("date_to");
    window.history.pushState({}, "", url);
    localStorage.removeItem("date_filter_from");
    localStorage.removeItem("date_filter_to");
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3 max-[680px]:flex-col sm:max-[680px]:gap-2">
      <div className="flex-1">
        <input
          className="min-h-[42px] min-w-0 flex-1 max-w-[200px] rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Filter from date"
        />
      </div>
      <p className="text-[13px] font-medium text-slate-700 self-center">To</p>
      <div className="flex-1">
        <input
          className="min-h-[42px] min-w-0 flex-1 max-w-[200px] rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Filter to date"
        />
      </div>
      <button
        onClick={resetFilter}
        className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[9px] border border-[#b8c4d4] bg-white px-4 text-[13px] font-bold text-[#344054] transition hover:bg-[#f8f8fc] disabled:cursor-not-allowed disabled:opacity-60"
        aria-label="Reset date filter"
      >
        Reset
      </button>
    </div>
  );
}
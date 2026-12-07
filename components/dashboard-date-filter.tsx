"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface DateFilterProps {
  defaultFrom?: string;
  defaultTo?: string;
}

const inputClass = "min-h-[42px] min-w-0 flex-1 max-w-[200px] rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]";

export function DateFilter({ defaultFrom, defaultTo }: DateFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [dateFrom, setDateFrom] = useState(searchParams.get("date_from") ?? defaultFrom ?? "");
  const [dateTo, setDateTo] = useState(searchParams.get("date_to") ?? defaultTo ?? "");

  function apply(nextFrom: string, nextTo: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextFrom) params.set("date_from", nextFrom);
    else params.delete("date_from");
    if (nextTo) params.set("date_to", nextTo);
    else params.delete("date_to");
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function resetFilter() {
    setDateFrom("");
    setDateTo("");
    apply("", "");
  }

  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      <div>
        <label className="mb-1.5 block text-[12px] font-medium text-slate-700" htmlFor="date-filter-from">
          From
        </label>
        <input
          id="date-filter-from"
          className={inputClass}
          type="date"
          value={dateFrom}
          onChange={(event) => {
            setDateFrom(event.target.value);
            apply(event.target.value, dateTo);
          }}
          aria-label="Filter from date"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-[12px] font-medium text-slate-700" htmlFor="date-filter-to">
          To
        </label>
        <input
          id="date-filter-to"
          className={inputClass}
          type="date"
          value={dateTo}
          onChange={(event) => {
            setDateTo(event.target.value);
            apply(dateFrom, event.target.value);
          }}
          aria-label="Filter to date"
        />
      </div>
      <button
        className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[9px] border border-[#b8c4d4] bg-white px-4 text-[13px] font-bold text-[#344054] transition hover:bg-[#f8f8fc] disabled:cursor-not-allowed disabled:opacity-60"
        onClick={resetFilter}
        type="button"
        aria-label="Reset date filter"
        disabled={!dateFrom && !dateTo}
      >
        Reset
      </button>
    </div>
  );
}
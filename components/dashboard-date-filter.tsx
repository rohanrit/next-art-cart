"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface DateFilterProps {
  defaultFrom?: string;
  defaultTo?: string;
}

const inputClass = "min-h-10.5 min-w-0 flex-1 max-w-50 rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]";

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
        <label className="text-xs tracking-wide text-slate-600" htmlFor="date-filter-from">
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
        <label className="text-xs tracking-wide text-slate-600" htmlFor="date-filter-to">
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
        className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-9 border border-slate-400 bg-white px-4 text-13 font-bold text-slate-700 transition hover:bg-slate-75 disabled:cursor-not-allowed disabled:opacity-60"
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
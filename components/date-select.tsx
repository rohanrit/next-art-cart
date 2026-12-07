"use client";

import { startTransition, useEffect, useMemo, useState } from "react";

type DateSelectProps = {
  id: string;
  name: string;
  label?: string;
  defaultValue?: string; // ISO yyyy-mm-dd
  required?: boolean;
  disabled?: boolean;
};

const MONTHS = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function parseISO(value?: string) {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { year: "", month: "", day: "" };
  return { year: m[1], month: m[2], day: m[3] };
}

function fallbackStartYear(defaultValue?: string) {
  const year = Number(defaultValue?.slice(0, 4));
  return Number.isInteger(year) && year >= 1900 ? year : 2000;
}

export function DateSelect({ id, name, label, defaultValue, required, disabled }: DateSelectProps) {
  const initial = useMemo(() => parseISO(defaultValue), [defaultValue]);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [day, setDay] = useState(initial.day);
  const [startYear, setStartYear] = useState(() => fallbackStartYear(defaultValue));

  useEffect(() => {
    startTransition(() => setStartYear(new Date().getFullYear()));
  }, []);

  const years = Array.from({ length: 8 }, (_, i) => String(startYear + i));
  if (year && !years.includes(year)) years.unshift(year);
  const maxDay = year && month ? daysInMonth(Number(year), Number(month)) : 31;
  const days = Array.from({ length: maxDay }, (_, i) => String(i + 1).padStart(2, "0"));
  const safeDay = day && Number(day) <= maxDay ? day : "";

  const isoValue = year && month && safeDay ? `${year}-${month}-${safeDay}` : "";

  return (
    <div className="mb-4 grid gap-[7px]">
      {label ? <label htmlFor={`${id}-day`}>{label}</label> : null}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1fr", gap: 8 }}>
        <select
          className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          id={`${id}-day`}
          value={safeDay}
          onChange={(e) => setDay(e.target.value)}
          disabled={disabled}
          required={required}
          aria-label={`${label ?? name} day`}
        >
          <option value="">Day</option>
          {days.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          id={`${id}-month`}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          disabled={disabled}
          required={required}
          aria-label={`${label ?? name} month`}
        >
          <option value="">Month</option>
          {MONTHS.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
        <select
          className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          id={`${id}-year`}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          disabled={disabled}
          required={required}
          aria-label={`${label ?? name} year`}
        >
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>
      <input type="hidden" name={name} value={isoValue} />
    </div>
  );
}

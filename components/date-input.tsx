"use client";

import { useMemo, useState } from "react";

type DateInputProps = {
  id: string;
  name: string;
  label?: string;
  defaultValue?: string; // ISO yyyy-mm-dd or dd/mm/yyyy
  value?: string; // ISO yyyy-mm-dd or dd/mm/yyyy
  onChange?: (isoValue: string, displayValue: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
};

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function toDisplay(value?: string): string {
  if (!value) return "";
  const iso = value.match(ISO_RE);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const dmy = value.match(DMY_RE);
  if (dmy) return value;
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  return "";
}

function toISO(display: string): string {
  const m = display.match(DMY_RE);
  if (!m) return "";
  const [, dd, mm, yyyy] = m;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return "";
  }
  return `${yyyy}-${mm}-${dd}`;
}

export function DateInput({
  id,
  name,
  label,
  defaultValue,
  value,
  onChange,
  required,
  disabled,
  className = "min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]",
}: DateInputProps) {
  const initialIso = useMemo(() => {
    const source = defaultValue ?? value;
    if (!source) return "";
    if (ISO_RE.test(source)) return source;
    return toISO(toDisplay(source));
  }, [defaultValue, value]);
  const [isoDisplay, setIsoDisplay] = useState(initialIso);
  const currentIso = value !== undefined
    ? (ISO_RE.test(value) ? value : toISO(toDisplay(value)))
    : isoDisplay;

  return (
    <div className="mb-4 grid gap-[7px]">
      {label ? <label htmlFor={id}>{label}</label> : null}
      <input
        className={className}
        id={id}
        type="date"
        value={currentIso}
        onChange={(e) => {
          const next = e.target.value;
          if (value === undefined) setIsoDisplay(next);
          onChange?.(next, toDisplay(next));
        }}
        disabled={disabled}
        required={required}
      />
      <input type="hidden" name={name} value={currentIso} />
    </div>
  );
}

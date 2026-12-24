"use client";

import { startTransition, useEffect, useState } from "react";

type CountdownTimerProps = {
  targetDate: string; // ISO yyyy-mm-dd
};

function getRemaining(targetDate: string) {
  const target = new Date(`${targetDate.slice(0, 10)}T23:59:59`);
  const diff = target.getTime() - new Date().getTime();
  if (diff <= 0) return null;
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<ReturnType<typeof getRemaining> | undefined>(undefined);

  useEffect(() => {
    const update = () => startTransition(() => setRemaining(getRemaining(targetDate)));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  if (remaining === undefined) return <span className="text-slate-600">—</span>;
  if (remaining === null) return <span className="inline-flex items-center rounded-full border border-red-200 bg-red-100 px-2.25 py-1.25 text-10.5 font-extrabold capitalize text-red-600">Overdue</span>;

  return (
    <span className="text-slate-600" style={{ fontVariantNumeric: "tabular-nums" }}>
      {remaining.days}d {remaining.hours}h {remaining.minutes}m {remaining.seconds}s
    </span>
  );
}

export { CountdownTimer };
export default CountdownTimer;

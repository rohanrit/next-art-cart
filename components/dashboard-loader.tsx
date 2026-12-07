import { LoaderCircle } from "lucide-react";

export function DashboardLoader({
  size = 32,
  label = "Loading data",
}: {
  size?: number;
  label?: string;
}) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-slate-500" aria-busy="true" aria-label={label}>
      <LoaderCircle size={size} className="animate-spin" aria-hidden="true" />
      <span className="text-[13px] font-semibold">{label}…</span>
    </div>
  );
}
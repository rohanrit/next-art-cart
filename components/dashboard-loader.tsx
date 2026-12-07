"use client";

import { Spinner } from "lucide-react";

export function DashboardLoader({
  size = 48,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center py-${16 + size / 4} ${className}`}
      aria-busy={true}
      aria-label="Loading data"
    >
      <Spinner size={size} className="text-current" />
    </div>
  );
}
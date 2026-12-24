"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type LiveOrderUpdatesProps = {
  orderId: string;
};

export function LiveOrderUpdates({ orderId }: LiveOrderUpdatesProps) {
  const router = useRouter();
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    const channel = supabase
      .channel(`order-updates-${orderId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
        () => setConnected(true)
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "order_stage_events", filter: `order_id=eq.${orderId}` },
        () => setConnected(true)
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "design_share_tokens", filter: `order_id=eq.${orderId}` },
        () => setConnected(true)
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "order_partner_tokens", filter: `order_id=eq.${orderId}` },
        () => setConnected(true)
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [orderId]);

  return (
    <span className={`live-update-status ${connected ? "live-update-connected" : ""}`}>
      <span aria-hidden="true" />{connected ? "Live updates" : "Checking live updates"}
    </span>
  );
}
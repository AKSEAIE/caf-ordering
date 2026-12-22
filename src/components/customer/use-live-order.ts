"use client";

import { useEffect, useState } from "react";
import { isFinal } from "@/lib/orders/status";
import type { CustomerOrder } from "@/lib/orders/types";
import { createClient } from "@/lib/supabase/client";

const POLL_MS = 15_000;

// Live order for a customer with no login: listens on the order's token
// topic (the DB broadcasts each status change there) and re-reads the order
// on every event, every 15 s as a fallback, and when the tab is shown again.
export function useLiveOrder(token: string, initial: CustomerOrder): CustomerOrder {
  const [order, setOrder] = useState(initial);
  const final = isFinal(order.status);

  useEffect(() => {
    if (final) return;
    const supabase = createClient();
    let cancelled = false;

    async function refresh() {
      const { data } = await supabase.rpc("get_order_by_token", { p_token: token });
      if (!cancelled && data) setOrder(data as CustomerOrder);
    }

    const channel = supabase
      .channel(`order:${token}`)
      .on("broadcast", { event: "status" }, () => void refresh())
      .subscribe();

    const timer = setInterval(refresh, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [token, final]);

  return order;
}

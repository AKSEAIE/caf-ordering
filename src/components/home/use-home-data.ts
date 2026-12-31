"use client";

import { useEffect, useState } from "react";
import type { PastOrder } from "@/lib/my-cafeterias";
import { isFinal } from "@/lib/orders/status";
import type { CustomerOrder } from "@/lib/orders/types";
import { createClient } from "@/lib/supabase/client";

const POLL_MS = 15_000;

export type LiveCafeteria = {
  slug: string;
  name: string;
  is_open: boolean;
  delivery_minutes_min: number;
  delivery_minutes_max: number;
};

export type HomeData = {
  cafeterias: Map<string, LiveCafeteria> | null; // null until the first answer
  orders: Map<string, CustomerOrder>;
  failed: boolean;
};

// Yes unless it is known to be closed: a cafeteria that was removed from the
// list isn't looked up.
export function canOrder(data: HomeData, slug: string): boolean {
  return data.cafeterias?.get(slug)?.is_open !== false;
}

// What the phone can't know by itself: who is open now, and how the latest
// orders are doing. Re-read when the app is shown again, and every 15 s
// while an order is still on its way.
export function useHomeData(slugs: readonly string[], past: readonly PastOrder[]): HomeData {
  const [data, setData] = useState<HomeData>({ cafeterias: null, orders: new Map(), failed: false });
  const slugKey = [...slugs].sort().join(",");
  const tokenKey = past.map((o) => o.token).join(",");
  const active = [...data.orders.values()].some((o) => !isFinal(o.status));

  useEffect(() => {
    if (!slugKey && !tokenKey) return;
    const supabase = createClient();
    let cancelled = false;

    async function refresh() {
      const tokens = tokenKey ? tokenKey.split(",") : [];
      const [cafeterias, ...orders] = await Promise.all([
        supabase
          .from("cafeterias")
          .select("slug, name, is_open, delivery_minutes_min, delivery_minutes_max")
          .in("slug", slugKey.split(",")),
        ...tokens.map((token) => supabase.rpc("get_order_by_token", { p_token: token })),
      ]);
      if (cancelled) return;
      // Keep what was last known when the internet drops.
      if (cafeterias.error) return setData((d) => ({ ...d, failed: true }));
      setData({
        cafeterias: new Map(cafeterias.data.map((c) => [c.slug, c])),
        orders: new Map(tokens.flatMap((token, i) => (orders[i].data ? [[token, orders[i].data as CustomerOrder]] : []))),
        failed: false,
      });
    }

    void refresh();
    const timer = active ? setInterval(refresh, POLL_MS) : undefined;
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [slugKey, tokenKey, active]);

  return data;
}

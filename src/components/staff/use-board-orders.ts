"use client";

import { useCallback, useEffect, useState } from "react";
import { ACTIVE_STATUSES, BOARD_SELECT, type BoardOrder } from "@/lib/orders/board";
import type { OrderStatus } from "@/lib/orders/status";
import { createClient } from "@/lib/supabase/client";

const FALLBACK_MS = 30_000;

// Live list of the cafeteria's active orders.
// Any change to an order row (RLS limits events to this cafeteria) triggers a
// re-read; we also re-read on reconnect, when the screen comes back, and
// every 30 s in case an event was missed.
export function useBoardOrders(cafeteriaId: string, initial: BoardOrder[]) {
  const [orders, setOrders] = useState(initial);
  const [online, setOnline] = useState(true);
  const [supabase] = useState(createClient);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select(BOARD_SELECT)
      .eq("cafeteria_id", cafeteriaId)
      .in("status", ACTIVE_STATUSES)
      .order("created_at");
    if (!error && data) setOrders(data as BoardOrder[]);
  }, [supabase, cafeteriaId]);

  useEffect(() => {
    const channel = supabase
      .channel(`board:${cafeteriaId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `cafeteria_id=eq.${cafeteriaId}` },
        () => void refresh(),
      )
      .subscribe((status) => {
        const ok = status === "SUBSCRIBED";
        setOnline(ok);
        if (ok) void refresh(); // catch up on anything missed while offline
      });

    const timer = setInterval(refresh, FALLBACK_MS);
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [supabase, cafeteriaId, refresh]);

  // Optimistic: move the card at once, then confirm with the database.
  // If another device already moved it, the trigger refuses and we re-read.
  const setStatus = useCallback(
    async (id: string, status: OrderStatus): Promise<boolean> => {
      setOrders((list) => list.map((o) => (o.id === id ? { ...o, status } : o)));
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      await refresh();
      return !error;
    },
    [supabase, refresh],
  );

  return { orders, online, setStatus };
}

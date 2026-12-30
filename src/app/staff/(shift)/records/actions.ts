"use server";

import { refresh } from "next/cache";
import { isDay } from "@/lib/orders/records";
import { createClient } from "@/lib/supabase/server";

export type CloseDayState = { error: "open_orders" | "generic" | null };

export async function closeDay(_: CloseDayState, form: FormData): Promise<CloseDayState> {
  const day = form.get("day");
  if (!isDay(day)) return { error: "generic" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_day", { p_date: day });
  refresh();
  if (!error) return { error: null };
  if (error.message === "open_orders") return { error: "open_orders" };
  console.error("close_day failed", error);
  return { error: "generic" };
}

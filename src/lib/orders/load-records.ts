import "server-only";
import { createClient } from "@/lib/supabase/server";
import { RECORD_SELECT, type DayRecord, type RecordOrder } from "./records";

const PAGE = 1000; // the API's row limit per request

export async function loadDays(from: string, to: string): Promise<DayRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("day_records", { p_from: from, p_to: to });
  if (error) throw error;
  return data;
}

// Every order between two days, in the order they came in.
export async function loadOrders(cafeteriaId: string, from: string, to: string): Promise<RecordOrder[]> {
  const supabase = await createClient();
  const all: RecordOrder[] = [];
  for (let start = 0; ; start += PAGE) {
    const { data, error } = await supabase
      .from("orders")
      .select(RECORD_SELECT)
      .eq("cafeteria_id", cafeteriaId)
      .gte("order_date", from)
      .lte("order_date", to)
      .order("order_date")
      .order("short_number")
      .range(start, start + PAGE - 1);
    if (error) throw error;
    all.push(...(data as RecordOrder[]));
    if (data.length < PAGE) return all;
  }
}

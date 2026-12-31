import type { PaymentMethod } from "./payment";
import type { OrderStatus } from "./status";
import type { LocalizedText } from "@/lib/menu";

// The daily record book. Days are Dubai dates as YYYY-MM-DD, months YYYY-MM.

// Row returned by the day_records RPC.
export type DayRecord = {
  order_date: string;
  delivered: number;
  cash_aed: number;
  card_aed: number;
  link: number;
  phone: number;
  rejected: number;
  cancelled: number;
  open: number;
  closed_at: string | null;
  late_orders: number;
};

export type RecordOrder = {
  short_number: number;
  order_date: string;
  created_at: string;
  source: "link" | "phone";
  status: OrderStatus;
  payment: PaymentMethod;
  customer_name: string | null;
  customer_phone: string;
  building_flat: string;
  area: string | null;
  total_aed: number;
  order_items: { name: LocalizedText; qty: number }[];
};

export const RECORD_SELECT =
  "short_number, order_date, created_at, source, status, payment, customer_name, customer_phone, building_flat, area, total_aed, order_items(name, qty)";

// "open": orders still to finish. "ready": all finished, not closed yet.
// "reopened": new orders came in after closing.
export type DayState = "open" | "ready" | "closed" | "reopened";

export function dayState(day: DayRecord): DayState {
  if (day.open > 0) return "open";
  if (!day.closed_at) return "ready";
  return day.late_orders > 0 ? "reopened" : "closed";
}

export function sumDays(days: DayRecord[]) {
  return days.reduce(
    (t, d) => ({
      delivered: t.delivered + d.delivered,
      cash: t.cash + d.cash_aed,
      card: t.card + d.card_aed,
    }),
    { delivered: 0, cash: 0, card: 0 },
  );
}

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export function isMonth(value: unknown): value is string {
  return typeof value === "string" && isDay(`${value}-01`);
}

export function shiftMonth(month: string, by: number): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

export function monthRange(month: string): { from: string; to: string } {
  const last = new Date(`${shiftMonth(month, 1)}-01T00:00:00Z`);
  last.setUTCDate(0);
  return { from: `${month}-01`, to: last.toISOString().slice(0, 10) };
}

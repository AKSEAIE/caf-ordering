import { fullAddress } from "./address";
import type { LocalizedText } from "@/lib/menu";
import type { PaymentMethod } from "./payment";
import { boardColumn, type BoardColumn, type OrderStatus } from "./status";

export type BoardOrder = {
  id: string;
  short_number: number;
  source: "link" | "phone";
  status: OrderStatus;
  customer_name: string | null;
  customer_phone: string;
  building_flat: string;
  area: string | null;
  lat: number | null;
  lng: number | null;
  total_aed: number;
  payment: PaymentMethod;
  created_at: string;
  order_items: { name: LocalizedText; qty: number }[];
};

export const BOARD_SELECT =
  "id, short_number, source, status, customer_name, customer_phone, building_flat, area, lat, lng, total_aed, payment, created_at, order_items(name, qty)";

export const ACTIVE_STATUSES = ["new", "accepted", "out_for_delivery"] as const;

export const BOARD_COLUMNS: readonly BoardColumn[] = ["new", "preparing", "out_for_delivery"];

// Splits active orders into the three columns, oldest first (first come,
// first served).
export function groupBoard(orders: BoardOrder[]): Record<BoardColumn, BoardOrder[]> {
  const columns: Record<BoardColumn, BoardOrder[]> = { new: [], preparing: [], out_for_delivery: [] };
  const sorted = [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const order of sorted) {
    const column = boardColumn(order.status);
    if (column) columns[column].push(order);
  }
  return columns;
}

export function elapsedMinutes(createdAt: string, now: number): number {
  return Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60_000));
}

// Link orders that nobody has accepted yet. Phone orders don't count: staff
// typed them in, so there is nobody to alert.
export function needsAttention(order: BoardOrder): boolean {
  return order.status === "new" && order.source === "link";
}

// The alert banner names the newest waiting link order; the sound keeps
// going while any is left.
export function alertSummary(orders: BoardOrder[]): { newest: BoardOrder; count: number } | null {
  const waiting = orders.filter(needsAttention);
  if (waiting.length === 0) return null;
  const newest = waiting.reduce((a, b) => (a.created_at > b.created_at ? a : b));
  return { newest, count: waiting.length };
}

// Google Maps link for the rider: the exact pin when there is one, otherwise a
// search for the typed address.
export function mapsUrl(order: Pick<BoardOrder, "lat" | "lng" | "building_flat" | "area">): string {
  const { lat, lng } = order;
  const query = lat !== null && lng !== null ? `${lat},${lng}` : `${fullAddress(order)}, UAE`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

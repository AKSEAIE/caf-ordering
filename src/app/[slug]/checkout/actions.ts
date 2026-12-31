"use server";

import { logError } from "@/lib/log";
import type { PaymentMethod } from "@/lib/orders/payment";
import { createClient } from "@/lib/supabase/server";

export type PlaceOrderInput = {
  slug: string;
  items: { menu_item_id: string; qty: number }[];
  name: string;
  phone: string;
  buildingFlat: string;
  area: string;
  lat: number | null;
  lng: number | null;
  payment: PaymentMethod;
};

// Error codes raised by the place_order RPC; anything else is "generic".
const KNOWN_ERRORS = [
  "invalid_items",
  "cafeteria_closed",
  "cafeteria_not_found",
  "invalid_phone",
  "invalid_name",
  "missing_address",
  "empty_cart",
  "card_unavailable",
  "too_many_orders",
] as const;
export type PlaceOrderError = (typeof KNOWN_ERRORS)[number] | "generic";

export type PlaceOrderResult = { ok: true; token: string } | { ok: false; error: PlaceOrderError };

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_slug: input.slug,
    p_items: input.items,
    p_name: input.name,
    p_phone: input.phone,
    p_building_flat: input.buildingFlat,
    p_area: input.area,
    p_lat: input.lat ?? undefined,
    p_lng: input.lng ?? undefined,
    p_payment: input.payment,
  });

  if (error) {
    const code = KNOWN_ERRORS.find((c) => c === error.message);
    if (!code) logError("place_order failed", error);
    return { ok: false, error: code ?? "generic" };
  }
  return { ok: true, token: (data as { token: string }).token };
}

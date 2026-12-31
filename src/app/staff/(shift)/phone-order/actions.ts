"use server";

import { redirect } from "next/navigation";
import { logError } from "@/lib/log";
import type { PaymentMethod } from "@/lib/orders/payment";
import { createClient } from "@/lib/supabase/server";

export type PhoneOrderInput = {
  items: { menu_item_id: string; qty: number }[];
  phone: string;
  buildingFlat: string;
  area: string;
  name: string;
  payment: PaymentMethod;
};

const KNOWN_ERRORS = ["invalid_phone", "missing_address", "invalid_items", "empty_cart", "card_unavailable"] as const;
export type PhoneOrderError = (typeof KNOWN_ERRORS)[number] | "generic";

// Saves the order (it lands in the board's New column) and returns to the board.
export async function createPhoneOrder(input: PhoneOrderInput): Promise<{ error: PhoneOrderError }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_phone_order", {
    p_items: input.items,
    p_phone: input.phone,
    p_building_flat: input.buildingFlat,
    p_area: input.area,
    p_name: input.name.trim() || undefined,
    p_payment: input.payment,
  });

  if (error) {
    const code = KNOWN_ERRORS.find((c) => c === error.message);
    if (!code) logError("create_phone_order failed", error);
    return { error: code ?? "generic" };
  }
  redirect("/staff");
}

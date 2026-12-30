import type { LocalizedText } from "@/lib/menu";
import type { PaymentMethod } from "./payment";
import type { OrderStatus } from "./status";

// Shape returned by the get_order_by_token RPC.
export type CustomerOrder = {
  short_number: number;
  status: OrderStatus;
  total_aed: number;
  payment: PaymentMethod;
  building_flat: string;
  area: string | null;
  created_at: string;
  accepted_at: string | null;
  rejected_at: string | null;
  out_for_delivery_at: string | null;
  delivered_at: string | null;
  cafeteria: { slug: string; name: string; phone: string | null; logo_url: string | null };
  items: { name: LocalizedText; qty: number; unit_price_aed: number }[];
};

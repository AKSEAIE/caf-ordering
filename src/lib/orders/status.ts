// Order lifecycle. The database enforces the same rules
// (supabase/migrations/*_order_triggers.sql): keep the two in sync.

export const ORDER_STATUSES = [
  "new",
  "accepted",
  "rejected",
  "out_for_delivery",
  "delivered",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ["accepted", "rejected"],
  accepted: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  rejected: [],
  delivered: [],
};

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return NEXT[from];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT[from].includes(to);
}

export function isFinal(status: OrderStatus): boolean {
  return NEXT[status].length === 0;
}

// Customer progress: 0 Sent, 1 Accepted, 2 On the way, 3 Delivered.
// Rejected has no step (shown as its own state).
export function customerStep(status: OrderStatus): number | null {
  switch (status) {
    case "new":
      return 0;
    case "accepted":
      return 1;
    case "out_for_delivery":
      return 2;
    case "delivered":
      return 3;
    default:
      return null;
  }
}

export type BoardColumn = "new" | "preparing" | "out_for_delivery";

// Where an order sits on the staff board; null means it has left the board.
export function boardColumn(status: OrderStatus): BoardColumn | null {
  switch (status) {
    case "new":
      return "new";
    case "accepted":
      return "preparing";
    case "out_for_delivery":
      return "out_for_delivery";
    default:
      return null;
  }
}

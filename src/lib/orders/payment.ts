// How the customer pays the rider at the door. Nothing is charged in the app.
export const PAYMENT_METHODS = ["cash", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_ICON: Record<PaymentMethod, string> = { cash: "💵", card: "💳" };

// The method to use for a remembered or missing choice: card only where the
// cafeteria has a machine, otherwise cash.
export function resolvePayment(saved: unknown, acceptsCard: boolean): PaymentMethod {
  return saved === "card" && acceptsCard ? "card" : "cash";
}

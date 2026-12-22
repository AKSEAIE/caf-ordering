// A cart is menu_item_id -> quantity. Prices are never stored: they are
// looked up from the menu for display, and the server prices the order.
export type Cart = Readonly<Record<string, number>>;

export const MAX_QTY = 20; // matches the order_items.qty check

export function setQty(cart: Cart, id: string, qty: number): Cart {
  const next = { ...cart };
  const clamped = Math.min(MAX_QTY, Math.max(0, Math.floor(qty)));
  if (clamped === 0) delete next[id];
  else next[id] = clamped;
  return next;
}

export function addOne(cart: Cart, id: string): Cart {
  return setQty(cart, id, (cart[id] ?? 0) + 1);
}

export function removeOne(cart: Cart, id: string): Cart {
  return setQty(cart, id, (cart[id] ?? 0) - 1);
}

export function cartCount(cart: Cart): number {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

export function cartTotal(cart: Cart, prices: ReadonlyMap<string, number>): number {
  let total = 0;
  for (const [id, qty] of Object.entries(cart)) total += (prices.get(id) ?? 0) * qty;
  return Math.round(total * 100) / 100;
}

// Drops lines whose item is gone from the menu or no longer available.
export function pruneCart(cart: Cart, availableIds: ReadonlySet<string>): Cart {
  const next: Record<string, number> = {};
  for (const [id, qty] of Object.entries(cart)) if (availableIds.has(id)) next[id] = qty;
  return next;
}

export function toOrderItems(cart: Cart): { menu_item_id: string; qty: number }[] {
  return Object.entries(cart).map(([menu_item_id, qty]) => ({ menu_item_id, qty }));
}

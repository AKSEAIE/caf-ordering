"use client";

import { addOne, removeOne, type Cart } from "@/lib/cart";
import { storageKeys, useStored, writeStored } from "@/lib/local-store";

const EMPTY: Cart = {};

export function useCart(slug: string) {
  const key = storageKeys.cart(slug);
  const cart = useStored<Cart>(key, EMPTY);

  return {
    cart,
    add: (id: string) => writeStored(key, addOne(cart, id)),
    remove: (id: string) => writeStored(key, removeOne(cart, id)),
    replace: (next: Cart) => writeStored(key, next),
    clear: () => writeStored<Cart>(key, null),
  };
}

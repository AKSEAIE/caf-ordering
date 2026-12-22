import { describe, expect, it } from "vitest";
import {
  MAX_QTY,
  addOne,
  cartCount,
  cartTotal,
  pruneCart,
  removeOne,
  setQty,
  toOrderItems,
} from "./cart";

describe("cart", () => {
  it("adds and removes one at a time, dropping empty lines", () => {
    let cart = addOne({}, "chai");
    cart = addOne(cart, "chai");
    expect(cart).toEqual({ chai: 2 });
    cart = removeOne(removeOne(cart, "chai"), "chai");
    expect(cart).toEqual({});
  });

  it("clamps quantity to 0..MAX_QTY and does not mutate", () => {
    const before = { chai: 1 };
    expect(setQty(before, "chai", 999)).toEqual({ chai: MAX_QTY });
    expect(setQty(before, "chai", -3)).toEqual({});
    expect(before).toEqual({ chai: 1 });
  });

  it("counts items and totals with menu prices", () => {
    const cart = { chai: 2, shawarma: 1 };
    const prices = new Map([
      ["chai", 2],
      ["shawarma", 8],
    ]);
    expect(cartCount(cart)).toBe(3);
    expect(cartTotal(cart, prices)).toBe(12);
  });

  it("avoids float drift in totals", () => {
    expect(cartTotal({ a: 3 }, new Map([["a", 0.1]]))).toBe(0.3);
  });

  it("prunes items that are gone or unavailable", () => {
    expect(pruneCart({ chai: 2, gone: 1 }, new Set(["chai"]))).toEqual({ chai: 2 });
  });

  it("converts to the place_order payload", () => {
    expect(toOrderItems({ chai: 2 })).toEqual([{ menu_item_id: "chai", qty: 2 }]);
  });
});

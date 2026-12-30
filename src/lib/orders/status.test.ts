import { describe, expect, it } from "vitest";
import {
  ORDER_STATUSES,
  boardColumn,
  canTransition,
  customerStep,
  nextStatuses,
  type OrderStatus,
} from "./status";

describe("order status transitions", () => {
  it("allows exactly the six lifecycle steps", () => {
    const allowed: string[] = [];
    for (const from of ORDER_STATUSES) {
      for (const to of ORDER_STATUSES) {
        if (canTransition(from, to)) allowed.push(`${from}->${to}`);
      }
    }
    // Same list the database test asserts (supabase/tests/order_transitions_test.sql).
    expect(allowed.sort()).toEqual([
      "accepted->cancelled",
      "accepted->out_for_delivery",
      "new->accepted",
      "new->rejected",
      "out_for_delivery->cancelled",
      "out_for_delivery->delivered",
    ]);
  });

  it.each<OrderStatus>(["rejected", "delivered", "cancelled"])("%s is final", (s) => {
    expect(nextStatuses(s)).toEqual([]);
  });

  it("never allows staying on the same status", () => {
    for (const s of ORDER_STATUSES) expect(canTransition(s, s)).toBe(false);
  });
});

describe("customer progress", () => {
  it("walks Sent -> Accepted -> On the way -> Delivered", () => {
    expect(["new", "accepted", "out_for_delivery", "delivered"].map((s) => customerStep(s as OrderStatus))).toEqual([
      0, 1, 2, 3,
    ]);
  });

  it("shows rejected and cancelled as their own state, not a step", () => {
    expect(customerStep("rejected")).toBeNull();
    expect(customerStep("cancelled")).toBeNull();
  });
});

describe("board columns", () => {
  it("maps active statuses to the three columns", () => {
    expect(boardColumn("new")).toBe("new");
    expect(boardColumn("accepted")).toBe("preparing");
    expect(boardColumn("out_for_delivery")).toBe("out_for_delivery");
  });

  it("takes finished orders off the board", () => {
    expect(boardColumn("delivered")).toBeNull();
    expect(boardColumn("rejected")).toBeNull();
    expect(boardColumn("cancelled")).toBeNull();
  });
});

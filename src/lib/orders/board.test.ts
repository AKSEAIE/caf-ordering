import { describe, expect, it } from "vitest";
import { alertSummary, elapsedMinutes, groupBoard, mapsUrl, type BoardOrder } from "./board";
import type { OrderStatus } from "./status";

const order = (n: number, status: OrderStatus, createdAt: string): BoardOrder => ({
  id: `o${n}`,
  short_number: n,
  source: "link",
  status,
  customer_name: null,
  customer_phone: "0501234567",
  building_flat: "Bldg 1",
  area: null,
  lat: null,
  lng: null,
  total_aed: 10,
  payment: "cash",
  created_at: createdAt,
  order_items: [],
});

describe("staff board", () => {
  it("puts orders in their columns, oldest first", () => {
    const cols = groupBoard([
      order(3, "new", "2026-12-19T10:03:00Z"),
      order(1, "new", "2026-12-19T10:01:00Z"),
      order(2, "accepted", "2026-12-19T10:02:00Z"),
      order(4, "out_for_delivery", "2026-12-19T09:00:00Z"),
      order(5, "delivered", "2026-12-19T08:00:00Z"),
    ]);
    expect(cols.new.map((o) => o.short_number)).toEqual([1, 3]);
    expect(cols.preparing.map((o) => o.short_number)).toEqual([2]);
    expect(cols.out_for_delivery.map((o) => o.short_number)).toEqual([4]);
  });

  it("alerts on the newest unaccepted order and counts the rest", () => {
    const summary = alertSummary([
      order(1, "new", "2026-12-19T10:01:00Z"),
      order(2, "new", "2026-12-19T10:05:00Z"),
      order(3, "accepted", "2026-12-19T10:09:00Z"),
    ]);
    expect(summary?.newest.short_number).toBe(2);
    expect(summary?.count).toBe(2);
  });

  it("does not alert for phone orders staff typed in themselves", () => {
    const phone = { ...order(1, "new", "2026-12-19T10:01:00Z"), source: "phone" as const };
    expect(alertSummary([phone])).toBeNull();
  });

  it("stops alerting once nothing is waiting", () => {
    expect(alertSummary([order(1, "accepted", "2026-12-19T10:01:00Z")])).toBeNull();
  });

  it("shows whole minutes since the order came in", () => {
    const now = Date.parse("2026-12-19T10:09:59Z");
    expect(elapsedMinutes("2026-12-19T10:00:00Z", now)).toBe(9);
    expect(elapsedMinutes("2026-12-19T10:10:30Z", now)).toBe(0); // clock skew
  });
});

it("links to the pin, or searches the typed address when there is none", () => {
  const url = "https://www.google.com/maps/search/?api=1&query=";
  expect(mapsUrl({ lat: 25.2, lng: 55.3, building_flat: "Bldg 1", area: "Al Nahda 2" })).toBe(`${url}25.2%2C55.3`);
  expect(mapsUrl({ lat: null, lng: null, building_flat: "Bldg 1 & 2, Flat #3", area: null })).toBe(
    `${url}Bldg%201%20%26%202%2C%20Flat%20%233%2C%20UAE`,
  );
  expect(mapsUrl({ lat: null, lng: null, building_flat: "Bldg 7", area: "Al Nahda 2, Dubai" })).toBe(
    `${url}Bldg%207%2C%20Al%20Nahda%202%2C%20Dubai%2C%20UAE`,
  );
});

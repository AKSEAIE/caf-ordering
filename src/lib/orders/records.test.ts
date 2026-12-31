import { describe, expect, it } from "vitest";
import { spacedPhone, toCsv } from "./csv";
import { dayState, isDay, isMonth, monthRange, shiftMonth, sumDays, type DayRecord } from "./records";

const day = (patch: Partial<DayRecord> = {}): DayRecord => ({
  order_date: "2026-12-30",
  delivered: 0,
  cash_aed: 0,
  card_aed: 0,
  link: 0,
  phone: 0,
  rejected: 0,
  cancelled: 0,
  open: 0,
  closed_at: null,
  late_orders: 0,
  ...patch,
});

describe("dayState", () => {
  const closed_at = "2026-12-30T20:00:00Z";
  it("follows a day from open to closed", () => {
    expect(dayState(day({ open: 1 }))).toBe("open");
    expect(dayState(day())).toBe("ready");
    expect(dayState(day({ closed_at }))).toBe("closed");
  });
  it("notices orders after closing", () => {
    expect(dayState(day({ closed_at, late_orders: 1 }))).toBe("reopened");
    expect(dayState(day({ closed_at, late_orders: 1, open: 1 }))).toBe("open");
  });
});

describe("sumDays", () => {
  it("adds up cash and card separately", () => {
    expect(sumDays([day({ delivered: 2, cash_aed: 10, card_aed: 7.5 }), day({ delivered: 1, cash_aed: 5 })])).toEqual({
      delivered: 3,
      cash: 15,
      card: 7.5,
    });
  });
});

describe("dates", () => {
  it("accepts real days and months only", () => {
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("2026-2-3")).toBe(false);
    expect(isDay("0000-01-01")).toBe(false);
    expect(isDay(undefined)).toBe(false);
    expect(isMonth("2026-12")).toBe(true);
    expect(isMonth("2026-13")).toBe(false);
  });
  it("moves across years and finds month ends", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });
});

describe("toCsv", () => {
  it("quotes commas, quotes and new lines", () => {
    expect(toCsv([["Bldg 1, Flat 2", 'say "hi"', 7.5]])).toBe('\uFEFF"Bldg 1, Flat 2","say ""hi""",7.5\r\n');
  });
  it("stops typed text from running as a formula", () => {
    expect(toCsv([["=1+1", "@x", " -2"]])).toBe("\uFEFF'=1+1,'@x,' -2\r\n");
  });
  it("keeps text with a semicolon in one cell", () => {
    expect(toCsv([["Flat 1;=1+1"]])).toBe('\uFEFF"Flat 1;=1+1"\r\n');
  });
  it("keeps the phone's leading zero", () => {
    expect(spacedPhone("0501234567")).toBe("050 123 4567");
    expect(spacedPhone("041234567")).toBe("04 123 4567");
  });
});

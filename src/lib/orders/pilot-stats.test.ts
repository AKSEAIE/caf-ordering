import { describe, expect, it } from "vitest";
import { dubaiDate, fillDays, linkShare, pilotSummary, verdict, type DayCount } from "./pilot-stats";

const day = (date: string, link: number, phone: number, rejected = 0): DayCount => ({ date, link, phone, rejected });

describe("dubaiDate", () => {
  it("uses Dubai time, not UTC", () => {
    // 21:30 UTC on the 19th is 01:30 on the 20th in Dubai (UTC+4).
    expect(dubaiDate(new Date("2026-12-19T21:30:00Z"))).toBe("2026-12-20");
    expect(dubaiDate(new Date("2026-12-19T19:59:00Z"))).toBe("2026-12-19");
  });
});

describe("fillDays", () => {
  it("lists every day newest first, zero-filling gaps and crossing months", () => {
    const rows = [{ order_date: "2026-11-30", link: 2, phone: 1, rejected: 0 }];
    expect(fillDays(rows, "2026-12-01", 3)).toEqual([
      day("2026-12-01", 0, 0),
      day("2026-11-30", 2, 1),
      day("2026-11-29", 0, 0),
    ]);
  });
  it("accepts timestamps as dates", () => {
    const rows = [{ order_date: "2026-12-19T00:00:00Z", link: 1, phone: 0, rejected: 1 }];
    expect(fillDays(rows, "2026-12-19", 1)).toEqual([day("2026-12-19", 1, 0, 1)]);
  });
});

describe("linkShare", () => {
  it("is link / (link + phone), ignoring rejected", () => {
    expect(linkShare([day("a", 1, 3, 5), day("b", 1, 3)])).toBe(0.25);
  });
  it("is null with no orders", () => {
    expect(linkShare([day("a", 0, 0, 2)])).toBeNull();
  });
});

describe("verdict", () => {
  it.each([
    [0.04, null, "rethink"],
    [0.05, null, "weak"],
    [0.15, 0.1, "weak"],
    [0.2, 0.1, "build"],
    [0.2, 0.25, "watch"],
    [0.2, null, "early"],
  ] as const)("share %s after %s → %s", (share, previous, expected) => {
    expect(verdict(share, previous)).toBe(expected);
  });
  it("has nothing to say without orders", () => {
    expect(verdict(null, 0.3)).toBeNull();
  });
});

describe("pilotSummary", () => {
  it("compares the last 7 days with the 7 before", () => {
    const days = [
      ...Array.from({ length: 7 }, (_, i) => day(`n${i}`, 1, 3)), // 25%
      ...Array.from({ length: 7 }, (_, i) => day(`p${i}`, 1, 9)), // 10%
    ];
    expect(pilotSummary(days)).toEqual({ current: 0.25, previous: 0.1, verdict: "build" });
  });
});

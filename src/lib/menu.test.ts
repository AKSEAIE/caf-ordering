import { describe, expect, it } from "vitest";
import { groupByCategory, localized, matchesSearch, type MenuItem } from "./menu";

const item = (id: string, cat: string, name: Record<string, string>): MenuItem => ({
  id,
  category: { en: cat },
  name: { en: name.en, ...name },
  price_aed: 1,
  photo_url: null,
  is_available: true,
});

describe("menu helpers", () => {
  it("falls back to English for a missing or blank translation", () => {
    expect(localized({ en: "Chai", ar: "شاي" }, "ar")).toBe("شاي");
    expect(localized({ en: "Chai" }, "ml")).toBe("Chai");
    expect(localized({ en: "Chai", hi: "  " }, "hi")).toBe("Chai");
  });

  it("groups by category in menu order", () => {
    const groups = groupByCategory(
      [item("1", "Tea", { en: "Chai" }), item("2", "Food", { en: "Wrap" }), item("3", "Tea", { en: "Coffee" })],
      "en",
    );
    expect(groups.map((g) => [g.key, g.items.map((i) => i.id)])).toEqual([
      ["Tea", ["1", "3"]],
      ["Food", ["2"]],
    ]);
  });

  it("searches names in every language", () => {
    const chai = item("1", "Tea", { en: "Karak Chai", ar: "شاي كرك" });
    expect(matchesSearch(chai, "karak")).toBe(true);
    expect(matchesSearch(chai, "كرك")).toBe(true);
    expect(matchesSearch(chai, "juice")).toBe(false);
  });
});

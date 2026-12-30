import { expect, it } from "vitest";
import { formatAed } from "./format";

it("shows whole prices short and the rest with both decimals", () => {
  // Intl puts a non-breaking space after AED.
  const en = (n: number) => formatAed(n, "en").replace(/\s/g, " ");
  expect(en(12)).toBe("AED 12");
  expect(en(1.5)).toBe("AED 1.50");
  expect(en(0.1 + 0.2)).toBe("AED 0.30");
});

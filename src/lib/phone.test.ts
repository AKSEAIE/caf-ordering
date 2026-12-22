import { describe, expect, it } from "vitest";
import { isCompleteForLookup, normalizeUaePhone } from "./phone";

describe("normalizeUaePhone", () => {
  it.each([
    ["050 123 4567", "0501234567"],
    ["+971 50 123 4567", "0501234567"],
    ["00971501234567", "0501234567"],
    ["501234567", "0501234567"],
    ["04 123 4567", "041234567"],
  ])("%s -> %s", (input, expected) => {
    expect(normalizeUaePhone(input)).toBe(expected);
  });

  it("rejects incomplete or foreign numbers", () => {
    expect(normalizeUaePhone("050 123")).toBeNull();
    expect(normalizeUaePhone("12345")).toBeNull();
  });
});

describe("isCompleteForLookup", () => {
  it("waits for all 10 digits of a mobile", () => {
    expect(isCompleteForLookup("050 123 456")).toBe(false);
    expect(isCompleteForLookup("050 123 4567")).toBe(true);
  });

  it("accepts a complete landline", () => {
    expect(isCompleteForLookup("04 123 4567")).toBe(true);
  });
});

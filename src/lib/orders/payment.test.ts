import { describe, expect, it } from "vitest";
import { resolvePayment } from "./payment";

describe("resolvePayment", () => {
  it("keeps a remembered card choice where there is a machine", () => {
    expect(resolvePayment("card", true)).toBe("card");
  });
  it("falls back to cash when the cafeteria has no machine", () => {
    expect(resolvePayment("card", false)).toBe("cash");
  });
  it("uses cash for details saved before the choice existed", () => {
    expect(resolvePayment(undefined, true)).toBe("cash");
    expect(resolvePayment("online", true)).toBe("cash");
  });
});

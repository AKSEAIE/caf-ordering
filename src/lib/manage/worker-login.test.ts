import { describe, expect, it } from "vitest";
import { isWorkerEmail, loginLabel, parseWorkerName, signInEmail, workerEmail } from "./worker-login";

describe("worker logins", () => {
  it("round-trips from what the owner picks to what the worker types", () => {
    const email = workerEmail("ali", "al-madina");
    expect(isWorkerEmail(email)).toBe(true);
    expect(loginLabel(email)).toBe("ali@al-madina");
    expect(signInEmail(" Ali@Al-Madina ")).toBe(email);
  });
  it("leaves real emails alone", () => {
    expect(signInEmail("Owner@Shop.ae")).toBe("owner@shop.ae");
    expect(loginLabel("owner@shop.ae")).toBe("owner@shop.ae");
  });
  it.each(["", "ali khan", "ali@x", "علي", "-ali", "a".repeat(31)])("refuses the name %j", (name) => {
    expect(parseWorkerName(name)).toBeNull();
  });
});

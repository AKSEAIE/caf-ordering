import { describe, expect, it } from "vitest";
import { parseCafeteria } from "@/lib/admin/parse";
import { parseEmail, parseSetup } from "./parse";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const setup = { name: "Al Madina", phone: "050 123 4567", slug: "", password: "longenough" };

describe("parseEmail", () => {
  it("lowercases and rejects non-emails", () => {
    expect(parseEmail(form({ email: " Me@Shop.AE " }))).toEqual({ ok: true, value: "me@shop.ae" });
    expect(parseEmail(form({ email: "me" }))).toMatchObject({ error: "invalid_email" });
  });
});

describe("parseSetup", () => {
  it("fills the link name and cleans the phone", () => {
    expect(parseSetup(form(setup))).toEqual({
      ok: true,
      value: { name: "Al Madina", phone: "0501234567", slug: "al-madina", accepts_card: false, password: "longenough" },
    });
  });
  it.each([
    [{ name: " " }, "invalid_name"],
    [{ phone: "" }, "invalid_phone"],
    [{ name: "كافتيريا" }, "invalid_slug"],
    [{ slug: "my shop" }, "invalid_slug"],
    [{ slug: "staff" }, "slug_taken"],
    [{ password: "short" }, "weak_password"],
  ])("rejects %j", (change, error) => {
    expect(parseSetup(form({ ...setup, ...change }))).toEqual({ ok: false, error });
  });
});

it("the admin form refuses the app's own paths too", () => {
  const admin = { name: "Admin", delivery_minutes_min: "20", delivery_minutes_max: "30", default_staff_lang: "en" };
  expect(parseCafeteria(form(admin))).toMatchObject({ error: "slug_taken" });
});

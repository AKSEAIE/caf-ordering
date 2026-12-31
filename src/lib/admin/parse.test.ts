import { describe, expect, it } from "vitest";
import { isAdminEmail } from "./is-admin";
import { parseCafeteria, parseMenuItem, parseStaffLogin, slugify } from "./parse";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

const cafeteria = {
  name: "Al Noor Cafeteria",
  slug: "",
  phone: "+971 4 000 0000",
  delivery_minutes_min: "20",
  delivery_minutes_max: "30",
  default_staff_lang: "ml",
  is_open: "on",
};

describe("isAdminEmail", () => {
  it("matches ignoring case and spaces", () => {
    expect(isAdminEmail("Admin@Caf.test ", "admin@caf.test")).toBe(true);
  });
  it("lets nobody in when ADMIN_EMAIL is unset or blank", () => {
    expect(isAdminEmail("admin@caf.test", undefined)).toBe(false);
    expect(isAdminEmail("", " ")).toBe(false);
  });
  it("rejects other emails", () => {
    expect(isAdminEmail("staff@alnoor.test", "admin@caf.test")).toBe(false);
  });
});

describe("slugify", () => {
  it("makes a URL-safe slug", () => {
    expect(slugify("  Al Noor Cafeteria! ")).toBe("al-noor-cafeteria");
    expect(slugify("Café Délice")).toBe("cafe-delice");
  });
  it("returns empty for non-Latin names", () => {
    expect(slugify("كافتيريا النور")).toBe("");
  });
});

describe("parseCafeteria", () => {
  it("fills the slug from the name and cleans the phone", () => {
    const r = parseCafeteria(form(cafeteria));
    expect(r).toEqual({
      ok: true,
      value: {
        name: "Al Noor Cafeteria",
        slug: "al-noor-cafeteria",
        phone: "+97140000000",
        delivery_minutes_min: 20,
        delivery_minutes_max: 30,
        default_staff_lang: "ml",
        is_open: true,
        accepts_card: false,
      },
    });
  });
  it("needs a slug when the name has no Latin letters", () => {
    expect(parseCafeteria(form({ ...cafeteria, name: "كافتيريا النور" }))).toEqual({
      ok: false,
      error: "invalid_slug",
    });
  });
  it("rejects bad input", () => {
    expect(parseCafeteria(form({ ...cafeteria, slug: "Al Noor" })).ok).toBe(false);
    expect(parseCafeteria(form({ ...cafeteria, delivery_minutes_max: "10" }))).toMatchObject({
      error: "invalid_minutes",
    });
    expect(parseCafeteria(form({ ...cafeteria, default_staff_lang: "ar" }))).toMatchObject({
      error: "invalid_lang",
    });
    expect(parseCafeteria(form({ ...cafeteria, phone: "call me" }))).toMatchObject({
      error: "invalid_phone",
    });
  });
  it("treats an unticked box as closed", () => {
    const closed: Record<string, string> = { ...cafeteria };
    delete closed.is_open;
    expect(parseCafeteria(form(closed))).toMatchObject({ value: { is_open: false } });
  });
});

describe("parseMenuItem", () => {
  const item = { name_en: "Karak Chai", name_ar: "كرك", name_ml: "", category_en: "Drinks", price_aed: "2.5" };

  it("keeps filled languages only", () => {
    expect(parseMenuItem(form(item))).toEqual({
      ok: true,
      value: { name: { en: "Karak Chai", ar: "كرك" }, category: { en: "Drinks" }, price_aed: 2.5, sort_order: 0 },
    });
  });
  it("requires English name and category", () => {
    expect(parseMenuItem(form({ ...item, name_en: " " }))).toMatchObject({ error: "missing_name_en" });
    // Saving must not lose a language the category already had.
    const all = { category_en: "Tea", category_ar: "شاي", category_hi: "चाय", category_ml: "ചായ", category_ur: "چائے" };
    expect(parseMenuItem(form({ ...item, ...all }))).toMatchObject({
      value: { category: { en: "Tea", ar: "شاي", hi: "चाय", ml: "ചായ", ur: "چائے" } },
    });
    expect(parseMenuItem(form({ ...item, category_en: "" }))).toMatchObject({ error: "missing_category_en" });
  });
  it.each(["", "-1", "abc", "2.555", "10000"])("rejects price %j", (price) => {
    expect(parseMenuItem(form({ ...item, price_aed: price }))).toMatchObject({ error: "invalid_price" });
  });
});

describe("parseStaffLogin", () => {
  it("lowercases the email", () => {
    expect(parseStaffLogin(form({ email: " Ali@AlNoor.test ", password: "longenough" }))).toEqual({
      ok: true,
      value: { email: "ali@alnoor.test", password: "longenough" },
    });
  });
  it("rejects a bad email or short password", () => {
    expect(parseStaffLogin(form({ email: "ali", password: "longenough" }))).toMatchObject({
      error: "invalid_email",
    });
    expect(parseStaffLogin(form({ email: "a@b.co", password: "short" }))).toMatchObject({
      error: "weak_password",
    });
  });
});

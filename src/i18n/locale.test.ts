import { describe, expect, it } from "vitest";
import { areaForPath, dirFor, isArea, isLocaleFor, resolveLocale, type Area } from "./locale";

describe("resolveLocale", () => {
  it("prefers a valid cookie", () => {
    expect(resolveLocale("customer", "ar", "en-US")).toBe("ar");
  });

  it("ignores a cookie from another area's languages", () => {
    // Urdu is a staff language, not a customer one.
    expect(resolveLocale("customer", "ur", null)).toBe("en");
  });

  it("falls back to the browser's languages, then English", () => {
    expect(resolveLocale("customer", undefined, "ar-AE,ar;q=0.9,en;q=0.8")).toBe("ar");
    expect(resolveLocale("customer", undefined, "hi-IN,en;q=0.8")).toBe("hi");
    expect(resolveLocale("staff", undefined, "fr-FR,ml;q=0.5")).toBe("ml");
    expect(resolveLocale("staff", undefined, "fr-FR")).toBe("en");
  });
});

describe("areaForPath", () => {
  it("maps paths to areas", () => {
    expect(areaForPath("/al-noor")).toBe("customer");
    expect(areaForPath("/staff")).toBe("staff");
    expect(areaForPath("/staff/phone-order")).toBe("staff");
    expect(areaForPath("/staffroom")).toBe("customer");
    expect(areaForPath("/admin/menu")).toBe("admin");
  });
});

it.each(["evil", "constructor", "__proto__", null, {}])("refuses the made-up area %j", (area) => {
  expect(isArea(area)).toBe(false);
  expect(isLocaleFor(area as Area, "en")).toBe(false);
});

describe("dirFor", () => {
  it("is right-to-left for Arabic and Urdu only", () => {
    expect(dirFor("ar")).toBe("rtl");
    expect(dirFor("ur")).toBe("rtl");
    expect(dirFor("ml")).toBe("ltr");
    expect(dirFor("en")).toBe("ltr");
  });
});

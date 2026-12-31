// Languages per area. Customer and staff languages are set independently,
// each in its own cookie. Adding a language = a messages file + an entry here.

export const LOCALES = {
  customer: ["en", "ar", "hi", "ml"],
  staff: ["en", "ml", "hi", "ur"],
  admin: ["en"],
} as const;

export type Area = keyof typeof LOCALES;
export type Locale = (typeof LOCALES)[Area][number];

export const LOCALE_COOKIE: Record<Area, string> = {
  customer: "caf_customer_locale",
  staff: "caf_staff_locale",
  admin: "caf_admin_locale",
};

// Set by src/proxy.ts so request config knows which cookie to read.
export const AREA_HEADER = "x-caf-area";

const RTL_LOCALES: ReadonlySet<string> = new Set(["ar", "ur"]);

export function dirFor(locale: string): "rtl" | "ltr" {
  return RTL_LOCALES.has(locale) ? "rtl" : "ltr";
}

export function areaForPath(pathname: string): Area {
  if (pathname === "/staff" || pathname.startsWith("/staff/")) return "staff";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  return "customer";
}

// The area can come from a request, so it may be anything.
export function isArea(value: unknown): value is Area {
  return typeof value === "string" && Object.hasOwn(LOCALES, value);
}

export function isLocaleFor(area: Area, value: string | undefined): value is Locale {
  return !!value && isArea(area) && (LOCALES[area] as readonly string[]).includes(value);
}

// Cookie first, then the browser's preferred languages, then English.
export function resolveLocale(
  area: Area,
  cookieValue: string | undefined,
  acceptLanguage: string | null,
): Locale {
  if (isLocaleFor(area, cookieValue)) return cookieValue;

  for (const part of (acceptLanguage ?? "").split(",")) {
    const base = part.split(";")[0].trim().toLowerCase().split("-")[0];
    if (isLocaleFor(area, base)) return base;
  }
  return "en";
}

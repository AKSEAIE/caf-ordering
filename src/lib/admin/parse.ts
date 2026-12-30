import { LOCALES } from "@/i18n/locale";
import type { LocalizedText } from "@/lib/menu";

// Error codes map to staff.manage.errors.* messages.
export type AdminError =
  | "invalid_name"
  | "invalid_slug"
  | "slug_taken"
  | "invalid_phone"
  | "invalid_minutes"
  | "invalid_lang"
  | "missing_name_en"
  | "missing_category_en"
  | "invalid_price"
  | "invalid_email"
  | "weak_password"
  | "email_taken"
  | "menu_full"
  | "invalid_login"
  | "login_taken"
  | "too_many_logins"
  | "generic";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: AdminError };

const fail = (error: AdminError) => ({ ok: false as const, error });
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MIN_PASSWORD = 8;

// The app's own paths. Keep in step with the cafeterias_slug_not_reserved
// check in the database.
const RESERVED_SLUGS = new Set([
  "admin", "staff", "api", "login", "signup", "join", "about", "help", "pricing", "privacy", "terms", "www",
]);
export const isReservedSlug = (slug: string) => RESERVED_SLUGS.has(slug);

export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

// "Al Noor Cafeteria" -> "al-noor-cafeteria". Empty when nothing Latin is left.
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

export type SettingsInput = {
  name: string;
  phone: string | null;
  delivery_minutes_min: number;
  delivery_minutes_max: number;
  default_staff_lang: string;
  accepts_card: boolean;
};

// What an owner can change themselves.
export function parseSettings(form: FormData): Parsed<SettingsInput> {
  const name = text(form, "name");
  if (name.length < 1 || name.length > 80) return fail("invalid_name");

  const rawPhone = text(form, "phone").replace(/[\s-]/g, "");
  if (rawPhone && !/^\+?[0-9]{7,15}$/.test(rawPhone)) return fail("invalid_phone");

  const min = Number(text(form, "delivery_minutes_min"));
  const max = Number(text(form, "delivery_minutes_max"));
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min || max > 240) {
    return fail("invalid_minutes");
  }

  const lang = text(form, "default_staff_lang");
  if (!(LOCALES.staff as readonly string[]).includes(lang)) return fail("invalid_lang");

  return {
    ok: true,
    value: {
      name,
      phone: rawPhone || null,
      delivery_minutes_min: min,
      delivery_minutes_max: max,
      default_staff_lang: lang,
      accepts_card: form.get("accepts_card") === "on",
    },
  };
}

export type CafeteriaInput = SettingsInput & { slug: string; is_open: boolean };

// The admin form: settings plus the web address and whether it is open.
export function parseCafeteria(form: FormData): Parsed<CafeteriaInput> {
  const settings = parseSettings(form);
  if (!settings.ok) return settings;

  const slug = text(form, "slug").toLowerCase() || slugify(settings.value.name);
  if (!SLUG_RE.test(slug) || slug.length > 40) return fail("invalid_slug");
  if (isReservedSlug(slug)) return fail("slug_taken");

  return { ok: true, value: { ...settings.value, slug, is_open: form.get("is_open") === "on" } };
}

// Every language a name can be shown in: customer (en, ar) and staff (ml, hi, ur).
export const NAME_LANGS = [...new Set([...LOCALES.customer, ...LOCALES.staff])];
// Categories only appear on the customer menu.
export const CATEGORY_LANGS = LOCALES.customer;

function localizedField(form: FormData, prefix: string, langs: readonly string[]): LocalizedText {
  const out: Record<string, string> = {};
  for (const lang of langs) {
    const value = text(form, `${prefix}_${lang}`).slice(0, 80);
    if (value) out[lang] = value;
  }
  return out as LocalizedText;
}

export type MenuItemInput = {
  name: LocalizedText;
  category: LocalizedText;
  price_aed: number;
  sort_order: number;
};

export function parseMenuItem(form: FormData): Parsed<MenuItemInput> {
  const name = localizedField(form, "name", NAME_LANGS);
  if (!name.en) return fail("missing_name_en");
  const category = localizedField(form, "category", CATEGORY_LANGS);
  if (!category.en) return fail("missing_category_en");

  const priceText = text(form, "price_aed");
  const price = Number(priceText);
  if (!priceText || !Number.isFinite(price) || price < 0 || price > 9999 || !/^\d+(\.\d{1,2})?$/.test(priceText)) {
    return fail("invalid_price");
  }

  const sort = Number(text(form, "sort_order") || "0");
  return {
    ok: true,
    value: { name, category, price_aed: price, sort_order: Number.isInteger(sort) ? sort : 0 },
  };
}

export function parsePassword(form: FormData): Parsed<string> {
  const password = String(form.get("password") ?? "");
  return password.length >= MIN_PASSWORD ? { ok: true, value: password } : fail("weak_password");
}

export function parseStaffLogin(form: FormData): Parsed<{ email: string; password: string }> {
  const email = text(form, "email").toLowerCase();
  if (!isEmail(email)) return fail("invalid_email");
  const password = parsePassword(form);
  if (!password.ok) return password;
  return { ok: true, value: { email, password: password.value } };
}
